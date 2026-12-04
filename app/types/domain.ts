export interface Company {
  id: string;
  name: string;
  logo_url?: string;
  logoUrl?: string;
}

export interface NetBuyRecord {
  date: string;
  company_id: string;
  quantity: number;
  amount: number;
}

export interface RecordWithCompany extends NetBuyRecord {
  company_name: string;
}

export interface DayDashboardMetrics {
  totalBuyAmount: number;
  totalSellAmount: number;
  netAmount: number;
  buyCount: number;
  sellCount: number;
}
