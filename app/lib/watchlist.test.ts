import { describe, expect, it, vi } from "vitest";

vi.mock("~/lib/supabase", () => ({ supabase: {} }));
vi.mock("~/lib/auth", () => ({ watchAuth: () => () => {} }));

const { mergeWatchlist, toggleId } = await import("./watchlist");
const { isUnsubscribeToken } = await import("./alerts");

describe("watchlist merge", () => {
  it("keeps the account order and appends browser-only ids once", () => {
    expect(mergeWatchlist(["005930", "000660"], ["000660", "005380", "005380", "035420"])).toEqual({
      ids: ["005930", "000660", "005380", "035420"],
      toInsert: ["005380", "035420"],
    });
  });
  it("needs no inserts when the browser list is already in the account", () => {
    expect(mergeWatchlist(["005930"], ["005930"]).toInsert).toEqual([]);
    expect(mergeWatchlist([], []).ids).toEqual([]);
  });
  it("toggles an id in or out", () => {
    expect(toggleId(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleId(["a", "b"], "a")).toEqual(["b"]);
  });
});

describe("unsubscribe token", () => {
  it("accepts only a UUID", () => {
    expect(isUnsubscribeToken("0937e8b3-b18c-4b0f-9fe6-b4fecf41d2c8")).toBe(true);
    expect(isUnsubscribeToken(null)).toBe(false);
    expect(isUnsubscribeToken("abc")).toBe(false);
    expect(isUnsubscribeToken("0937e8b3-b18c-4b0f-9fe6-b4fecf41d2c8' or 1=1")).toBe(false);
  });
});
