import { supabase } from "~/lib/supabase";
import { FUND_NET_BUY_TABLE } from "~/constants";
import type { NetBuyRecord } from "~/types/domain";
import { forEachPage } from "./pagination";

const TRADE_COLUMNS = "date, company_id, quantity, amount";

function normalizeRecord(record: NetBuyRecord): NetBuyRecord {
  const quantity = Number(record.quantity ?? 0);
  const amount = Number(record.amount ?? 0);
  if (!Number.isFinite(quantity) || !Number.isFinite(amount)) {
    throw new Error("거래 데이터에 유효하지 않은 숫자가 포함되어 있습니다.");
  }
  return { ...record, quantity, amount };
}

export async function fetchCompanyNetBuyHistory(
  companyId: string,
  limitDays: number = 30,
  signal = new AbortController().signal,
): Promise<NetBuyRecord[]> {
  const { data, error } = await supabase
    .from(FUND_NET_BUY_TABLE)
    .select(TRADE_COLUMNS)
    .eq("company_id", companyId)
    .order("date", { ascending: false })
    .limit(limitDays)
    .abortSignal(signal);
  if (error)
    throw new Error(`기업 거래 내역을 불러오지 못했습니다: ${error.message}`);
  return (data || []).map(normalizeRecord);
}

export async function fetchDateNetBuyRecords(
  date: string,
  signal = new AbortController().signal,
): Promise<NetBuyRecord[]> {
  const records: NetBuyRecord[] = [];
  await forEachPage<NetBuyRecord>(
    (from, to) =>
      supabase
        .from(FUND_NET_BUY_TABLE)
        .select(TRADE_COLUMNS)
        .eq("date", date)
        .order("company_id")
        .range(from, to)
        .abortSignal(signal),
    (rows) => records.push(...rows.map(normalizeRecord)),
    "일별 거래 내역을 불러오지 못했습니다",
    signal,
  );
  return records;
}

export async function fetchAvailableTradingDates(
  signal = new AbortController().signal,
): Promise<string[]> {
  const { data, error } = await supabase
    .rpc("get_distinct_trading_dates")
    .abortSignal(signal);
  if (error)
    throw new Error(`거래일 목록을 불러오지 못했습니다: ${error.message}`);
  return data ? data.map((item: { date: string }) => item.date) : [];
}

export async function fetchDailyTotalAmounts(
  signal = new AbortController().signal,
): Promise<Record<string, number>> {
  // Summed in the database: one small payload instead of paging through every trade row.
  const { data, error } = await supabase
    .rpc("get_daily_total_amounts")
    .abortSignal(signal);
  if (error)
    throw new Error(`일별 합계를 불러오지 못했습니다: ${error.message}`);
  const totals: Record<string, number> = {};
  for (const [date, value] of Object.entries(
    (data ?? {}) as Record<string, unknown>,
  )) {
    const amount = Number(value ?? 0);
    if (!Number.isFinite(amount))
      throw new Error("일별 거래 금액이 올바르지 않습니다.");
    totals[date] = amount;
  }
  return totals;
}
