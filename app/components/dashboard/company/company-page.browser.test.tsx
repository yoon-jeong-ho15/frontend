import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompanyDashboardHeader } from "./CompanyDashboardHeader";
import { CompanyFlowPanel } from "./CompanyFlowPanel";
import { CompanyHistoryTable } from "./CompanyHistoryTable";
import { PriceFlowChart, priceText } from "./PriceFlowChart";
import { TodayCards } from "./TodayCards";
import type {
  CompanyPage,
  CompanyPageRow,
  CompanyPageToday,
} from "~/types/companyPage";

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  localStorage.removeItem("nps-watchlist");
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  localStorage.removeItem("nps-watchlist");
});
async function render(node: React.ReactNode) {
  await act(async () => root.render(<MemoryRouter>{node}</MemoryRouter>));
}

const today = (over: Partial<CompanyPageToday> = {}): CompanyPageToday => ({
  date: "20261203",
  amount: 36623,
  turnover_pct: 1.2,
  streak_days: 3,
  streak_amount: 90000,
  larger_than_pct: 88,
  prior_avg_abs: 20000,
  history_days: 60,
  ...over,
});
const row = (over: Partial<CompanyPageRow> = {}): CompanyPageRow => ({
  date: "20261203",
  amount: 1000,
  quantity: 10,
  adjusted_close: 199700,
  close: 199700,
  change_pct: 2.1,
  turnover_krw: 1,
  turnover_pct: 1.2,
  ...over,
});

describe("company page components", () => {
  it("shows a not-collected message instead of cards when today's flow is missing", async () => {
    await render(<TodayCards today={today({ amount: null })} />);
    expect(container.textContent).toContain("기준일 수급이 수집되지 않았어요");
    expect(container.textContent).not.toContain("오늘 순매수");
  });

  it("says history is too short for a newly added stock", async () => {
    await render(<TodayCards today={today({ history_days: 30 })} />);
    expect(container.textContent).toContain("비교할 이력이 부족해요");
  });

  it("omits the average line when history is shorter than 40 days", async () => {
    await render(
      <TodayCards today={today({ history_days: 30, prior_avg_abs: 0 })} />,
    );
    expect(container.textContent).not.toContain("최근 60거래일 평균");
    await render(<TodayCards today={today({ history_days: 60 })} />);
    expect(container.textContent).toContain("최근 60거래일 평균");
  });

  it("shows not-collected copy instead of zeros when nothing was collected", async () => {
    const page: CompanyPage = {
      as_of: "20261203",
      days: 90,
      company: {
        id: "005930",
        name: "삼성전자",
        sector_name: null,
        market: null,
        market_cap_krw: null,
        classification_as_of: null,
      },
      rows: [],
      summary: {
        collected_days: 0,
        net_amount: 0,
        buy_days: 0,
        sell_days: 0,
        price_change_pct: null,
      },
      today: today({ amount: null }),
    };
    await render(<CompanyFlowPanel page={page} onDaysChange={() => {}} />);
    const text = container.querySelector(".chart-summary")!.textContent!;
    expect(text).toContain("수급 미수집");
    expect(text).not.toContain("0백만원");
    expect(text).not.toContain("매수 0일");
  });

  it("marks missing and suspended days instead of showing zero", async () => {
    await render(
      <CompanyHistoryTable
        companyId="005930"
        rows={[
          row({
            amount: null,
            quantity: null,
            close: null,
            change_pct: null,
            turnover_pct: null,
          }),
        ]}
      />,
    );
    const tr = container.querySelector("tbody tr")!;
    expect(tr.textContent).toContain("미수집");
    expect(tr.textContent).toContain("—");
    const cells = [...tr.querySelectorAll("td")].map((td) => td.textContent!);
    expect(cells.some((t) => t.startsWith("0") || t.startsWith("+0"))).toBe(false);
  });

  it("draws one bar per collected day and a price line", async () => {
    const rows = [
      row({ date: "20261127" }),
      row({ date: "20261130", amount: -500 }),
      row({ date: "20261201", amount: null }),
      row({ date: "20261202", amount: 700 }),
      row({ date: "20261203", amount: 300 }),
    ];
    // Global CSS is not loaded in tests, so give the chart a real size.
    await render(
      <div style={{ width: 600 }}>
        <style>{".flow-chart { height: 255px; }"}</style>
        <PriceFlowChart rows={rows} />
      </div>,
    );
    await vi.waitFor(() =>
      expect(container.querySelectorAll(".recharts-bar-rectangle")).toHaveLength(4),
    );
    expect(container.querySelectorAll(".recharts-line-curve")).toHaveLength(1);
  });

  it("formats the tooltip price from the adjusted close", () => {
    expect(
      priceText(row({ close: 400000, adjusted_close: 199700, change_pct: 2.1 })),
    ).toBe("199,700원 (+2.1%)");
    expect(priceText(row({ adjusted_close: null }))).toBe("—");
  });

  it("shows market cap and sector in the header", async () => {
    await render(
      <CompanyDashboardHeader
        company={{
          id: "005930",
          name: "삼성전자",
          sector_name: "전기·전자",
          market: "KOSPI200",
          market_cap_krw: 1167501800000000,
          classification_as_of: null,
        }}
        sortedCompanies={[]}
        onCompanyChange={() => {}}
      />,
    );
    expect(container.textContent).toContain("005930 · 전기·전자 · 시가총액 1,167조");
  });
});
