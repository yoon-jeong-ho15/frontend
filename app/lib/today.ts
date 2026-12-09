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
  const { percentile, priorDays, today, averageAbs } = pulse;
  const rank =
    percentile === null ? "아직 쌓인 기록이 적어서 평소와 순위를 매겨 보기는 어려워요."
      : percentile >= 95 ? `최근 ${priorDays}거래일과 견주면 가장 많이 산 축에 드는 날이에요.`
        : percentile >= 80 ? `최근 ${priorDays}거래일 중 상위 20% 안에 들 만큼 많이 산 날이에요.`
          : percentile > 20 ? `최근 ${priorDays}거래일과 견주면 특별히 많이 사거나 판 날은 아니었어요.`
            : percentile > 5 ? `최근 ${priorDays}거래일 중 하위 20% 안에 들 만큼 많이 판 날이에요.`
              : `최근 ${priorDays}거래일과 견주면 가장 많이 판 축에 드는 날이에요.`;
  if (!averageAbs) return rank;
  const ratio = Math.abs(today.net_amount) / averageAbs;
  const size =
    ratio >= 1.5 ? `평소의 약 ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}배나 되는 큰 규모였어요`
      : ratio >= 0.8 ? "오늘도 그와 비슷한 규모였어요"
        : "오늘은 그보다 작은 규모였어요";
  return `${rank} 연기금은 보통 하루에 ${amount(averageAbs)} 안팎을 사거나 파는데, ${size}.`;
}

/** Summarizes the bar chart: how many recent days were net buys and the running total. */
export function historySentence(days: { net_amount: number }[]) {
  if (days.length < 2) return null;
  const buyDays = days.filter((day) => day.net_amount > 0).length;
  const sellDays = days.filter((day) => day.net_amount < 0).length;
  const total = days.reduce((sum, day) => sum + day.net_amount, 0);
  const lean = buyDays > sellDays * 1.3 ? "사는 날이 더 많았어요" : sellDays > buyDays * 1.3 ? "파는 날이 더 많았어요" : "사는 날과 파는 날이 엇비슷했어요";
  const sum = total === 0 ? "모두 합치면 사고판 금액이 거의 같아요" : `모두 합치면 ${amount(total)}어치를 더 ${total > 0 ? "샀어요" : "팔았어요"}`;
  return `조금 더 길게, 최근 ${days.length}거래일을 보면 ${buyDays}일은 사고 ${sellDays}일은 팔아서 ${lean}. ${sum}.`;
}

/** Korean particle after a name: hasFinal picks 은/이/을/과 over 는/가/를/와. */
export function hasFinalConsonant(word: string) {
  const last = word.trim().at(-1) ?? "";
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(last)) return "013678".includes(last);
  // Acronyms read letter by letter (LG = 엘지, SK = 에스케이); words by sound (NAVER = 네이버, S-Oil = 에스오일).
  const run = word.trim().match(/[A-Za-z]+$/)?.[0] ?? "";
  if (run.length <= 3 && run === run.toUpperCase()) return /[LMNR]/.test(last);
  return /(l|m|n|ng)$/i.test(run);
}
export type JosaPair = "은는" | "이가" | "을를" | "과와";
/** Just the particle, for text that follows a linked name. */
export function particle(word: string, pair: JosaPair) {
  return hasFinalConsonant(word) ? pair[0] : pair[1];
}
export function josa(word: string, pair: JosaPair) {
  return `${word}${particle(word, pair)}`;
}
/** "이에요/예요" and "이었고/였고" after a noun. */
export function copula(word: string, past = false) {
  const final = hasFinalConsonant(word);
  return past ? (final ? "이었" : "였") : final ? "이에요" : "예요";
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

export type Direction = "buy" | "sell";
const signOf = (direction: Direction) => (direction === "buy" ? 1 : -1);

/** How much of today's net flow came from the single largest stock in the same direction. */
export function concentration(stocks: OverviewStock[], net: number) {
  if (net === 0) return null;
  const direction = Math.sign(net);
  const top = stocks
    .filter((stock) => Math.sign(stock.today_amount) === direction)
    .sort((a, b) => Math.abs(b.today_amount) - Math.abs(a.today_amount))[0];
  if (!top) return null;
  return { stock: top, share: (top.today_amount / net) * 100 };
}

export interface SignalStock {
  stock: OverviewStock;
  direction: Direction;
  reasons: string[];
}

/**
 * Stocks where two or more independent lenses agree on one direction:
 * an unusually large day, a flip versus the previous window, and a streak of 3+ days.
 */
export function overlappingSignals(stocks: OverviewStock[], windowDays: number, limit = 3) {
  const result: Record<Direction, SignalStock[]> = { buy: [], sell: [] };
  for (const stock of stocks) {
    for (const direction of ["buy", "sell"] as const) {
      const sign = signOf(direction);
      const verb = direction === "buy" ? "사" : "팔";
      const reasons: string[] = [];
      if (
        Math.sign(stock.today_amount) === sign && stock.history_days >= 40 && stock.larger_than_pct >= 95 && stock.prior_avg_abs > 0
      ) {
        reasons.push(`오늘 평소의 ${timesLabel(Math.abs(stock.today_amount) / stock.prior_avg_abs)} 규모로 ${direction === "buy" ? "샀고" : "팔았고"}`);
      }
      if (
        stock.window_amount !== null && stock.previous_amount !== null &&
        Math.sign(stock.window_amount) === sign && Math.sign(stock.previous_amount) === -sign
      ) {
        reasons.push(`직전 ${windowDays}거래일과 달리 ${direction === "buy" ? "사는" : "파는"} 쪽으로 돌아섰고`);
      }
      if (stock.streak_days * sign >= 3) reasons.push(`${Math.abs(stock.streak_days)}거래일째 ${verb}고 있어요`);
      if (reasons.length >= 2) result[direction].push({ stock, direction, reasons });
    }
  }
  const order = (a: SignalStock, b: SignalStock) =>
    b.reasons.length - a.reasons.length || Math.abs(b.stock.window_amount ?? 0) - Math.abs(a.stock.window_amount ?? 0);
  return { buy: result.buy.sort(order).slice(0, limit), sell: result.sell.sort(order).slice(0, limit), buyCount: result.buy.length, sellCount: result.sell.length };
}

/** Funds moving against the stock's own price today: buying a falling stock, selling a rising one. */
export function againstPrice(stocks: OverviewStock[], limit = 3) {
  const byAmount = (a: OverviewStock, b: OverviewStock) => Math.abs(b.today_amount) - Math.abs(a.today_amount);
  return {
    boughtFalling: stocks.filter((s) => s.today_amount > 0 && (s.today_price_change ?? 0) < 0).sort(byAmount).slice(0, limit),
    soldRising: stocks.filter((s) => s.today_amount < 0 && (s.today_price_change ?? 0) > 0).sort(byAmount).slice(0, limit),
  };
}

/** Join reason clauses ("…샀고", "…돌아섰고", "…있어요") into one sentence ending in 요. */
export function reasonSentence(reasons: string[]) {
  const text = reasons.join(", ");
  return /요$/.test(text) ? `${text}.` : `${text.replace(/고$/, "어요")}.`;
}
