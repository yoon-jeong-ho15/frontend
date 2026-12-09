import { describe, expect, it } from "vitest";
import { marketPulse } from "./overview";
import { breadthSentence, headline, marketSentence, strengthSentence, todayReport, weekSentence } from "./today";
import type { OverviewDay, OverviewStock } from "~/types/overview";

const day = (date: string, net_amount: number, kospi_change: number | null = 0.5, buy = 60, sell = 40): OverviewDay => ({
  date, net_amount, buy_count: buy, sell_count: sell, company_count: 100, kospi_change,
});
const stock = (patch: Partial<OverviewStock>): OverviewStock => ({
  company_id: "000001", name: "A", sector_name: "전기전자", today_amount: 100, today_turnover_pct: 1,
  today_price_change: 0.5, history_days: 60, prior_avg_abs: 50, larger_than_pct: 50, streak_days: 1,
  streak_amount: 100, window_amount: 300, previous_amount: 200, window_turnover_pct: 1, window_price_change: 1,
  ...patch,
});
const history = Array.from({ length: 30 }, (_, i) => day(`202611${String(i).padStart(2, "0")}`, i * 10));

describe("today sentences", () => {
  it("states the headline amount without a sign", () => {
    expect(headline(123_400)).toEqual({ verb: "어치 더 샀어요", amount: "1,234억원" });
    expect(headline(-500)).toEqual({ verb: "어치 더 팔았어요", amount: "5억원" });
    expect(headline(0).amount).toBeNull();
  });

  it("explains strength against the usual day", () => {
    const strong = marketPulse([...history, day("20261130", 1000)], 5)!;
    expect(strengthSentence(strong)).toContain("손에 꼽을 만큼 많이 산");
    const usual = marketPulse([...history, day("20261130", 150)], 5)!;
    expect(strengthSentence(usual)).toContain("평소와 비슷한 수준");
    expect(strengthSentence(marketPulse([day("20261130", 1)], 5)!)).toContain("기록이 충분하지 않아서");
  });

  it("describes trading against or with the market", () => {
    expect(marketSentence(marketPulse([day("20261130", 100, -1.234)], 5)!))
      .toBe("코스피가 1.23% 내렸는데, 연기금은 오히려 샀어요. 값이 내려간 날 사들이는, 시장과 반대 방향의 움직임이에요.");
    expect(marketSentence(marketPulse([day("20261130", -100, -1)], 5)!)).toBe("코스피가 1% 내렸고, 연기금도 같은 방향으로 팔았어요.");
    expect(marketSentence(marketPulse([day("20261130", 100, null)], 5)!)).toContain("자료가 없어서");
    expect(marketSentence(marketPulse([day("20261130", 100, 0)], 5)!)).toBe("오늘 코스피는 거의 움직이지 않았어요.");
  });

  it("notices when money was concentrated in a few stocks", () => {
    expect(breadthSentence(marketPulse([day("20261130", 100, 1, 30, 70)], 5)!)).toContain("몇몇 종목에 큰돈이 몰렸다");
    expect(breadthSentence(marketPulse([day("20261130", 100, 1, 70, 30)], 5)!)).toContain("폭넓게 사들인");
    expect(breadthSentence(marketPulse([day("20261130", 0, 1, 0, 0)], 5)!)).toBe("오늘은 사거나 판 종목이 없었어요.");
  });

  it("sums the recent window", () => {
    const pulse = marketPulse([day("20261127", 100, -1), day("20261128", 200), day("20261130", -50)], 5)!;
    expect(weekSentence(pulse)).toBe("최근 3거래일을 합치면 2.5억원어치를 더 샀어요. 그중 2일은 시장이 움직인 방향과 반대로 거래했어요.");
  });
});

describe("todayReport", () => {
  it("picks the top sectors in each direction", () => {
    const report = todayReport([
      stock({ company_id: "a", sector_name: "가", window_amount: 500 }),
      stock({ company_id: "b", sector_name: "나", window_amount: -300 }),
      stock({ company_id: "c", sector_name: "다", window_amount: -900 }),
    ]);
    expect(report.sectorsIn.map((row) => row.sector_name)).toEqual(["가"]);
    expect(report.sectorsOut.map((row) => row.sector_name)).toEqual(["다", "나"]);
  });
});
