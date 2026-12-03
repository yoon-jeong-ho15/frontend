export type RangeDays = 30 | 90 | 180 | 365;

export interface CompanyPageRow {
  date: string;
  amount: number | null;
  quantity: number | null;
  adjusted_close: number | null;
  close: number | null;
  change_pct: number | null;
  turnover_krw: number | null;
  turnover_pct: number | null;
}

export interface CompanyPageCompany {
  id: string;
  name: string;
  sector_name: string | null;
  market: string | null;
  market_cap_krw: number | null;
  classification_as_of: string | null;
}

export interface CompanyPageSummary {
  collected_days: number;
  net_amount: number;
  buy_days: number;
  sell_days: number;
  price_change_pct: number | null;
}

export interface CompanyPageToday {
  date: string;
  amount: number | null;
  turnover_pct: number | null;
  streak_days: number;
  streak_amount: number;
  larger_than_pct: number | null;
  prior_avg_abs: number | null;
  history_days: number;
}

export interface CompanyPage {
  as_of: string;
  days: RangeDays;
  company: CompanyPageCompany;
  rows: CompanyPageRow[];
  summary: CompanyPageSummary;
  today: CompanyPageToday;
}
