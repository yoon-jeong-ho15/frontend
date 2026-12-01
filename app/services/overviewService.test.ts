import { describe, expect, it, vi } from "vitest";
vi.mock("~/lib/supabase", () => ({ supabase: {} }));
import { normalizeOverview } from "./overviewService";

const payload = () => ({
  as_of: "20261130", window_days: 5, period_start: "20261124", previous_start: "20261117", previous_end: "20261121",
  classification_as_of: "20261130",
  daily: [{ date: "20261130", net_amount: "246340", buy_count: 97, sell_count: 105, company_count: 204, kospi_change: 6.21 }],
  stocks: [{
    company_id: "039490", name: " 키움증권 ", sector_name: "증권", today_amount: 48047, today_turnover_pct: 42.87,
    today_price_change: null, history_days: 60, prior_avg_abs: 2255.5, larger_than_pct: 100, streak_days: 20,
    streak_amount: 105539, window_amount: null, previous_amount: -12538, window_turnover_pct: null, window_price_change: 24.33,
  }],
});

describe("normalizeOverview", () => {
  it("coerces numeric strings, trims names, and keeps missing values as null", () => {
    const data = normalizeOverview(payload());
    expect(data.daily[0].net_amount).toBe(246340);
    expect(data.stocks[0].name).toBe("키움증권");
    expect(data.stocks[0].window_amount).toBeNull();
    expect(data.stocks[0].today_price_change).toBeNull();
  });
  it("rejects corrupt payloads", () => {
    expect(() => normalizeOverview({ ...payload(), window_days: 7 })).toThrow();
    expect(() => normalizeOverview({ ...payload(), daily: null })).toThrow();
    expect(() => normalizeOverview({ ...payload(), stocks: [{ ...payload().stocks[0], today_amount: "abc" }] })).toThrow();
  });
});
