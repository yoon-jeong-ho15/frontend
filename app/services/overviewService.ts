import { supabase } from "~/lib/supabase";
import type { InsightWindow } from "~/types/insights";
import type { DashboardOverview, OverviewDay, OverviewStock } from "~/types/overview";

const fail = (detail: string): never => {
  throw new Error(`대시보드 데이터 형식이 올바르지 않습니다: ${detail}`);
};
function object(input: unknown, at: string): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) fail(at);
  return input as Record<string, unknown>;
}
function num(input: unknown, at: string): number {
  if ((typeof input !== "number" && typeof input !== "string") || input === "" || !Number.isFinite(Number(input))) fail(at);
  return Number(input);
}
const maybeNum = (input: unknown, at: string) => (input === null || input === undefined ? null : num(input, at));
function date(input: unknown, at: string): string | null {
  if (input === null) return null;
  if (typeof input !== "string" || !/^\d{8}$/.test(input)) fail(at);
  return input as string;
}
function text(input: unknown, at: string): string {
  if (typeof input !== "string") fail(at);
  return (input as string).trim();
}
function list(input: unknown, at: string): unknown[] {
  if (!Array.isArray(input)) fail(at);
  return input as unknown[];
}

function normalizeDay(input: unknown): OverviewDay {
  const row = object(input, "daily");
  return {
    date: date(row.date, "daily.date") ?? fail("daily.date"),
    net_amount: num(row.net_amount, "daily.net_amount"),
    buy_count: num(row.buy_count, "daily.buy_count"),
    sell_count: num(row.sell_count, "daily.sell_count"),
    company_count: num(row.company_count, "daily.company_count"),
    kospi_change: maybeNum(row.kospi_change, "daily.kospi_change"),
  };
}

function normalizeStock(input: unknown): OverviewStock {
  const row = object(input, "stocks");
  return {
    company_id: text(row.company_id, "company_id"),
    name: text(row.name, "name"),
    sector_name: text(row.sector_name, "sector_name"),
    today_amount: num(row.today_amount, "today_amount"),
    today_turnover_pct: maybeNum(row.today_turnover_pct, "today_turnover_pct"),
    today_price_change: maybeNum(row.today_price_change, "today_price_change"),
    history_days: num(row.history_days ?? 0, "history_days"),
    prior_avg_abs: num(row.prior_avg_abs ?? 0, "prior_avg_abs"),
    larger_than_pct: num(row.larger_than_pct ?? 0, "larger_than_pct"),
    streak_days: num(row.streak_days ?? 0, "streak_days"),
    streak_amount: num(row.streak_amount ?? 0, "streak_amount"),
    window_amount: maybeNum(row.window_amount, "window_amount"),
    previous_amount: maybeNum(row.previous_amount, "previous_amount"),
    window_turnover_pct: maybeNum(row.window_turnover_pct, "window_turnover_pct"),
    window_price_change: maybeNum(row.window_price_change, "window_price_change"),
  };
}

export function normalizeOverview(input: unknown): DashboardOverview {
  const data = object(input, "root");
  if (data.window_days !== 5 && data.window_days !== 20) fail("window_days");
  return {
    as_of: date(data.as_of, "as_of"),
    window_days: data.window_days as 5 | 20,
    period_start: date(data.period_start ?? null, "period_start"),
    previous_start: date(data.previous_start ?? null, "previous_start"),
    previous_end: date(data.previous_end ?? null, "previous_end"),
    classification_as_of: date(data.classification_as_of ?? null, "classification_as_of"),
    daily: list(data.daily, "daily").map(normalizeDay),
    stocks: list(data.stocks, "stocks").map(normalizeStock),
  };
}

export async function fetchOverview(days: InsightWindow, signal: AbortSignal): Promise<DashboardOverview> {
  const { data, error } = await supabase.rpc("get_dashboard_overview", { window_days: days }).abortSignal(signal);
  if (error) throw new Error(`대시보드 데이터를 불러오지 못했습니다: ${error.message}`);
  signal.throwIfAborted();
  return normalizeOverview(data);
}
