import { formatCompactAmount } from "./format";
import { formatPercent, sectorRotation, streakLeaders, transitions, unusualStocks, type MarketPulse, type SectorRow } from "./overview";
import type { OverviewStock } from "~/types/overview";

// Plain-language sentences for the "오늘" report. Amounts are in millions of KRW, like the rest of the app.

const amount = (value: number) => formatCompactAmount(Math.abs(value), false);

export function headline(net: number) {
  if (net === 0) return { verb: "샀다 팔았다 하며 거의 같은 금액을 거래했어요", amount: null };
  return { verb: net > 0 ? "어치 더 샀어요" : "어치 더 팔았어요", amount: amount(net) };
}

export function strengthSentence(pulse: MarketPulse) {
  const { percentile, priorDays, today } = pulse;
  if (percentile === null) return "아직 비교할 기록이 충분하지 않아서, 평소와 비교하기는 어려워요.";
  const range = `최근 ${priorDays}거래일`;
  const usual = `보통 하루에 ${amount(pulse.averageAbs)} 안팎으로 사거나 팔아요.`;
  if (percentile >= 95) return `${range} 가운데 손에 꼽을 만큼 많이 산 날이에요. ${usual}`;
  if (percentile >= 80) return `평소보다 꽤 많이 산 날이에요. ${usual}`;
  if (percentile > 20) {
    return `평소와 비슷한 수준이에요. 특별히 크게 ${today.net_amount >= 0 ? "산" : "판"} 날은 아니었어요. ${usual}`;
  }
  if (percentile > 5) return `평소보다 꽤 많이 판 날이에요. ${usual}`;
  return `${range} 가운데 손에 꼽을 만큼 많이 판 날이에요. ${usual}`;
}

export function marketSentence(pulse: MarketPulse) {
  const { today, stance } = pulse;
  if (today.kospi_change === null || stance === null) return "오늘은 코스피 지수 자료가 없어서 시장과 비교하지 못했어요.";
  const move = `코스피가 ${formatPercent(Math.abs(today.kospi_change), 2, false)} ${today.kospi_change >= 0 ? "올랐" : "내렸"}`;
  const bought = today.net_amount > 0;
  if (today.kospi_change === 0) return "오늘 코스피는 거의 움직이지 않았어요.";
  if (stance === "flat") return `${move}어요. 연기금은 사고판 금액이 거의 같았어요.`;
  if (stance === "against") {
    return bought
      ? `${move}는데, 연기금은 오히려 샀어요. 값이 내려간 날 사들이는, 시장과 반대 방향의 움직임이에요.`
      : `${move}는데, 연기금은 오히려 팔았어요. 값이 오른 날 일부를 정리하는, 시장과 반대 방향의 움직임이에요.`;
  }
  return `${move}고, 연기금도 같은 방향으로 ${bought ? "샀어요" : "팔았어요"}.`;
}

export function breadthSentence(pulse: MarketPulse) {
  const { buy_count, sell_count } = pulse.today;
  const traded = buy_count + sell_count;
  if (!traded) return "오늘은 사거나 판 종목이 없었어요.";
  const counts = `거래한 ${traded}개 종목 중 ${buy_count}개는 더 많이 샀고, ${sell_count}개는 더 많이 팔았어요.`;
  const share = buy_count / traded;
  const net = pulse.today.net_amount;
  if (net > 0 && share < 0.45) return `${counts} 판 종목이 더 많은데도 전체로는 샀으니, 몇몇 종목에 큰돈이 몰렸다는 뜻이에요.`;
  if (net < 0 && share > 0.55) return `${counts} 산 종목이 더 많은데도 전체로는 팔았으니, 몇몇 종목을 크게 팔았다는 뜻이에요.`;
  if (share >= 0.6) return `${counts} 여러 종목을 폭넓게 사들인 날이에요.`;
  if (share <= 0.4) return `${counts} 여러 종목에서 고르게 판 날이에요.`;
  return `${counts} 사고판 종목 수는 비슷했어요.`;
}

export function weekSentence(pulse: MarketPulse) {
  const days = pulse.windowDays.length;
  const net = pulse.windowNet;
  const total = net === 0 ? "사고판 금액이 거의 같아요" : `합치면 ${amount(net)}어치를 더 ${net > 0 ? "샀어요" : "팔았어요"}`;
  const against = pulse.windowAgainstDays
    ? ` 그중 ${pulse.windowAgainstDays}일은 시장이 움직인 방향과 반대로 거래했어요.`
    : "";
  return `최근 ${days}거래일을 ${total}.${against}`;
}

export function timesLabel(multiple: number) {
  return `${multiple >= 10 ? Math.round(multiple) : multiple.toFixed(1)}배`;
}

export interface TodayReport {
  unusual: ReturnType<typeof unusualStocks>;
  turnedToBuy: OverviewStock[];
  turnedToSell: OverviewStock[];
  turnedToBuyCount: number;
  turnedToSellCount: number;
  streakBuy: OverviewStock[];
  streakSell: OverviewStock[];
  sectorsIn: SectorRow[];
  sectorsOut: SectorRow[];
}

export function todayReport(stocks: OverviewStock[], limit = 3): TodayReport {
  const shift = transitions(stocks, limit);
  const streaks = streakLeaders(stocks, 3, limit);
  const sectors = sectorRotation(stocks);
  return {
    unusual: unusualStocks(stocks, limit),
    turnedToBuy: shift.toBuy,
    turnedToSell: shift.toSell,
    turnedToBuyCount: shift.toBuyCount,
    turnedToSellCount: shift.toSellCount,
    streakBuy: streaks.buy,
    streakSell: streaks.sell,
    sectorsIn: sectors.filter((row) => row.current > 0).slice(0, limit),
    sectorsOut: sectors.filter((row) => row.current < 0).reverse().slice(0, limit),
  };
}
