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
    // Sign-in providers (Google). Accounts created this way have an empty password, so password login never matches them.
    `CREATE TABLE IF NOT EXISTS account_identities (
      provider TEXT NOT NULL,
      subject TEXT NOT NULL,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      email TEXT,
      display_name TEXT,
      PRIMARY KEY (provider, subject)
    )`,
    `CREATE INDEX IF NOT EXISTS account_identities_account ON account_identities (account_id)`,
    // Small per-user JSON blobs synced from the browser (bucket list, passport, packing list…).
    `CREATE TABLE IF NOT EXISTS account_data (
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (account_id, key)
    )`,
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
  // Google-only accounts store an empty hash: compare against the dummy so timing stays the same, then refuse.
  const usable = expected.length === DUMMY_HASH.length;
  if (!timingSafeEqual(usable ? expected : DUMMY_HASH, actual) || !row || !usable) return null;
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

export interface SessionUser {
  id: string;
  username: string;
  displayName: string | null;
  email: string | null;
  provider: "google" | null;
}

/** The signed-in user for a session token, with their provider profile if they used Google. */
export async function findSessionUser(db: Client, token: string): Promise<SessionUser | null> {
  if (!SESSION_TOKEN.test(token)) return null;
  const { rows: [row] } = await db.execute({
    sql: `SELECT accounts.id, accounts.username, account_identities.provider, account_identities.email, account_identities.display_name
          FROM account_sessions JOIN accounts ON accounts.id = account_sessions.account_id
          LEFT JOIN account_identities ON account_identities.account_id = accounts.id
          WHERE token_hash = ? AND expires_at > ? LIMIT 1`,
    args: [hashToken(token), Date.now()],
  });
  if (!row) return null;
  return {
    id: String(row.id),
    username: String(row.username),
    displayName: row.display_name == null ? null : String(row.display_name),
    email: row.email == null ? null : String(row.email),
    provider: row.provider === "google" ? "google" : null,
  };
}

/** A username from an email or name: lowercase, 3–20 of [a-z0-9_-]. */
export function usernameBase(email: string | null, name: string | null): string {
  const raw = (email?.split("@")[0] || name || "traveller").toLowerCase();
  const cleaned = raw.normalize("NFKD").replace(/[^a-z0-9_-]+/g, "_").replace(/^[_-]+|[_-]+$/g, "").slice(0, 20);
  return cleaned.length >= 3 ? cleaned : `traveller${cleaned ? `_${cleaned}` : ""}`.slice(0, 20);
}

export interface Identity {
  provider: "google";
  subject: string;
  email: string | null;
  displayName: string | null;
}

/**
 * Sign in with an external identity: reuse its account, or create one (with a unique username and no password).
 * Returns a new session token.
 */
export async function signInWithIdentity(db: Client, identity: Identity): Promise<string> {
  const existing = async () => {
    const { rows: [row] } = await db.execute({
      sql: "SELECT account_id FROM account_identities WHERE provider = ? AND subject = ?",
      args: [identity.provider, identity.subject],
    });
    return row ? String(row.account_id) : null;
  };

  let accountId = await existing();
  if (accountId) {
    await db.execute({
      sql: "UPDATE account_identities SET email = ?, display_name = ? WHERE provider = ? AND subject = ?",
      args: [identity.email, identity.displayName, identity.provider, identity.subject],
    });
  } else {
    const base = usernameBase(identity.email, identity.displayName);
    for (let attempt = 0; attempt < 6 && !accountId; attempt++) {
      const id = randomUUID();
      const username = attempt === 0 ? base : `${base.slice(0, 15)}_${randomBytes(2).readUInt16BE(0) % 10000}`;
      const [account] = await db.batch([
        { sql: "INSERT INTO accounts (id, username, password_salt, password_hash) VALUES (?, ?, '', '') ON CONFLICT(username) DO NOTHING", args: [id, username] },
        {
          sql: `INSERT INTO account_identities (provider, subject, account_id, email, display_name)
                SELECT ?, ?, id, ?, ? FROM accounts WHERE id = ? ON CONFLICT(provider, subject) DO NOTHING`,
          args: [identity.provider, identity.subject, identity.email, identity.displayName, id],
        },
      ], "write");
      if (account.rowsAffected === 1) {
        // A parallel sign-in may have linked this identity first: use whichever account owns it.
        accountId = await existing();
        if (accountId !== id) await db.execute({ sql: "DELETE FROM accounts WHERE id = ?", args: [id] });
      }
    }
    if (!accountId) throw new Error("Could not create an account");
  }

  const { token, statements } = sessionStatements(accountId);
  await db.batch(statements, "write");
  return token;
}

/** Keys a signed-in browser may sync. Values are validated by the API before they get here. */
export const DATA_KEYS = ["bucket", "visited", "packing", "quizBest", "home", "trips"] as const;
export type DataKey = (typeof DATA_KEYS)[number];

export async function readAccountData(db: Client, accountId: string): Promise<Partial<Record<DataKey, unknown>>> {
  const { rows } = await db.execute({ sql: "SELECT key, value FROM account_data WHERE account_id = ?", args: [accountId] });
  const out: Partial<Record<DataKey, unknown>> = {};
  for (const row of rows) {
    const key = String(row.key) as DataKey;
    if (!DATA_KEYS.includes(key)) continue;
    try {
      out[key] = JSON.parse(String(row.value));
    } catch {
      // ignore a corrupt row
    }
  }
  return out;
}

export async function writeAccountData(db: Client, accountId: string, key: DataKey, value: unknown) {
  await db.execute({
    sql: `INSERT INTO account_data (account_id, key, value, updated_at) VALUES (?, ?, ?, ?)
          ON CONFLICT(account_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [accountId, key, JSON.stringify(value), Date.now()],
  });
}
