import { describe, expect, it } from "vitest";
import { marketPulse } from "./overview";
import { againstPrice, bigMoveSentence, flowPricePatterns, heavyPresence, isQuiet, momentumSentence, rotation, sectorShifts, breadthSentence, concentration, copula, headline, overlappingSignals, reasonSentence, historySentence, josa, marketSentence, strengthSentence, todayReport, weekSentence } from "./today";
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
      "최근 30거래일과 견주면 가장 많이 산 축에 드는 날이에요. 연기금은 보통 하루에 1.5억원 안팎을 한쪽으로 사거나 파는데, 오늘은 그 6.9배나 되는 큰 금액이었어요.",
    );
    const usual = marketPulse([...history, day("20261130", 150)], 5)!;
    expect(strengthSentence(usual)).toContain("특별히 많이 사거나 판 날은 아니었어요");
    expect(strengthSentence(usual)).toContain("오늘 금액도 그 정도였어요");
    expect(strengthSentence(marketPulse([day("20261130", 1)], 5)!)).toBe("아직 쌓인 기록이 적어서 평소와 순위를 매겨 보기는 어려워요.");
  });

  it("describes trading against or with the market", () => {
    expect(marketSentence(marketPulse([day("20261130", 100, -1.234)], 5)!))
      .toBe("코스피가 1.23% 내렸는데 연기금은 오히려 샀어요. 시장이 내릴 때 사들이는, 흐름과 반대로 움직인 날이에요.");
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

describe("situations beyond a plain buying day", () => {
  it("treats a tiny net as no direction and says so", () => {
    const pulse = marketPulse([...history.map((d) => ({ ...d, net_amount: d.net_amount + 1000 })), day("20261130", 50, -3)], 5)!;
    expect(isQuiet(pulse)).toBe(true);
    expect(strengthSentence(pulse)).toContain("사실상 방향이 없는 날");
    expect(marketSentence(pulse)).toBe("코스피가 3% 크게 내렸지만, 연기금은 전체로 보면 거의 사지도 팔지도 않았어요.");
  });

  it("reads a strong selling day against a rally", () => {
    const pulse = marketPulse([...history, day("20261130", -5000, 2.5, 30, 70)], 5)!;
    expect(strengthSentence(pulse)).toContain("가장 많이 판 축");
    expect(marketSentence(pulse)).toContain("크게 올랐는데 연기금은 오히려 팔았어요");
    expect(breadthSentence(pulse)).toContain("여러 종목에서 고르게 판");
  });

  it("notices a change of direction or pace between windows", () => {
    const days = (values: number[]) => values.map((v, i) => day(String(i), v));
    expect(momentumSentence(days([-100, -100, -100, -100, -100, 50, 50, 50, 50, 50]), 5)).toBe(
      "흐름이 바뀌었어요. 직전 5거래일은 5억원 순매도였는데, 최근 5거래일은 2.5억원 순매수로 사는 쪽으로 돌아섰어요.",
    );
    expect(momentumSentence(days([10, 10, 10, 10, 10, 50, 50, 50, 50, 50]), 5)).toContain("사는 힘은 더 세졌어요");
    expect(momentumSentence(days([100, 100, 100, 100, 100, 10, 10, 10, 10, 10]), 5)).toContain("힘은 약해졌어요");
    expect(momentumSentence(days([1, 2, 3]), 5)).toBeNull();
    expect(momentumSentence(days([100, 100, 100, 100, 100, -10, -10, -10, -10, -10]), 5)).toContain("사던 흐름이 꺾였어요");
  });

  it("summarizes behaviour on the market's big days", () => {
    const sentence = bigMoveSentence([day("1", 100, -3), day("2", 50, -2.5), day("3", -20, 2.2), day("4", 10, 0.1)]);
    expect(sentence).toBe(
      "최근 4거래일 동안 코스피가 2% 넘게 떨어진 2일 중 2일은 순매수했고, 2% 넘게 오른 1일 중 1일은 순매도했어요. 시장이 크게 흔들릴 때 반대로 움직여 충격을 받아 주는, 전형적인 연기금의 모습이에요.",
    );
    expect(bigMoveSentence([day("1", 1, 0.1)])).toBeNull();
  });

  it("classifies window flow against the window price move, weighted by share of trading", () => {
    const patterns = flowPricePatterns([
      stock({ company_id: "acc", window_amount: 100, window_price_change: -5, window_turnover_pct: 3 }),
      stock({ company_id: "chase", window_amount: 100, window_price_change: 8, window_turnover_pct: 12 }),
      stock({ company_id: "tp", window_amount: -100, window_price_change: 6, window_turnover_pct: -4 }),
      stock({ company_id: "cut", window_amount: -100, window_price_change: -4, window_turnover_pct: -2 }),
      stock({ company_id: "tiny", window_amount: 100, window_price_change: -9, window_turnover_pct: 0.2 }),
    ]);
    expect(patterns.accumulate.map((s) => s.company_id)).toEqual(["acc"]);
    expect(patterns.chase.map((s) => s.company_id)).toEqual(["chase"]);
    expect(patterns.takeProfit.map((s) => s.company_id)).toEqual(["tp"]);
    expect(patterns.cut.map((s) => s.company_id)).toEqual(["cut"]);
    expect(heavyPresence([stock({ company_id: "a", window_turnover_pct: -15 }), stock({ company_id: "b", window_turnover_pct: 4 })]).map((s) => s.company_id)).toEqual(["a"]);
  });

  it("finds the day's swap and the sectors that turned", () => {
    const swap = rotation([stock({ company_id: "b", today_amount: 500 }), stock({ company_id: "s", today_amount: -480 })]);
    expect(swap.topBuy?.company_id).toBe("b");
    expect(swap.topSell?.company_id).toBe("s");
    const shifts = sectorShifts([
      { sector_name: "가", current: 100, previous: -50, change: 150, company_count: 1, buy_count: 1, sell_count: 0 },
      { sector_name: "나", current: -10, previous: 90, change: -100, company_count: 1, buy_count: 0, sell_count: 1 },
    ]);
    expect(shifts.towardBuy?.sector_name).toBe("가");
    expect(shifts.towardSell?.sector_name).toBe("나");
  });
});
