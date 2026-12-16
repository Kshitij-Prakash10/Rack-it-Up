import { beforeEach, describe, expect, it } from "vitest";
import {
  HISTORY_STATE_KEY,
  MAX_QUERY_LENGTH,
  STORAGE_PREFIX,
  cleanPlanUrl,
  clearMemoryForTests,
  historyStateWith,
  isHandoffToken,
  newToken,
  queryFromHistoryState,
  stashQuery,
  takeQuery,
  type StorageLike,
} from "./store";

function fakeStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const blocked: StorageLike = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
  removeItem: () => {
    throw new Error("SecurityError");
  },
};

const HERO = "Airport se Indiranagar hostel raat 10 baje, 2 din Bangalore ghoomna hai, budget 3000, safe travel chahiye";

beforeEach(() => clearMemoryForTests());

describe("tokens", () => {
  it("are opaque random hex and validate", () => {
    const a = newToken();
    const b = newToken();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(b);
    expect(isHandoffToken(a)).toBe(true);
  });

  it("rejects anything that is not a plain short token", () => {
    for (const bad of [undefined, null, "", "short", "has space here", "../../etc", "x".repeat(65), 42]) {
      expect(isHandoffToken(bad)).toBe(false);
    }
  });
});

describe("stashQuery / takeQuery", () => {
  it("round-trips once, then the request is gone from memory and storage", () => {
    const s = fakeStorage();
    const token = stashQuery(`  ${HERO}  `, s);
    expect(token).not.toBeNull();
    expect(token).not.toContain("Indiranagar");
    expect(s.data.get(STORAGE_PREFIX + token)).toBe(HERO);

    expect(takeQuery(token, s)).toBe(HERO);
    expect(s.data.size).toBe(0);
    expect(takeQuery(token, s)).toBeNull();
  });

  it("survives a full page load via sessionStorage (memory lost)", () => {
    const s = fakeStorage();
    const token = stashQuery(HERO, s);
    clearMemoryForTests();
    expect(takeQuery(token, s)).toBe(HERO);
    expect(s.data.size).toBe(0);
  });

  it("works with storage blocked (private mode) through the in-memory copy", () => {
    const token = stashQuery(HERO, blocked);
    expect(token).not.toBeNull();
    expect(takeQuery(token, blocked)).toBe(HERO);
    expect(takeQuery(token, blocked)).toBeNull();
  });

  it("works with no storage at all", () => {
    const token = stashQuery(HERO, null);
    expect(takeQuery(token, null)).toBe(HERO);
  });

  it("caps at 500 characters and ignores empty requests", () => {
    const s = fakeStorage();
    const long = "a".repeat(MAX_QUERY_LENGTH + 50);
    const token = stashQuery(long, s);
    expect(takeQuery(token, s)).toHaveLength(MAX_QUERY_LENGTH);
    expect(stashQuery("   ", s)).toBeNull();
    expect(s.data.size).toBe(0);
  });

  it("caps tampered storage values too", () => {
    const s = fakeStorage();
    const token = newToken();
    s.data.set(STORAGE_PREFIX + token, "b".repeat(2000));
    expect(takeQuery(token, s)).toHaveLength(MAX_QUERY_LENGTH);
  });

  it("ignores invalid tokens without touching storage", () => {
    const s = fakeStorage();
    s.data.set(STORAGE_PREFIX + "bad", "x");
    expect(takeQuery("bad", s)).toBeNull();
    expect(takeQuery(null, s)).toBeNull();
    expect(s.data.size).toBe(1);
  });

  it("keeps two stashes apart", () => {
    const s = fakeStorage();
    const a = stashQuery("trip a", s);
    const b = stashQuery("trip b", s);
    expect(takeQuery(b, s)).toBe("trip b");
    expect(takeQuery(a, s)).toBe("trip a");
  });
});

describe("history state", () => {
  it("adds the request, keeps custom keys, drops router-owned keys", () => {
    const next = historyStateWith({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: {}, _N: 1, other: 1 }, HERO);
    expect(next).toEqual({ other: 1, [HISTORY_STATE_KEY]: HERO });
    expect(queryFromHistoryState(next)).toBe(HERO);
  });

  it("removes a stale request when given null", () => {
    expect(historyStateWith({ [HISTORY_STATE_KEY]: "old" }, null)).toEqual({});
    expect(historyStateWith(null, null)).toEqual({});
  });

  it("reads nothing from missing or malformed state", () => {
    expect(queryFromHistoryState(null)).toBeNull();
    expect(queryFromHistoryState("x")).toBeNull();
    expect(queryFromHistoryState({ [HISTORY_STATE_KEY]: 5 })).toBeNull();
    expect(queryFromHistoryState({ [HISTORY_STATE_KEY]: "   " })).toBeNull();
    expect(queryFromHistoryState({ [HISTORY_STATE_KEY]: "c".repeat(900) })).toHaveLength(MAX_QUERY_LENGTH);
  });
});

describe("cleanPlanUrl", () => {
  it("drops q and the token, keeps other params and the hash", () => {
    expect(cleanPlanUrl("https://x.test/plan?q=Airport%20se%20hostel")).toBe("/plan");
    expect(cleanPlanUrl("https://x.test/plan?h=abcdef0123456789")).toBe("/plan");
    expect(cleanPlanUrl("https://x.test/plan?q=a&lang=hi&h=abcdef0123#top")).toBe("/plan?lang=hi#top");
  });

  it("returns null when there is nothing to clean", () => {
    expect(cleanPlanUrl("https://x.test/plan")).toBeNull();
    expect(cleanPlanUrl("https://x.test/plan?lang=hi")).toBeNull();
  });
});
