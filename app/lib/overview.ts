import type { OverviewDay, OverviewStock } from "~/types/overview";

export interface MarketPulse {
  today: OverviewDay;
  /** Share (%) of prior days whose total net flow was lower than today's. Null with fewer than 20 prior days. */
  percentile: number | null;
  priorDays: number;
  averageAbs: number;
  breadth: number | null;
  /** "against" = funds traded opposite to the KOSPI move. */
  stance: "against" | "with" | "flat" | null;
  windowNet: number;
  windowAgainstDays: number;
  windowDays: OverviewDay[];
}

export function marketPulse(daily: OverviewDay[], windowDays: number): MarketPulse | null {
  const today = daily.at(-1);
  if (!today) return null;
  const prior = daily.slice(0, -1).slice(-60);
  const windowRows = daily.slice(-windowDays);
  const stanceOf = (day: OverviewDay) =>
    day.kospi_change === null ? null
      : day.kospi_change === 0 || day.net_amount === 0 ? "flat"
        : Math.sign(day.kospi_change) !== Math.sign(day.net_amount) ? "against" : "with";
  const traded = today.buy_count + today.sell_count;
  return {
    today,
    percentile: prior.length >= 20 ? (prior.filter((day) => day.net_amount < today.net_amount).length / prior.length) * 100 : null,
    priorDays: prior.length,
    averageAbs: prior.length ? prior.reduce((sum, day) => sum + Math.abs(day.net_amount), 0) / prior.length : 0,
    breadth: traded ? (today.buy_count / traded) * 100 : null,
    stance: stanceOf(today),
    windowNet: windowRows.reduce((sum, day) => sum + day.net_amount, 0),
    windowAgainstDays: windowRows.filter((day) => stanceOf(day) === "against").length,
    windowDays: windowRows,
  };
}

export function percentileLabel(percentile: number) {
  if (percentile >= 95) return "최근 60거래일 중 가장 강한 매수 수준";
  if (percentile >= 80) return "평소보다 강한 매수";
  if (percentile > 20) return "평소 범위";
  if (percentile > 5) return "평소보다 강한 매도";
  return "최근 60거래일 중 가장 강한 매도 수준";
}

export interface UnusualStock extends OverviewStock {
  /** Today's |amount| divided by the prior 60-day average |amount|. */
  multiple: number;
}

/** Stocks whose flow today is extreme against their own history, not just large in absolute terms. */
export function unusualStocks(stocks: OverviewStock[], limit = 8): UnusualStock[] {
  return stocks
    .filter((stock) => stock.today_amount !== 0 && stock.history_days >= 40 && stock.larger_than_pct >= 95 && stock.prior_avg_abs > 0)
    .map((stock) => ({ ...stock, multiple: Math.abs(stock.today_amount) / stock.prior_avg_abs }))
    .sort((a, b) => b.multiple - a.multiple || Math.abs(b.today_amount) - Math.abs(a.today_amount))
    .slice(0, limit);
}

export function transitions(stocks: OverviewStock[], limit = 5) {
  const paired = stocks.filter(
    (stock): stock is OverviewStock & { window_amount: number; previous_amount: number } =>
      stock.window_amount !== null && stock.previous_amount !== null,
  );
  return {
    toBuy: paired.filter((s) => s.window_amount > 0 && s.previous_amount < 0).sort((a, b) => b.window_amount - a.window_amount).slice(0, limit),
    toSell: paired.filter((s) => s.window_amount < 0 && s.previous_amount > 0).sort((a, b) => a.window_amount - b.window_amount).slice(0, limit),
    toBuyCount: paired.filter((s) => s.window_amount > 0 && s.previous_amount < 0).length,
    toSellCount: paired.filter((s) => s.window_amount < 0 && s.previous_amount > 0).length,
  };
}

export function streakLeaders(stocks: OverviewStock[], minDays = 3, limit = 5) {
  const byLength = (a: OverviewStock, b: OverviewStock) =>
    Math.abs(b.streak_days) - Math.abs(a.streak_days) || Math.abs(b.streak_amount) - Math.abs(a.streak_amount);
  return {
    buy: stocks.filter((s) => s.streak_days >= minDays).sort(byLength).slice(0, limit),
    sell: stocks.filter((s) => s.streak_days <= -minDays).sort(byLength).slice(0, limit),
  };
}

export interface SectorRow {
  sector_name: string;
  current: number;
  previous: number;
  change: number;
  company_count: number;
  buy_count: number;
  sell_count: number;
}

/** Sector totals over the selected window, using only stocks collected on every day of both periods. */
export function sectorRotation(stocks: OverviewStock[]): SectorRow[] {
  const sectors = new Map<string, SectorRow>();
  for (const stock of stocks) {
    if (stock.window_amount === null || stock.previous_amount === null) continue;
    const row = sectors.get(stock.sector_name) ?? {
      sector_name: stock.sector_name, current: 0, previous: 0, change: 0, company_count: 0, buy_count: 0, sell_count: 0,
    };
    row.current += stock.window_amount;
    row.previous += stock.previous_amount;
    row.change = row.current - row.previous;
    row.company_count += 1;
    if (stock.window_amount > 0) row.buy_count += 1;
    if (stock.window_amount < 0) row.sell_count += 1;
    sectors.set(stock.sector_name, row);
  }
  return [...sectors.values()].sort((a, b) => b.current - a.current);
}

export function formatPercent(value: number | null, digits = 1, signed = true) {
  if (value === null) return "–";
  const sign = value > 0 && signed ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toLocaleString("ko-KR", { maximumFractionDigits: digits })}%`;
}
