import { describe, expect, it, vi } from "vitest";
vi.mock("~/lib/supabase", () => ({ supabase: {} }));
import { normalizeCompanyPage } from "./companyPageService";

const payload = () => ({
  as_of: "20261203",
  days: 90,
  company: { id: "005930", name: "삼성전자", sector_name: "전기·전자", market: "KOSPI200", market_cap_krw: 1167501800000000, classification_as_of: "20261203" },
  rows: [{ date: "20260724", amount: -55415, quantity: -226000, adjusted_close: 249500, close: 249500, change_pct: -1.77, turnover_krw: 2900000000000, turnover_pct: -1.91 }],
  summary: { collected_days: 90, net_amount: 662000, buy_days: 46, sell_days: 44, price_change_pct: -19.96 },
  today: { date: "20261203", amount: 36623, turnover_pct: 1.35, streak_days: 6, streak_amount: 418223, larger_than_pct: 48.3, prior_avg_abs: 54680.2, history_days: 60 },
});

describe("normalizeCompanyPage", () => {
  it("keeps missing flow and price as null instead of zero", () => {
    const p = payload();
    p.rows[0] = { ...p.rows[0], amount: null, adjusted_close: null, turnover_pct: null } as never;
    const data = normalizeCompanyPage(p)!;
    expect(data.rows[0].amount).toBeNull();
    expect(data.rows[0].adjusted_close).toBeNull();
    expect(data.rows[0].turnover_pct).toBeNull();
  });
  it("coerces numeric strings and trims the company name", () => {
    const p = payload();
    p.today = { ...p.today, amount: "36623" } as never;
    p.company.name = " 삼성전자 ";
    const data = normalizeCompanyPage(p)!;
    expect(data.today.amount).toBe(36623);
    expect(data.company.name).toBe("삼성전자");
  });
  it("returns null for an unknown company", () => {
    expect(normalizeCompanyPage(null)).toBeNull();
  });
  it("rejects corrupt payloads", () => {
    expect(() => normalizeCompanyPage({ ...payload(), days: 7 })).toThrow();
    expect(() => normalizeCompanyPage({ ...payload(), rows: null })).toThrow();
    expect(() => normalizeCompanyPage({ ...payload(), rows: [{ ...payload().rows[0], date: "2026-12-03" }] })).toThrow();
    expect(() => normalizeCompanyPage({ ...payload(), today: { ...payload().today, streak_days: "abc" } })).toThrow();
  });
});
