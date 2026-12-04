import { describe, expect, it } from "vitest";
import type { CompanyPage } from "~/types/companyPage";
import { buildCompanyMeta } from "./companyMeta";
import { describeCompanyPage } from "./companyPage";
import { CACHE_CONTROL, cacheHeaders } from "./site";

const page: CompanyPage = {
  as_of: "20261203",
  days: 90,
  company: {
    id: "005930",
    name: "삼성전자",
    sector_name: null,
    market: "KOSPI",
    market_cap_krw: null,
    classification_as_of: null,
  },
  rows: [],
  summary: { collected_days: 90, net_amount: 662000, buy_days: 50, sell_days: 40, price_change_pct: -20 },
  today: {
    date: "20261203",
    amount: 418223,
    turnover_pct: 0.3,
    streak_days: 6,
    streak_amount: 418223,
    larger_than_pct: 48,
    prior_avg_abs: 100000,
    history_days: 60,
  },
};

describe("buildCompanyMeta", () => {
  it("emits title, description, canonical, OG and twitter tags", () => {
    const { title, description } = describeCompanyPage(page);
    const url = "https://nps.yoonjeongho.com/company/005930";
    const meta = buildCompanyMeta(page, "005930");
    expect(meta).toContainEqual({ title });
    expect(meta).toContainEqual({ name: "description", content: description });
    expect(meta).toContainEqual({ tagName: "link", rel: "canonical", href: url });
    expect(meta).toContainEqual({ property: "og:title", content: title });
    expect(meta).toContainEqual({ property: "og:description", content: description });
    expect(meta).toContainEqual({ property: "og:url", content: url });
    expect(meta).toContainEqual({ property: "og:image", content: "https://nps.yoonjeongho.com/og-default.png" });
    expect(meta).toContainEqual({ property: "og:type", content: "website" });
    expect(meta).toContainEqual({ property: "og:site_name", content: "NPS today" });
    expect(meta).toContainEqual({ property: "og:locale", content: "ko_KR" });
    expect(meta).toContainEqual({ name: "twitter:card", content: "summary_large_image" });
  });

  it("marks a missing company noindex without canonical", () => {
    const meta = buildCompanyMeta(null, "999999");
    expect(meta).toContainEqual({ title: "종목을 찾을 수 없어요 · NPS today" });
    expect(meta).toContainEqual({ name: "robots", content: "noindex" });
    expect(meta.some((m) => "rel" in m && m.rel === "canonical")).toBe(false);
  });
});

describe("cacheHeaders", () => {
  it("caches successes and never errors", () => {
    expect(cacheHeaders(false)["Cache-Control"]).toBe(CACHE_CONTROL);
    expect(cacheHeaders(true)["Cache-Control"]).toBe("no-store");
  });
});
