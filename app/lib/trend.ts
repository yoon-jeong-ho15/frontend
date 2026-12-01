import type { TrendStockRaw, TrendWindow } from "~/types/trend";

export const STAGES = ["starting", "accumulating", "slowing", "turning", "distributing"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_INFO: Record<Stage, { label: string; rule: string; tone: "buy" | "sell" | "neutral" }> = {
  starting: { label: "새로 사기 시작", rule: "앞 절반은 순매도·0, 뒤 절반은 순매수", tone: "buy" },
  accumulating: { label: "계속 사는 중", rule: "앞뒤 모두 순매수, 뒤 절반이 앞 절반의 50% 이상", tone: "buy" },
  slowing: { label: "사는 속도 둔화", rule: "앞뒤 모두 순매수, 뒤 절반이 앞 절반의 50% 미만", tone: "neutral" },
  turning: { label: "팔기 시작", rule: "앞 절반은 순매수, 뒤 절반은 순매도·0", tone: "sell" },
  distributing: { label: "계속 파는 중", rule: "앞뒤 모두 순매도", tone: "sell" },
};

export interface TrendStock {
  company_id: string;
  name: string;
  sector_name: string;
  /** Window amounts, oldest first. */
  amounts: (number | null)[];
  /** Running total; days not collected carry the previous total forward. */
  cumulative: number[];
  total: number;
  complete: boolean;
  earlier: number;
  recent: number;
  stage: Stage | null;
  /** Share of the largest single day among days that moved in the total's direction (0–1). */
  topDayShare: number | null;
  activeDays: number;
  turnoverPct: number | null;
  priceChange: number | null;
}

export function classifyStage(earlier: number, recent: number): Stage | null {
  if (earlier <= 0 && recent > 0) return "starting";
  if (earlier > 0 && recent >= earlier / 2) return "accumulating";
  if (earlier > 0 && recent > 0) return "slowing";
  if (earlier > 0) return "turning";
  if (earlier < 0 || recent < 0) return "distributing";
  return null;
}

export function analyzeStock(stock: TrendStockRaw, window: TrendWindow): TrendStock {
  const amounts = stock.amounts.slice(-window);
  const half = Math.floor(amounts.length / 2);
  let running = 0;
  const cumulative = amounts.map((value) => (running += value ?? 0));
  const sum = (values: (number | null)[]) => values.reduce<number>((acc, value) => acc + (value ?? 0), 0);
  const total = running;
  const complete = amounts.length === window && amounts.every((value) => value !== null);
  const earlier = sum(amounts.slice(0, half));
  const recent = sum(amounts.slice(half));
  const direction = Math.sign(total);
  const sameSide = amounts.filter((value): value is number => value !== null && Math.sign(value) === direction && value !== 0);
  const sideTotal = sameSide.reduce((acc, value) => acc + Math.abs(value), 0);
  return {
    company_id: stock.company_id,
    name: stock.name,
    sector_name: stock.sector_name,
    amounts,
    cumulative,
    total,
    complete,
    earlier,
    recent,
    stage: complete ? classifyStage(earlier, recent) : null,
    topDayShare: direction && sideTotal ? Math.max(...sameSide.map(Math.abs)) / sideTotal : null,
    activeDays: sameSide.length,
    turnoverPct: window === 20 ? stock.turnover_pct_20 : stock.turnover_pct_60,
    priceChange: window === 20 ? stock.price_change_20 : stock.price_change_60,
  };
}

export type RankMode = "amount" | "turnover";
export type Side = "buy" | "sell";

export function rankStocks(stocks: TrendStock[], mode: RankMode, side: Side, limit = 10) {
  const sign = side === "buy" ? 1 : -1;
  const value = (stock: TrendStock) => (mode === "amount" ? stock.total : stock.turnoverPct);
  return stocks
    .filter((stock) => {
      const v = value(stock);
      return v !== null && v * sign > 0 && stock.total * sign > 0;
    })
    .sort((a, b) => (value(b)! - value(a)!) * sign)
    .slice(0, limit);
}

export function groupByStage(stocks: TrendStock[]) {
  const groups = Object.fromEntries(STAGES.map((stage) => [stage, [] as TrendStock[]])) as Record<Stage, TrendStock[]>;
  for (const stock of stocks) if (stock.stage) groups[stock.stage].push(stock);
  for (const stage of STAGES) {
    const sign = STAGE_INFO[stage].tone === "sell" ? -1 : 1;
    // Within a stage, the stocks whose recent half moved the most come first.
    groups[stage].sort((a, b) => (b.recent - a.recent) * sign);
  }
  return groups;
}

/** "Steady" accumulation spreads across many days; "burst" puts half or more on one day. */
export function patternOf(stock: TrendStock): "steady" | "burst" | null {
  if (stock.topDayShare === null) return null;
  return stock.topDayShare >= 0.5 ? "burst" : "steady";
}
