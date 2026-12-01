export type TrendWindow = 20 | 60;

export interface TrendStockRaw {
  company_id: string;
  name: string;
  sector_name: string;
  /** Daily net amount in millions of KRW, aligned to FlowTrend.dates (oldest first). Null = not collected. */
  amounts: (number | null)[];
  turnover_pct_20: number | null;
  turnover_pct_60: number | null;
  price_change_20: number | null;
  price_change_60: number | null;
}

export interface FlowTrend {
  as_of: string | null;
  dates: string[];
  kospi: number[];
  classification_as_of: string | null;
  stocks: TrendStockRaw[];
}
