import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { authorizationUrl, googleEnabled, newOAuthState, profileFromIdToken, redirectUri, safeNext } from "./google";
import { createAccount, findSessionUser, initializeAccounts, loginAccount, readAccountData, signInWithIdentity, usernameBase, writeAccountData } from "./store";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const token = (claims: Record<string, unknown>) => `${b64({ alg: "RS256" })}.${b64(claims)}.sig`;
const good = { iss: "https://accounts.google.com", aud: "client-1", sub: "123", exp: 2000, nonce: "n", email: "Priya.S@Example.com", email_verified: true, name: "Priya S" };
const expected = { clientId: "client-1", nonce: "n", nowSec: 1000 };

describe("google id token", () => {
  it("reads the profile from valid claims", () => {
    expect(profileFromIdToken(token(good), expected)).toEqual({ subject: "123", email: "priya.s@example.com", displayName: "Priya S" });
  });
  it("drops an unverified email", () => {
    expect(profileFromIdToken(token({ ...good, email_verified: false }), expected).email).toBeNull();
  });
  it.each([
    ["issuer", { iss: "https://evil.example" }],
    ["audience", { aud: "someone-else" }],
    ["expiry", { exp: 999 }],
    ["nonce", { nonce: "other" }],
  ])("rejects a wrong %s", (_label, patch) => {
    expect(() => profileFromIdToken(token({ ...good, ...patch }), expected)).toThrow();
  });
  it("rejects malformed tokens", () => {
    expect(() => profileFromIdToken("nope", expected)).toThrow();
    expect(() => profileFromIdToken("a.b.c", expected)).toThrow();
  });
});

describe("oauth helpers", () => {
  it("only allows same-site relative next paths", () => {
    expect(safeNext("/plan?q=goa")).toBe("/plan?q=goa");
    expect(safeNext("//evil.com")).toBe("/account");
    expect(safeNext("/\\evil.com")).toBe("/account");
    expect(safeNext("https://evil.com")).toBe("/account");
    expect(safeNext(null)).toBe("/account");
  });
  it("builds a PKCE authorization URL", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "client-1");
    const s = newOAuthState("/explore");
    const url = new URL(authorizationUrl(s, "https://app.example/api/auth/google/callback"));
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).not.toBe(s.verifier);
    expect(url.searchParams.get("state")).toBe(s.state);
    expect(url.searchParams.get("scope")).toBe("openid email profile");
  });
  it("uses AUTH_URL for the redirect when set", () => {
    vi.stubEnv("AUTH_URL", "");
    expect(redirectUri("http://localhost:3000/api/auth/google")).toBe("http://localhost:3000/api/auth/google/callback");
    vi.stubEnv("AUTH_URL", "https://smartjourney.example/");
    expect(redirectUri("https://preview.example/api/auth/google")).toBe("https://smartjourney.example/api/auth/google/callback");
  });
  it("is off without the client id, secret or database", () => {
    vi.stubEnv("AUTH_DATABASE_URL", "");
    vi.stubEnv("TURSO_DATABASE_URL", "");
    vi.stubEnv("GOOGLE_CLIENT_ID", "x");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "y");
    expect(googleEnabled()).toBe(false);
    vi.stubEnv("AUTH_DATABASE_URL", "file:./x.db");
    vi.stubEnv("VERCEL", "");
    expect(googleEnabled()).toBe(true);
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    expect(googleEnabled()).toBe(false);
  });
});

describe("google accounts in the database", () => {
  it("creates once, reuses the account, never allows password login, and syncs data", async () => {
    const dir = await mkdtemp(join(tmpdir(), "sj-google-test-"));
    const db = createClient({ url: pathToFileURL(join(dir, "a.db")).href });
    try {
      await initializeAccounts(db);
      await createAccount(db, "priya_s", "sample password for this test");
      const id = { provider: "google" as const, subject: "g-1", email: "priya_s@example.com", displayName: "Priya" };
      const t1 = await signInWithIdentity(db, id);
      const u1 = (await findSessionUser(db, t1))!;
      // "priya_s" was taken by the password account, so the Google one gets a suffix.
      expect(u1.username).toMatch(/^priya_s_\d+$/);
      expect(u1).toMatchObject({ email: "priya_s@example.com", displayName: "Priya", provider: "google" });

      const t2 = await signInWithIdentity(db, { ...id, displayName: "Priya S" });
      const u2 = (await findSessionUser(db, t2))!;
      expect(u2.id).toBe(u1.id);
      expect(u2.displayName).toBe("Priya S");
      expect((await db.execute("SELECT COUNT(*) AS n FROM accounts")).rows[0].n).toBe(2);

      expect(await loginAccount(db, u1.username, "")).toBeNull();
      expect(await loginAccount(db, u1.username, "any sample password here")).toBeNull();

      await writeAccountData(db, u1.id, "visited", ["goa", "kerala"]);
      await writeAccountData(db, u1.id, "visited", ["goa"]);
      await writeAccountData(db, u1.id, "quizBest", 17);
      expect(await readAccountData(db, u1.id)).toEqual({ visited: ["goa"], quizBest: 17 });
      expect(await findSessionUser(db, "f".repeat(64))).toBeNull();
    } finally {
      db.close();
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("makes safe usernames", () => {
    expect(usernameBase("Priya.Sharma+trip@x.com", null)).toBe("priya_sharma_trip");
    expect(usernameBase(null, "Ö")).toMatch(/^traveller/);
    expect(usernameBase("ab@x.com", null)).toBe("traveller_ab");
    expect(usernameBase("a".repeat(40) + "@x.com", null)).toHaveLength(20);
  });
});
