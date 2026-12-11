import { supabase } from "~/lib/supabase";
import { rpcParser } from "./rpcParse";
import type { FlowTrend, TrendStockRaw } from "~/types/trend";

const { fail, object, list, num, maybeNum, date, maybeDate } = rpcParser("수급 트렌드");

function normalizeStock(input: unknown, length: number): TrendStockRaw {
  const row = object(input, "stocks");
  if (typeof row.company_id !== "string" || typeof row.name !== "string") fail("stocks.name");
  const amounts = list(row.amounts, "amounts").map((value) => maybeNum(value, "amounts"));
  if (amounts.length !== length) fail("amounts.length");
  return {
    company_id: row.company_id as string,
    name: (row.name as string).trim(),
    sector_name: typeof row.sector_name === "string" ? row.sector_name.trim() : "기타",
    amounts,
    turnover_pct_20: maybeNum(row.turnover_pct_20, "turnover_pct_20"),
    turnover_pct_60: maybeNum(row.turnover_pct_60, "turnover_pct_60"),
    price_change_20: maybeNum(row.price_change_20, "price_change_20"),
    price_change_60: maybeNum(row.price_change_60, "price_change_60"),
  };
}

export function normalizeFlowTrend(input: unknown): FlowTrend {
  const data = object(input, "root");
  const dates = list(data.dates, "dates").map((value) => date(value, "dates"));
  return {
    as_of: data.as_of === undefined ? fail("as_of") : maybeDate(data.as_of, "as_of"),
    dates,
    kospi: list(data.kospi, "kospi").map((value) => num(value, "kospi")),
    classification_as_of: maybeDate(data.classification_as_of, "classification_as_of"),
    stocks: list(data.stocks, "stocks").map((stock) => normalizeStock(stock, dates.length)),
  };
}

export async function fetchFlowTrend(signal: AbortSignal): Promise<FlowTrend> {
  const { data, error } = await supabase.rpc("get_flow_trend").abortSignal(signal);
  if (error) throw new Error(`수급 트렌드를 불러오지 못했습니다: ${error.message}`);
  signal.throwIfAborted();
  return normalizeFlowTrend(data);
}
