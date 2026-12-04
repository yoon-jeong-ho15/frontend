import { describe, expect, it } from "vitest";
import type { CompanyPage, CompanyPageToday } from "~/types/companyPage";
import {
  comparisonLabel,
  daysSearch,
  describeCompanyPage,
  monthDayLabel,
  parseDays,
  streakText,
} from "./companyPage";

const today = (over: Partial<CompanyPageToday> = {}): CompanyPageToday => ({
  date: "20261203",
  amount: 418223,
  turnover_pct: 0.3,
  streak_days: 6,
  streak_amount: 418223,
  larger_than_pct: 48,
  prior_avg_abs: 100000,
  history_days: 60,
  ...over,
});

const page = (
  over: { today?: Partial<CompanyPageToday>; summary?: Partial<CompanyPage["summary"]>; days?: CompanyPage["days"] } = {},
): CompanyPage => ({
  as_of: "20261203",
  days: over.days ?? 90,
  company: {
    id: "005930",
    name: "삼성전자",
    sector_name: null,
    market: "KOSPI",
    market_cap_krw: null,
    classification_as_of: null,
  },
  rows: [],
  summary: {
    collected_days: 90,
    net_amount: 662000,
    buy_days: 50,
    sell_days: 40,
    price_change_pct: -20,
    ...over.summary,
  },
  today: today(over.today),
});

describe("parseDays", () => {
  it.each([
    ["30", 30],
    ["365", 365],
    [null, 90],
    ["", 90],
    ["7", 90],
    ["abc", 90],
    ["90.0", 90],
  ])("%s -> %s", (input, expected) => {
    expect(parseDays(input as string | null)).toBe(expected);
  });
  it("daysSearch omits the default", () => {
    expect(daysSearch(90)).toBe("");
    expect(daysSearch(30)).toBe("?days=30");
  });
});

describe("monthDayLabel", () => {
  it("drops leading zeros", () => {
    expect(monthDayLabel("20261203")).toBe("12월 3일");
    expect(monthDayLabel("20260105")).toBe("1월 5일");
  });
});

describe("streakText", () => {
  it("describes direction", () => {
    expect(streakText(today({ streak_days: 6 }))).toBe("6일째 순매수");
    expect(streakText(today({ streak_days: -3 }))).toBe("3일째 순매도");
    expect(streakText(today({ streak_days: 0 }))).toBe("방향 없음");
  });
});

describe("comparisonLabel", () => {
  it("applies thresholds", () => {
    expect(comparisonLabel(today({ amount: null }))).toBeNull();
    expect(comparisonLabel(today({ history_days: 30 }))).toBe("비교할 이력이 부족해요");
    expect(comparisonLabel(today({ larger_than_pct: 95 }))).toBe("최근 60거래일 중 가장 큰 수준");
    expect(comparisonLabel(today({ larger_than_pct: 80 }))).toBe("평소보다 큼");
    expect(comparisonLabel(today({ larger_than_pct: 48 }))).toBe("평소 범위");
    expect(comparisonLabel(today({ larger_than_pct: 20 }))).toBe("평소보다 작음");
  });
});

describe("describeCompanyPage", () => {
  it("builds title and description", () => {
    expect(describeCompanyPage(page())).toEqual({
      title: "삼성전자 국민연금(연기금) 매매 동향 · NPS today",
      description:
        "12월 3일 기준 연기금 6일 연속 순매수(+4,182억). 최근 90거래일 순매수 +6,620억, 같은 기간 주가 -20.0%.",
    });
  });
  it("handles a one-day streak", () => {
    expect(
      describeCompanyPage(page({ today: { streak_days: 1, amount: 36623, streak_amount: 36623 } })).description,
    ).toContain("12월 3일 기준 연기금 순매수(+366억).");
  });
  it("handles sell streaks", () => {
    const d = (t: Partial<CompanyPageToday>) => describeCompanyPage(page({ today: t })).description;
    expect(d({ streak_days: -3, amount: -50000, streak_amount: -123456 })).toContain(
      "연기금 3일 연속 순매도(-1,235억).",
    );
    expect(d({ streak_days: -1, amount: -50000, streak_amount: -50000 })).toContain(
      "연기금 순매도(-500억).",
    );
  });
  it("handles zero and missing amounts", () => {
    expect(describeCompanyPage(page({ today: { amount: 0, streak_days: 0, streak_amount: 0 } })).description).toContain(
      "12월 3일 기준 연기금 순매수·순매도 없음.",
    );
    expect(describeCompanyPage(page({ today: { amount: null, streak_days: 0, streak_amount: 0 } })).description).toContain(
      "12월 3일 기준 연기금 수급 미수집.",
    );
  });
  it("handles net sell, zero net, missing price, partial collection", () => {
    expect(describeCompanyPage(page({ summary: { net_amount: -123456 } })).description).toContain("순매도 1,235억");
    expect(describeCompanyPage(page({ summary: { net_amount: -40 } })).description).toContain(
      "순매도 0억",
    );
    expect(describeCompanyPage(page({ summary: { net_amount: 0 } })).description).toContain(
      "최근 90거래일 순매수·순매도 없음",
    );
    expect(describeCompanyPage(page({ summary: { price_change_pct: null } })).description).toContain(
      "최근 90거래일 순매수 +6,620억.",
    );
    expect(describeCompanyPage(page({ summary: { collected_days: 40 } })).description).toContain("최근 40거래일");
    expect(describeCompanyPage(page({ summary: { collected_days: 0 } })).description).toContain(
      "최근 90거래일 수급 미수집, 같은 기간 주가 -20.0%.",
    );
  });
  it("formats positive and zero price changes", () => {
    expect(describeCompanyPage(page({ summary: { price_change_pct: 3.5 } })).description).toContain("주가 +3.5%");
    expect(describeCompanyPage(page({ summary: { price_change_pct: 0 } })).description).toContain("주가 0.0%");
  });
});
