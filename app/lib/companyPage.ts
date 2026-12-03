import type {
  CompanyPage,
  CompanyPageToday,
  RangeDays,
} from "~/types/companyPage";
import { formatEok } from "./format";
import { SITE_NAME } from "./site";

export const RANGE_OPTIONS: RangeDays[] = [30, 90, 180, 365];
export const DEFAULT_DAYS: RangeDays = 90;

export function parseDays(value: string | null): RangeDays {
  const match = RANGE_OPTIONS.find((days) => String(days) === value);
  return match ?? DEFAULT_DAYS;
}

export function daysSearch(days: RangeDays): string {
  return days === DEFAULT_DAYS ? "" : `?days=${days}`;
}

export function monthDayLabel(date: string): string {
  return `${Number(date.slice(4, 6))}월 ${Number(date.slice(6, 8))}일`;
}

export function streakText(today: CompanyPageToday): string {
  if (today.streak_days > 0) return `${today.streak_days}일째 순매수`;
  if (today.streak_days < 0) return `${-today.streak_days}일째 순매도`;
  return "방향 없음";
}

export function comparisonLabel(today: CompanyPageToday): string | null {
  if (today.amount === null) return null;
  if (today.history_days < 40 || today.larger_than_pct === null) {
    return "비교할 이력이 부족해요";
  }
  if (today.larger_than_pct >= 95) return "최근 60거래일 중 가장 큰 수준";
  if (today.larger_than_pct >= 80) return "평소보다 큼";
  if (today.larger_than_pct > 20) return "평소 범위";
  return "평소보다 작음";
}

function todayClause(today: CompanyPageToday): string {
  if (today.amount === null) return "연기금 수급 미수집";
  if (today.amount === 0) return "연기금 순매수·순매도 없음";
  const side = today.amount > 0 ? "순매수" : "순매도";
  if (Math.abs(today.streak_days) >= 2) {
    return `연기금 ${Math.abs(today.streak_days)}일 연속 ${side}(${formatEok(today.streak_amount)})`;
  }
  return `연기금 ${side}(${formatEok(today.amount)})`;
}

function periodClause(page: CompanyPage): string {
  const { summary, days } = page;
  if (summary.collected_days === 0) return `최근 ${days}거래일 수급 미수집`;
  const prefix = `최근 ${summary.collected_days}거래일`;
  if (summary.net_amount === 0) return `${prefix} 순매수·순매도 없음`;
  const side = summary.net_amount > 0 ? "순매수" : "순매도";
  const amount =
    summary.net_amount > 0
      ? formatEok(summary.net_amount)
      : formatEok(Math.abs(summary.net_amount)).replace(/^\+/, "");
  return `${prefix} ${side} ${amount}`;
}

function priceClause(change: number | null): string {
  if (change === null) return "";
  const rounded = change.toFixed(1);
  const sign = change > 0 && rounded !== "0.0" ? "+" : "";
  return `, 같은 기간 주가 ${sign}${rounded === "-0.0" ? "0.0" : rounded}%`;
}

export function describeCompanyPage(page: CompanyPage): {
  title: string;
  description: string;
} {
  return {
    title: `${page.company.name} 국민연금(연기금) 매매 동향 · ${SITE_NAME}`,
    description: `${monthDayLabel(page.as_of)} 기준 ${todayClause(page.today)}. ${periodClause(page)}${priceClause(page.summary.price_change_pct)}.`,
  };
}
