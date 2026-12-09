import { describe, expect, it } from "vitest";
import { marketPulse } from "./overview";
import { againstPrice, breadthSentence, concentration, copula, headline, overlappingSignals, reasonSentence, historySentence, josa, marketSentence, strengthSentence, todayReport, weekSentence } from "./today";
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

  it("ranks the day and compares its size with the usual day", () => {
    const strong = marketPulse([...history, day("20261130", 1000)], 5)!;
    expect(strengthSentence(strong)).toBe(
      "최근 30거래일과 견주면 가장 많이 산 축에 드는 날이에요. 연기금은 보통 하루에 1.5억원 안팎을 사거나 파는데, 평소의 약 6.9배나 되는 큰 규모였어요.",
    );
    const usual = marketPulse([...history, day("20261130", 150)], 5)!;
    expect(strengthSentence(usual)).toContain("특별히 많이 사거나 판 날은 아니었어요");
    expect(strengthSentence(usual)).toContain("그와 비슷한 규모");
    expect(strengthSentence(marketPulse([day("20261130", 1)], 5)!)).toBe("아직 쌓인 기록이 적어서 평소와 순위를 매겨 보기는 어려워요.");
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

describe("history and particles", () => {
  it("summarizes the recent bars", () => {
    expect(historySentence([day("1", 100), day("2", 300), day("3", -50)])).toBe(
      "조금 더 길게, 최근 3거래일을 보면 2일은 사고 1일은 팔아서 사는 날이 더 많았어요. 모두 합치면 3.5억원어치를 더 샀어요.",
    );
    expect(historySentence([day("1", 1)])).toBeNull();
  });
  it("picks particles for Hangul, Latin and digit endings", () => {
    expect(josa("삼성전자", "은는")).toBe("삼성전자는");
    expect(josa("한화생명", "은는")).toBe("한화생명은");
    expect(josa("LG", "이가")).toBe("LG가");
    expect(josa("S-Oil", "이가")).toBe("S-Oil이");
    expect(josa("NAVER", "을를")).toBe("NAVER를");
    expect(josa("CJ", "과와")).toBe("CJ와");
    expect(copula("금융", true)).toBe("이었");
    expect(copula("한화")).toBe("예요");
  });
});

describe("investment lenses", () => {
  it("measures how concentrated today's flow was", () => {
    const rows = [stock({ company_id: "a", today_amount: 600 }), stock({ company_id: "b", today_amount: 200 }), stock({ company_id: "c", today_amount: -300 })];
    expect(concentration(rows, 500)).toMatchObject({ stock: { company_id: "a" }, share: 120 });
    expect(concentration(rows, -300)!.share).toBe(100);
    expect(concentration(rows, 0)).toBeNull();
  });

  it("keeps only stocks where two or more lenses agree", () => {
    const { buy, sell } = overlappingSignals([
      stock({ company_id: "flip+streak", window_amount: 300, previous_amount: -100, streak_days: 4, larger_than_pct: 10 }),
      stock({ company_id: "all", today_amount: 500, larger_than_pct: 99, window_amount: 300, previous_amount: -100, streak_days: 3 }),
      stock({ company_id: "one", streak_days: 5, previous_amount: 100 }),
      stock({ company_id: "sell", today_amount: -500, larger_than_pct: 99, streak_days: -3, window_amount: -10, previous_amount: -5 }),
    ], 5);
    expect(buy.map((s) => s.stock.company_id)).toEqual(["all", "flip+streak"]);
    expect(buy[0].reasons).toHaveLength(3);
    expect(reasonSentence(buy[0].reasons)).toBe("오늘 평소의 10배 규모로 샀고, 직전 5거래일과 달리 사는 쪽으로 돌아섰고, 3거래일째 사고 있어요.");
    expect(sell.map((s) => s.stock.company_id)).toEqual(["sell"]);
    expect(reasonSentence(["직전 5거래일과 달리 파는 쪽으로 돌아섰고"])).toBe("직전 5거래일과 달리 파는 쪽으로 돌아섰어요.");
  });

  it("finds flows against the stock's own price", () => {
    const rows = againstPrice([
      stock({ company_id: "dip", today_amount: 400, today_price_change: -2 }),
      stock({ company_id: "trim", today_amount: -900, today_price_change: 3 }),
      stock({ company_id: "with", today_amount: 900, today_price_change: 3 }),
    ]);
    expect(rows.boughtFalling.map((s) => s.company_id)).toEqual(["dip"]);
    expect(rows.soldRising.map((s) => s.company_id)).toEqual(["trim"]);
  });
});
