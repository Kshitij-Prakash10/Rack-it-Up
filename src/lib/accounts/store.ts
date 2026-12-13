import "server-only";
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { createClient, type Client, type InStatement } from "@libsql/client";

export const SESSION_MAX_AGE = 7 * 24 * 60 * 60;
const secure = process.env.NODE_ENV === "production";
export const sessionCookie = {
  name: secure ? "__Host-sj_session" : "sj_session",
  options: { httpOnly: true, secure, sameSite: "lax" as const, path: "/" },
};
const SESSION_TOKEN = /^[a-f0-9]{64}$/;
const DUMMY_SALT = Buffer.alloc(16);
const DUMMY_HASH = Buffer.alloc(64);

let database: Promise<Client> | undefined;

// AUTH_DATABASE_* wins; TURSO_* are the names Turso's Vercel integration creates.
function databaseUrl() {
  return (process.env.AUTH_DATABASE_URL?.trim() || process.env.TURSO_DATABASE_URL?.trim()) ?? "";
}

function databaseToken() {
  return (process.env.AUTH_DATABASE_TOKEN?.trim() || process.env.TURSO_AUTH_TOKEN?.trim()) || undefined;
}

export function accountsEnabled() {
  const url = databaseUrl();
  if (!url) return false;
  if (url.startsWith("file:")) return process.env.VERCEL !== "1";
  return /^(libsql|https):\/\//.test(url) && Boolean(databaseToken());
}

export async function initializeAccounts(db: Client) {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS account_sessions (
      token_hash TEXT PRIMARY KEY NOT NULL,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS account_sessions_expiry ON account_sessions (expires_at)`,
  ], "write");
}

export function accountDatabase() {
  if (!accountsEnabled()) throw new Error("Accounts database is disabled");
  if (!database) {
    const db = createClient({ url: databaseUrl(), authToken: databaseToken() });
    database = initializeAccounts(db).then(() => db).catch((error: unknown) => {
      db.close();
      database = undefined;
      throw error;
    });
  }
  return database;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function passwordHash(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32_768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

function sessionStatements(accountId: string) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  const statements: InStatement[] = [
    { sql: "DELETE FROM account_sessions WHERE expires_at <= ?", args: [now] },
    {
      sql: "INSERT INTO account_sessions (token_hash, account_id, expires_at) SELECT ?, id, ? FROM accounts WHERE id = ?",
      args: [hashToken(token), now + SESSION_MAX_AGE * 1000, accountId],
    },
  ];
  return { token, statements };
}

export async function createAccount(db: Client, username: string, password: string) {
  const id = randomUUID();
  const salt = randomBytes(16);
  const hash = await passwordHash(password, salt);
  const { token, statements } = sessionStatements(id);
  const [account] = await db.batch([
    {
      sql: `INSERT INTO accounts (id, username, password_salt, password_hash)
            VALUES (?, ?, ?, ?) ON CONFLICT(username) DO NOTHING`,
      args: [id, username, salt.toString("hex"), hash.toString("hex")],
    },
    ...statements,
  ], "write");
  return account.rowsAffected === 1 ? token : null;
}

export async function loginAccount(db: Client, username: string, password: string) {
  const { rows: [row] } = await db.execute({
    sql: "SELECT id, password_salt, password_hash FROM accounts WHERE username = ?",
    args: [username],
  });
  const salt = row ? Buffer.from(String(row.password_salt), "hex") : DUMMY_SALT;
  const expected = row ? Buffer.from(String(row.password_hash), "hex") : DUMMY_HASH;
  const actual = await passwordHash(password, salt);
  if (!timingSafeEqual(expected, actual) || !row) return null;
  const { token, statements } = sessionStatements(String(row.id));
  await db.batch(statements, "write");
  return token;
}

export async function findAccountForSession(db: Client, token: string) {
  if (!SESSION_TOKEN.test(token)) return null;
  const { rows: [row] } = await db.execute({
    sql: `SELECT accounts.username FROM account_sessions JOIN accounts ON accounts.id = account_sessions.account_id
          WHERE token_hash = ? AND expires_at > ?`,
    args: [hashToken(token), Date.now()],
  });
  return row ? { username: String(row.username) } : null;
}

export async function revokeAccountSession(db: Client, token: string) {
  if (!SESSION_TOKEN.test(token)) return;
  await db.execute({ sql: "DELETE FROM account_sessions WHERE token_hash = ?", args: [hashToken(token)] });
}
