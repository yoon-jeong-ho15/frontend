import { describe, expect, it } from "vitest";
import { marketPulse, sectorRotation, streakLeaders, transitions, unusualStocks } from "./overview";
import type { OverviewDay, OverviewStock } from "~/types/overview";

const day = (date: string, net_amount: number, kospi_change: number | null = 0.5): OverviewDay => ({
  date, net_amount, buy_count: 60, sell_count: 40, company_count: 100, kospi_change,
});
const stock = (patch: Partial<OverviewStock>): OverviewStock => ({
  company_id: "000001", name: "A", sector_name: "전기전자", today_amount: 100, today_turnover_pct: 1,
  today_price_change: 0.5, history_days: 60, prior_avg_abs: 50, larger_than_pct: 50, streak_days: 1,
  streak_amount: 100, window_amount: 300, previous_amount: 200, window_turnover_pct: 1, window_price_change: 1,
  ...patch,
});

describe("marketPulse", () => {
  it("ranks today against prior days and detects trading against the market", () => {
    const prior = Array.from({ length: 30 }, (_, i) => day(`202611${String(i).padStart(2, "0")}`, i * 10));
    const pulse = marketPulse([...prior, day("20261130", 150, -1.2)], 5)!;
    expect(pulse.percentile).toBe(50); // 0..140 are lower: 15 of 30
    expect(pulse.stance).toBe("against");
    expect(pulse.breadth).toBe(60);
    expect(pulse.windowDays).toHaveLength(5);
  });
  it("withholds a percentile when history is short and handles empty data", () => {
    expect(marketPulse([day("20261129", 1), day("20261130", 2)], 5)!.percentile).toBeNull();
    expect(marketPulse([], 5)).toBeNull();
    expect(marketPulse([day("20261130", 2, null)], 5)!.stance).toBeNull();
  });
});

describe("stock lenses", () => {
  it("keeps only stocks extreme against their own history, ordered by multiple", () => {
    const rows = unusualStocks([
      stock({ company_id: "a", today_amount: 500, larger_than_pct: 98 }),
      stock({ company_id: "b", today_amount: -2000, larger_than_pct: 100 }),
      stock({ company_id: "c", today_amount: 9999, larger_than_pct: 80 }),
      stock({ company_id: "d", today_amount: 9999, larger_than_pct: 100, history_days: 10 }),
    ]);
    expect(rows.map((r) => r.company_id)).toEqual(["b", "a"]);
    expect(rows[0].multiple).toBe(40);
  });
  it("finds direction changes and ignores incomplete windows", () => {
    const result = transitions([
      stock({ company_id: "up", window_amount: 50, previous_amount: -20 }),
      stock({ company_id: "down", window_amount: -50, previous_amount: 20 }),
      stock({ company_id: "missing", window_amount: null, previous_amount: -20 }),
    ]);
    expect(result.toBuy.map((r) => r.company_id)).toEqual(["up"]);
    expect(result.toSell.map((r) => r.company_id)).toEqual(["down"]);
    expect(result.toBuyCount).toBe(1);
  });
  it("orders streaks by length on each side", () => {
    const result = streakLeaders([
      stock({ company_id: "b3", streak_days: 3 }), stock({ company_id: "b7", streak_days: 7 }),
      stock({ company_id: "s4", streak_days: -4 }), stock({ company_id: "b2", streak_days: 2 }),
    ]);
    expect(result.buy.map((r) => r.company_id)).toEqual(["b7", "b3"]);
    expect(result.sell.map((r) => r.company_id)).toEqual(["s4"]);
  });
  it("sums sectors over complete windows only", () => {
    const rows = sectorRotation([
      stock({ sector_name: "금융", window_amount: 100, previous_amount: -50 }),
      stock({ sector_name: "금융", window_amount: -30, previous_amount: 10 }),
      stock({ sector_name: "화학", window_amount: -200, previous_amount: 0 }),
      stock({ sector_name: "화학", window_amount: null }),
    ]);
    expect(rows).toEqual([
      { sector_name: "금융", current: 70, previous: -40, change: 110, company_count: 2, buy_count: 1, sell_count: 1 },
      { sector_name: "화학", current: -200, previous: 0, change: -200, company_count: 1, buy_count: 0, sell_count: 1 },
    ]);
  });
});
