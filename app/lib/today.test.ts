import { describe, expect, it } from "vitest";
import { marketPulse } from "./overview";
import { againstPrice, bigMoveSentence, flowPricePatterns, heavyPresence, isQuiet, momentumSentence, plainAmount, rotation, sectorShifts, breadthSentence, concentration, copula, headline, overlappingSignals, reasonSentence, historySentence, josa, marketSentence, strengthSentence, todayReport, weekSentence } from "./today";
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

  it("writes small amounts in 만원", () => {
    expect(plainAmount(50)).toBe("5,000만원");
    expect(plainAmount(-0.5)).toBe("50만원");
    expect(plainAmount(150)).toBe("1.5억원");
    expect(plainAmount(-123_400)).toBe("1,234억원");
    expect(plainAmount(0)).toBe("0원");
  });

  it("ranks the day among days that went the same way", () => {
    const strongDays = [...history, day("20261130", 1000)];
    expect(strengthSentence(marketPulse(strongDays, 5)!, strongDays)).toBe(
      "최근 30거래일 중 연기금이 전체로 산 29일과 견주면, 오늘은 가장 많이 산 날이에요. 산 날에는 보통 하루 1.5억원 안팎을 사는데, 오늘은 그 6.7배나 되는 큰 금액이었어요.",
    );
    const usualDays = [...history, day("20261130", 150)];
    expect(strengthSentence(marketPulse(usualDays, 5)!, usualDays)).toContain("오늘은 중간쯤이에요");
    expect(strengthSentence(marketPulse(usualDays, 5)!, usualDays)).toContain("오늘 금액도 그 정도였어요");
    const short = [day("20261130", 1)];
    expect(strengthSentence(marketPulse(short, 5)!, short)).toBe("아직 쌓인 기록이 적어서 평소와 견주어 보기는 어려워요.");
  });

  it("does not call a small sell in a buying stretch a big sell", () => {
    const buying = Array.from({ length: 30 }, (_, i) => day(`202610${String(i).padStart(2, "0")}`, (i + 1) * 10));
    const firstSell = [...buying, day("20261130", -50)];
    expect(strengthSentence(marketPulse(firstSell, 5)!, firstSell)).toBe(
      "최근 30거래일 동안 연기금이 전체로 판 날은 한 번도 없었어요. 오늘은 그 흐름을 깨고 5,000만원어치를 팔았으니, 그만큼 눈여겨볼 날이에요.",
    );
    const rare = [...Array.from({ length: 25 }, (_, i) => day(String(i), 100)), ...Array.from({ length: 5 }, (_, i) => day(`s${i}`, -200)), day("20261130", -300)];
    expect(strengthSentence(marketPulse(rare, 5)!, rare, "이날")).toBe(
      "최근 30거래일 동안 연기금이 전체로 판 날은 5일뿐이었어요. 그 5일과 견주면, 이날은 가장 많이 판 날이에요. 판 날에는 보통 하루 2억원 안팎을 파는데, 이날은 그 1.5배나 되는 큰 금액이었어요.",
    );
  });

  it("describes trading against or with the market", () => {
    expect(marketSentence(marketPulse([day("20261130", 100, -1.234)], 5)!))
      .toBe("코스피가 1.23% 내렸는데 연기금은 오히려 샀어요. 시장이 내릴 때 사들이는, 흐름과 반대로 움직인 날이에요.");
    expect(marketSentence(marketPulse([day("20261130", -100, -1)], 5)!)).toBe("코스피가 1% 내렸고, 연기금도 같은 방향으로 팔았어요.");
    expect(marketSentence(marketPulse([day("20261130", 100, null)], 5)!)).toContain("자료가 없어서");
    expect(marketSentence(marketPulse([day("20261130", 100, 0)], 5)!)).toBe("오늘 코스피는 거의 제자리였는데, 연기금은 사는 쪽이었어요.");
    expect(marketSentence(marketPulse([day("20261130", 100, null)], 5)!, "이날")).toBe("이날은 코스피 지수 자료가 없어서 시장과 비교하지 못했어요.");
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

  it("says 'every day' only when every day followed the market", () => {
    expect(weekSentence(marketPulse([day("1", 100, 1), day("2", 50, 0.5), day("3", 20, 2)], 5)!)).toContain("매일 시장이 움직인 방향을 그대로 따라갔어요");
    expect(weekSentence(marketPulse([day("1", 100, 1), day("2", 50, 0), day("3", 20, 2)], 5)!)).toContain("시장과 반대로 거래한 날은 없었어요");
    const dips = Array.from({ length: 5 }, (_, i) => day(String(i), 100, -1));
    expect(weekSentence(marketPulse(dips, 5)!)).toContain("5일 모두 시장과 반대로 거래해서, 요즘은 시장이 내릴 때마다 사들이는 모습이 뚜렷해요");
    expect(weekSentence(marketPulse([day("1", 100, 1), day("2", -50, 0.5), day("3", 20, 2)], 5)!)).toContain("그중 하루는 시장이 움직인 방향과 반대로");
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
      "조금 더 길게, 최근 3거래일을 보면 2일은 사고 하루는 팔아서 사는 날이 더 많았어요. 모두 합치면 3.5억원어치를 더 샀어요.",
    );
    expect(historySentence([day("1", 1)])).toBeNull();
    expect(historySentence([day("1", -1), day("2", -3)])).toBe("조금 더 길게, 최근 2거래일을 보면 팔기만 했어요. 모두 합치면 400만원어치를 더 팔았어요.");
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
    const { buy, sell, ids } = overlappingSignals([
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
    expect([...ids].sort()).toEqual(["all", "flip+streak", "sell"]);
  });

  it("names the day and skips tiny multiples in the reasons", () => {
    const { buy } = overlappingSignals([
      stock({ company_id: "x", today_amount: 55, larger_than_pct: 99, streak_days: 3 }),
    ], 5, 3, "이날");
    expect(buy[0].reasons[0]).toBe("이날 최근 60거래일 중 손꼽히게 큰 규모로 샀고");
    const report = todayReport([stock({ company_id: "x", today_amount: 55, larger_than_pct: 99 }), stock({ company_id: "y", today_amount: 500, larger_than_pct: 99 })]);
    expect(report.unusual.map((row) => row.company_id)).toEqual(["y"]);
  });

  it("finds flows against the stock's own price", () => {
    const rows = againstPrice([
      stock({ company_id: "dip", today_amount: 1400, today_price_change: -2 }),
      stock({ company_id: "small", today_amount: 500, today_price_change: -2 }),
      stock({ company_id: "trim", today_amount: -1900, today_price_change: 3 }),
      stock({ company_id: "with", today_amount: 1900, today_price_change: 3 }),
    ]);
    expect(rows.boughtFalling.map((s) => s.company_id)).toEqual(["dip"]);
    expect(rows.soldRising.map((s) => s.company_id)).toEqual(["trim"]);
  });
});

describe("situations beyond a plain buying day", () => {
  it("treats a tiny net as no direction and says so", () => {
    const days = [...history.map((d) => ({ ...d, net_amount: d.net_amount + 1000 })), day("20261130", 50, -3)];
    const pulse = marketPulse(days, 5)!;
    expect(isQuiet(pulse)).toBe(true);
    expect(strengthSentence(pulse, days)).toContain("사실상 방향이 없는 날");
    expect(marketSentence(pulse)).toBe("코스피가 3% 크게 내렸지만, 연기금은 전체로 보면 거의 사지도 팔지도 않았어요.");
  });

  it("reads a strong selling day against a rally", () => {
    const days = [...history, day("20261130", -5000, 2.5, 30, 70)];
    const pulse = marketPulse(days, 5)!;
    expect(strengthSentence(pulse, days)).toContain("판 날은 한 번도 없었어요");
    expect(marketSentence(pulse)).toContain("크게 올랐는데 연기금은 오히려 팔았어요");
    expect(breadthSentence(pulse)).toContain("여러 종목에서 고르게 판");
  });

  it("notices a change of direction or pace between windows", () => {
    const days = (values: number[]) => values.map((v, i) => day(String(i), v));
    expect(momentumSentence(days([-100, -100, -100, -100, -100, 50, 50, 50, 50, 50]), 5)).toEqual({
      text: "흐름이 바뀌었어요. 직전 5거래일은 5억원 순매도였는데, 최근 5거래일은 2.5억원 순매수로 사는 쪽으로 돌아섰어요.",
      short: "최근 5거래일은 직전 5거래일과 달리 사는 쪽으로 돌아섰어요.",
    });
    expect(momentumSentence(days([10, 10, 10, 10, 10, 50, 50, 50, 50, 50]), 5)!.text).toContain("사는 힘은 더 세졌어요");
    expect(momentumSentence(days([100, 100, 100, 100, 100, 40, 40, 40, 40, 40]), 5)!.short).toBe("최근 5거래일은 사는 힘이 직전 5거래일의 절반에도 못 미쳐요.");
    expect(momentumSentence(days([100, 100, 100, 100, 100, 90, 90, 90, 90, 90]), 5)!.short).toBeNull();
    expect(momentumSentence(days([1, 2, 3]), 5)).toBeNull();
    expect(momentumSentence(days([400, 400, 400, 400, 400, -100, -100, -100, -100, -100]), 5)!.text).toContain("사던 흐름이 꺾였어요");
  });

  it("treats a window smaller than half a usual day as flat", () => {
    const days = (values: number[]) => values.map((v, i) => day(String(i), v));
    expect(momentumSentence(days([100, 100, 100, 100, 100, -4, -4, -4, -4, -4]), 5)).toEqual({
      text: "사던 흐름이 잦아들었어요. 직전 5거래일은 5억원 순매수였는데, 최근 5거래일은 2,000만원 순매도로 뚜렷한 방향이 없어요.",
      short: "사던 흐름은 최근 5거래일 들어 잦아들었어요.",
    });
    expect(momentumSentence(days([-4, -4, -4, -4, -4, 100, 100, 100, 100, 100]), 5)!.short).toBe("최근 5거래일 들어 사는 쪽으로 확실히 기울었어요.");
    expect(momentumSentence(days([10, -10, 10, -10, 2, -10, 10, -10, 10, 1]), 5)!.text).toContain("뚜렷한 흐름은 없어요");
  });

  it("summarizes behaviour on the market's big days", () => {
    const sentence = bigMoveSentence([day("1", 100, -3), day("2", 50, -2.5), day("3", -20, 2.2), day("4", 10, 0.1)]);
    expect(sentence).toBe(
      "최근 4거래일 동안 코스피가 2% 이상 떨어진 2일 모두 순매수했고, 2% 이상 오른 하루는 순매도했어요. 시장이 크게 흔들릴 때 대체로 반대로 움직여, 충격을 어느 정도 받아 주는 쪽이었어요.",
    );
    expect(bigMoveSentence([day("1", -10, -3), day("2", 50, -2.5), day("3", -20, -2.2)])).toBe(
      "최근 3거래일 동안 코스피가 2% 이상 떨어진 3일 중 하루는 순매수했어요. 큰 장에서는 오히려 시장 방향을 따라간 편이에요.",
    );
    expect(bigMoveSentence([day("1", 10, 3), day("2", 50, 2.5), day("3", 20, 2.2)])).toContain("코스피가 2% 이상 오른 3일 중 순매도한 날은 없었어요.");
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
