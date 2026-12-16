import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers(),
}));

let dir = "";
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "sj-me-test-"));
  vi.stubEnv("AUTH_DATABASE_URL", pathToFileURL(join(dir, "me.db")).href);
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});
beforeEach(() => jar.clear());

const put = (body: unknown, origin = "http://localhost") =>
  new Request("http://localhost/api/me", { method: "PUT", headers: { "content-type": "application/json", origin }, body: JSON.stringify(body) });

describe("/api/me", () => {
  it("reports a guest with the available sign-in options", async () => {
    const { GET } = await import("./me/route");
    const res = await GET(new Request("http://localhost/api/me"));
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.json()).toEqual({ signedIn: false, options: { accounts: true, google: false } });
  });

  it("stores and returns data for a signed-in user, refusing guests and cross-site writes", async () => {
    const { GET, PUT } = await import("./me/route");
    const { accountDatabase, createAccount, sessionCookie } = await import("@/lib/accounts/store");
    expect((await PUT(put({ key: "visited", value: ["goa"] }))).status).toBe(401);

    const token = (await createAccount(await accountDatabase(), "me_test_user", "sample password for this test"))!;
    jar.set(sessionCookie.name, token);
    expect((await PUT(put({ key: "visited", value: ["goa", "kerala"] }))).status).toBe(200);
    expect((await PUT(put({ key: "quizBest", value: 12 }))).status).toBe(200);
    expect((await PUT(put({ key: "visited", value: "goa" }))).status).toBe(400);
    const trip = { id: "trip-1", q: "2 days in Jaipur, budget 4000", city: "jaipur", days: 2, totalInr: 3120, budgetInr: 4000, savedAt: 1 };
    expect((await PUT(put({ key: "trips", value: [trip] }))).status).toBe(200);
    expect((await PUT(put({ key: "trips", value: [{ ...trip, days: 0 }] }))).status).toBe(400);
    expect((await PUT(put({ key: "secrets", value: 1 }))).status).toBe(400);
    expect((await PUT(put({ key: "visited", value: [] }, "https://evil.example"))).status).toBe(403);

    const body = await (await GET(new Request("http://localhost/api/me"))).json();
    expect(body).toMatchObject({ signedIn: true, user: { username: "me_test_user", provider: null }, data: { visited: ["goa", "kerala"], quizBest: 12, trips: [expect.objectContaining({ city: "jaipur" })] } });
    expect(body.user.id).toBeUndefined();
  });
});

describe("/api/auth/google", () => {
  it("sends people back to /login when Google sign-in is not configured", async () => {
    const { GET } = await import("./auth/google/route");
    const res = await GET(new Request("http://localhost/api/auth/google"));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost/login?error=google_unavailable");
  });

  it("starts PKCE when configured and rejects a callback with the wrong state", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "client-1");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret-1");
    const start = await import("./auth/google/route");
    const res = await start.GET(new Request("http://localhost/api/auth/google?next=/explore"));
    const to = new URL(res.headers.get("location")!);
    expect(to.origin).toBe("https://accounts.google.com");
    expect(to.searchParams.get("redirect_uri")).toBe("http://localhost/api/auth/google/callback");
    const saved = JSON.parse(jar.get("sj_oauth")!);
    expect(saved).toHaveLength(1);
    expect(saved[0].next).toBe("/explore");

    // A second attempt (double-click, another tab) keeps the first one usable.
    await start.GET(new Request("http://localhost/api/auth/google?next=/plan"));
    const both = JSON.parse(jar.get("sj_oauth")!);
    expect(both.map((x: { next: string }) => x.next)).toEqual(["/explore", "/plan"]);

    const cb = await import("./auth/google/callback/route");
    const bad = await cb.GET(new Request("http://localhost/api/auth/google/callback?code=x&state=wrong"));
    expect(bad.headers.get("location")).toBe("http://localhost/login?error=google_expired");
    // The unknown state didn't consume the two real attempts.
    expect(JSON.parse(jar.get("sj_oauth")!)).toHaveLength(2);
    const cancelled = await cb.GET(new Request("http://localhost/api/auth/google/callback?error=access_denied"));
    expect(cancelled.headers.get("location")).toBe("http://localhost/login?error=google_cancelled");
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  });

  it("starts on the AUTH_URL host so the cookie lands where Google returns", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "client-1");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret-1");
    vi.stubEnv("AUTH_URL", "https://smartjourney.example");
    const start = await import("./auth/google/route");
    const res = await start.GET(new Request("https://preview-123.example/api/auth/google?next=/dashboard", { headers: { host: "preview-123.example" } }));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://smartjourney.example/api/auth/google?next=%2Fdashboard&bounced=1");
    expect(jar.has("sj_oauth")).toBe(false);
    const ok = await start.GET(new Request("https://smartjourney.example/api/auth/google?next=/dashboard&bounced=1", { headers: { host: "smartjourney.example" } }));
    expect(new URL(ok.headers.get("location")!).searchParams.get("redirect_uri")).toBe("https://smartjourney.example/api/auth/google/callback");
    vi.stubEnv("AUTH_URL", "");
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  });

  it("sends an already signed-in user to the dashboard when the return page is reloaded", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "client-1");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret-1");
    const { accountDatabase, createAccount, sessionCookie } = await import("@/lib/accounts/store");
    const token = (await createAccount(await accountDatabase(), "reload_user", "sample password for this test"))!;
    jar.set(sessionCookie.name, token);
    const cb = await import("./auth/google/callback/route");
    const res = await cb.GET(new Request("http://localhost/api/auth/google/callback?code=used&state=gone"));
    expect(res.headers.get("location")).toBe("http://localhost/dashboard");
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  });
});
