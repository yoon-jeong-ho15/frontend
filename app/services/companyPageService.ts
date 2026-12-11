import { supabase } from "~/lib/supabase";
import { rpcParser } from "./rpcParse";
import type {
  CompanyPage,
  CompanyPageCompany,
  CompanyPageRow,
  CompanyPageSummary,
  CompanyPageToday,
  RangeDays,
} from "~/types/companyPage";

const { fail, object, list, num, maybeNum, date, maybeDate, text, maybeText } = rpcParser("종목");

function normalizeRow(input: unknown): CompanyPageRow {
  const row = object(input, "rows");
  return {
    date: date(row.date, "rows.date"),
    amount: maybeNum(row.amount, "rows.amount"),
    quantity: maybeNum(row.quantity, "rows.quantity"),
    adjusted_close: maybeNum(row.adjusted_close, "rows.adjusted_close"),
    close: maybeNum(row.close, "rows.close"),
    change_pct: maybeNum(row.change_pct, "rows.change_pct"),
    turnover_krw: maybeNum(row.turnover_krw, "rows.turnover_krw"),
    turnover_pct: maybeNum(row.turnover_pct, "rows.turnover_pct"),
  };
}

function normalizeCompany(input: unknown): CompanyPageCompany {
  const row = object(input, "company");
  return {
    id: text(row.id, "company.id"),
    name: text(row.name, "company.name"),
    sector_name: maybeText(row.sector_name, "company.sector_name"),
    market: maybeText(row.market, "company.market"),
    market_cap_krw: maybeNum(row.market_cap_krw, "company.market_cap_krw"),
    classification_as_of: maybeDate(row.classification_as_of, "company.classification_as_of"),
  };
}

function normalizeSummary(input: unknown): CompanyPageSummary {
  const row = object(input, "summary");
  return {
    collected_days: num(row.collected_days, "summary.collected_days"),
    net_amount: num(row.net_amount, "summary.net_amount"),
    buy_days: num(row.buy_days, "summary.buy_days"),
    sell_days: num(row.sell_days, "summary.sell_days"),
    price_change_pct: maybeNum(row.price_change_pct, "summary.price_change_pct"),
  };
}

function normalizeToday(input: unknown): CompanyPageToday {
  const row = object(input, "today");
  return {
    date: date(row.date, "today.date"),
    amount: maybeNum(row.amount, "today.amount"),
    turnover_pct: maybeNum(row.turnover_pct, "today.turnover_pct"),
    streak_days: num(row.streak_days, "today.streak_days"),
    streak_amount: num(row.streak_amount, "today.streak_amount"),
    larger_than_pct: maybeNum(row.larger_than_pct, "today.larger_than_pct"),
    prior_avg_abs: maybeNum(row.prior_avg_abs, "today.prior_avg_abs"),
    history_days: num(row.history_days, "today.history_days"),
  };
}

export function normalizeCompanyPage(input: unknown): CompanyPage | null {
  if (input === null || input === undefined) return null;
  const data = object(input, "root");
  if (data.days !== 30 && data.days !== 90 && data.days !== 180 && data.days !== 365) fail("days");
  return {
    as_of: date(data.as_of, "as_of"),
    days: data.days as RangeDays,
    company: normalizeCompany(data.company),
    rows: list(data.rows, "rows").map(normalizeRow),
    summary: normalizeSummary(data.summary),
    today: normalizeToday(data.today),
  };
}

export async function fetchCompanyPage(companyId: string, days: RangeDays, signal?: AbortSignal): Promise<CompanyPage | null> {
  const query = supabase.rpc("get_company_page", { p_company_id: companyId, p_days: days });
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error) throw new Error(`종목 데이터를 불러오지 못했습니다: ${error.message}`);
  signal?.throwIfAborted();
  return normalizeCompanyPage(data);
}
