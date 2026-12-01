import { supabase } from "~/lib/supabase";
import type { FlowTrend, TrendStockRaw } from "~/types/trend";

const fail = (detail: string): never => {
  throw new Error(`수급 트렌드 데이터 형식이 올바르지 않습니다: ${detail}`);
};
function object(input: unknown, at: string): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) fail(at);
  return input as Record<string, unknown>;
}
function list(input: unknown, at: string): unknown[] {
  if (!Array.isArray(input)) fail(at);
  return input as unknown[];
}
function num(input: unknown, at: string): number {
  if ((typeof input !== "number" && typeof input !== "string") || input === "" || !Number.isFinite(Number(input))) fail(at);
  return Number(input);
}
const maybeNum = (input: unknown, at: string) => (input === null || input === undefined ? null : num(input, at));
function date(input: unknown, at: string): string {
  if (typeof input !== "string" || !/^\d{8}$/.test(input)) fail(at);
  return input as string;
}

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
    as_of: data.as_of === null ? null : date(data.as_of, "as_of"),
    dates,
    kospi: list(data.kospi, "kospi").map((value) => num(value, "kospi")),
    classification_as_of: data.classification_as_of == null ? null : date(data.classification_as_of, "classification_as_of"),
    stocks: list(data.stocks, "stocks").map((stock) => normalizeStock(stock, dates.length)),
  };
}

export async function fetchFlowTrend(signal: AbortSignal): Promise<FlowTrend> {
  const { data, error } = await supabase.rpc("get_flow_trend").abortSignal(signal);
  if (error) throw new Error(`수급 트렌드를 불러오지 못했습니다: ${error.message}`);
  signal.throwIfAborted();
  return normalizeFlowTrend(data);
}
