import type { InsightWindow } from "./insights";

// All amounts are in millions of KRW, matching kospi_fund_net_buy.amount.
export interface OverviewDay {
  date: string;
  net_amount: number;
  buy_count: number;
  sell_count: number;
  company_count: number;
  kospi_change: number | null;
}

export interface OverviewStock {
  company_id: string;
  name: string;
  sector_name: string;
  today_amount: number;
  today_turnover_pct: number | null;
  today_price_change: number | null;
  history_days: number;
  prior_avg_abs: number;
  /** Share (%) of the prior 60 collected days whose |amount| was smaller than today's. */
  larger_than_pct: number;
  /** Positive = consecutive net-buy days ending today, negative = net-sell. */
  streak_days: number;
  streak_amount: number;
  /** Null when any day of the window was not collected. */
  window_amount: number | null;
  previous_amount: number | null;
  window_turnover_pct: number | null;
  window_price_change: number | null;
}

export interface DashboardOverview {
  as_of: string | null;
  window_days: InsightWindow;
  period_start: string | null;
  previous_start: string | null;
  previous_end: string | null;
  classification_as_of: string | null;
  daily: OverviewDay[];
  stocks: OverviewStock[];
}
