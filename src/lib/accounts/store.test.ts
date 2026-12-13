import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import { expect, it, vi } from "vitest";
import { createAccount, findAccountForSession, initializeAccounts, loginAccount, revokeAccountSession } from "./store";

vi.mock("server-only", () => ({}));

it("persists accounts and uses revocable, expiring sessions", async () => {
  const directory = await mkdtemp(join(tmpdir(), "smartjourney-account-test-"));
  const url = pathToFileURL(join(directory, "accounts.db")).href;
  const password = "sample password for this test";
  const db = createClient({ url });
  try {
    await initializeAccounts(db);
    await initializeAccounts(db);
    const first = (await createAccount(db, "sample_user", password))!;
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(await createAccount(db, "sample_user", "a different sample password")).toBeNull();
    const stored = (await db.execute("SELECT password_hash, password_salt FROM accounts")).rows[0];
    expect(stored.password_hash).toMatch(/^[a-f0-9]{128}$/);
    expect(stored.password_salt).toMatch(/^[a-f0-9]{32}$/);
    expect((await db.execute("SELECT token_hash FROM account_sessions")).rows[0].token_hash).not.toBe(first);

    const second = createClient({ url });
    try {
      expect(await findAccountForSession(second, first)).toEqual({ username: "sample_user" });
      expect(await loginAccount(second, "missing_user", password)).toBeNull();
      expect(await loginAccount(second, "sample_user", "the wrong sample password")).toBeNull();
      const fresh = (await loginAccount(second, "sample_user", password))!;
      expect(fresh).not.toBe(first);
      await revokeAccountSession(second, first);
      expect(await findAccountForSession(second, first)).toBeNull();
      expect(await findAccountForSession(second, fresh)).toEqual({ username: "sample_user" });
      await second.execute("UPDATE account_sessions SET expires_at = 0");
      expect(await findAccountForSession(second, fresh)).toBeNull();
    } finally {
      second.close();
    }
  } finally {
    db.close();
    await rm(directory, { recursive: true, force: true });
  }
});
