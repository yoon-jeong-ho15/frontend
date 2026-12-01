import { describe, expect, it } from "vitest";
import { analyzeStock, classifyStage, groupByStage, patternOf, rankStocks } from "./trend";
import type { TrendStockRaw } from "~/types/trend";

const raw = (id: string, amounts: (number | null)[], patch: Partial<TrendStockRaw> = {}): TrendStockRaw => ({
  company_id: id, name: id, sector_name: "금융", amounts: [...Array(60 - amounts.length).fill(0), ...amounts],
  turnover_pct_20: 1, turnover_pct_60: 2, price_change_20: 3, price_change_60: 4, ...patch,
});

describe("classifyStage", () => {
  it("separates the five stages by the two halves", () => {
    expect(classifyStage(-10, 5)).toBe("starting");
    expect(classifyStage(0, 5)).toBe("starting");
    expect(classifyStage(10, 6)).toBe("accumulating");
    expect(classifyStage(10, 4)).toBe("slowing");
    expect(classifyStage(10, -1)).toBe("turning");
    expect(classifyStage(-10, -1)).toBe("distributing");
    expect(classifyStage(0, 0)).toBeNull();
  });
});

describe("analyzeStock", () => {
  it("uses the window's halves, carries cumulative totals over missing days, and leaves incomplete windows unstaged", () => {
    const amounts = [...Array(10).fill(-1), ...Array(10).fill(3)];
    const stock = analyzeStock(raw("a", amounts), 20);
    expect(stock.amounts).toHaveLength(20);
    expect([stock.earlier, stock.recent, stock.total]).toEqual([-10, 30, 20]);
    expect(stock.stage).toBe("starting");
    expect(stock.turnoverPct).toBe(1);

    const gap = analyzeStock(raw("b", [...Array(18).fill(1), null, 5]), 20);
    expect(gap.cumulative.slice(-3)).toEqual([18, 18, 23]);
    expect(gap.complete).toBe(false);
    expect(gap.stage).toBeNull();
  });
  it("measures how concentrated the buying was", () => {
    const burst = analyzeStock(raw("c", [...Array(19).fill(1), 100]), 20);
    expect(patternOf(burst)).toBe("burst");
    expect(burst.activeDays).toBe(20);
    expect(patternOf(analyzeStock(raw("d", Array(20).fill(2)), 20))).toBe("steady");
  });
});

describe("ranking and grouping", () => {
  const stocks = [
    analyzeStock(raw("big", Array(20).fill(100), { turnover_pct_20: 0.5 }), 20),
    analyzeStock(raw("small", Array(20).fill(10), { turnover_pct_20: 8 }), 20),
    analyzeStock(raw("seller", Array(20).fill(-50), { turnover_pct_20: -3 }), 20),
  ];
  it("ranks by amount or by share of turnover on each side", () => {
    expect(rankStocks(stocks, "amount", "buy").map((s) => s.company_id)).toEqual(["big", "small"]);
    expect(rankStocks(stocks, "turnover", "buy").map((s) => s.company_id)).toEqual(["small", "big"]);
    expect(rankStocks(stocks, "amount", "sell").map((s) => s.company_id)).toEqual(["seller"]);
  });
  it("groups by stage with the largest recent move first", () => {
    const groups = groupByStage(stocks);
    expect(groups.accumulating.map((s) => s.company_id)).toEqual(["big", "small"]);
    expect(groups.distributing.map((s) => s.company_id)).toEqual(["seller"]);
    expect(groups.starting).toEqual([]);
  });
});
