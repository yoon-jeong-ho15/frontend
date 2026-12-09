import { formatCompactAmount } from "./format";
import { formatPercent, sectorRotation, streakLeaders, transitions, unusualStocks, type MarketPulse, type SectorRow } from "./overview";
import type { OverviewStock } from "~/types/overview";

// Plain-language sentences for the "오늘" report. Amounts are in millions of KRW, like the rest of the app.

const amount = (value: number) => formatCompactAmount(Math.abs(value), false);

export function headline(net: number) {
  if (net === 0) return { verb: "샀다 팔았다 하며 거의 같은 금액을 거래했어요", amount: null };
  return { verb: net > 0 ? "어치 더 샀어요" : "어치 더 팔았어요", amount: amount(net) };
}

/** A day whose net flow is tiny next to a usual day: direction is noise, not a stance. */
export function isQuiet(pulse: MarketPulse) {
  return pulse.averageAbs > 0 && Math.abs(pulse.today.net_amount) < pulse.averageAbs * 0.15;
}

export function strengthSentence(pulse: MarketPulse) {
  const { percentile, priorDays, today, averageAbs } = pulse;
  const usual = averageAbs ? `연기금은 보통 하루에 ${amount(averageAbs)} 안팎을 한쪽으로 사거나 팔아요.` : "";
  if (isQuiet(pulse)) {
    return `${usual} 오늘은 사고판 금액 차이가 ${amount(today.net_amount)}에 그쳐서, 전체로는 사실상 방향이 없는 날이었어요.`.trim();
  }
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
    ratio >= 1.5 ? `오늘은 그 ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}배나 되는 큰 금액이었어요`
      : ratio >= 0.8 ? "오늘 금액도 그 정도였어요"
        : "오늘 금액은 그보다 작았어요";
  return `${rank} 연기금은 보통 하루에 ${amount(averageAbs)} 안팎을 한쪽으로 사거나 파는데, ${size}.`;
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
  if (Math.abs(today.kospi_change) < 0.05) return "오늘 코스피는 거의 움직이지 않았어요.";
  const big = Math.abs(today.kospi_change) >= 2 ? "크게 " : "";
  const move = `코스피가 ${formatPercent(Math.abs(today.kospi_change), 2, false)} ${big}${today.kospi_change > 0 ? "올랐" : "내렸"}`;
  const bought = today.net_amount > 0;
  if (stance === "flat" || isQuiet(pulse)) return `${move}지만, 연기금은 전체로 보면 거의 사지도 팔지도 않았어요.`;
  if (stance === "against") {
    return bought
      ? `${move}는데 연기금은 오히려 샀어요. 시장이 내릴 때 사들이는, 흐름과 반대로 움직인 날이에요.`
      : `${move}는데 연기금은 오히려 팔았어요. 시장이 오를 때 덜어내는, 흐름과 반대로 움직인 날이에요.`;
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
  const against = pulse.windowAgainstDays;
  const tendency =
    days < 3 ? ""
      : against >= Math.ceil(days * 0.8) ? ` 그중 ${against}일을 시장과 반대로 거래해서, 요즘은 시장이 내리면 사고 오르면 파는 모습이 뚜렷해요.`
        : against === 0 ? " 매일 시장이 움직인 방향을 그대로 따라갔어요."
          : ` 그중 ${against}일은 시장이 움직인 방향과 반대로 거래했어요.`;
  return `최근 ${days}거래일을 ${total}.${tendency}`;
}

/** Compares the latest window with the one before it, so a change of pace or direction stands out. */
export function momentumSentence(daily: { net_amount: number }[], windowDays: number) {
  if (daily.length < windowDays * 2) return null;
  const current = daily.slice(-windowDays).reduce((sum, day) => sum + day.net_amount, 0);
  const previous = daily.slice(-windowDays * 2, -windowDays).reduce((sum, day) => sum + day.net_amount, 0);
  const label = (value: number) => `${amount(value)} ${value > 0 ? "순매수" : "순매도"}`;
  if (previous === 0 || current === 0) return null;
  if (Math.sign(previous) !== Math.sign(current)) {
    if (Math.abs(current) < Math.abs(previous) * 0.3) {
      return `${previous > 0 ? "사던" : "팔던"} 흐름이 꺾였어요. 직전 ${windowDays}거래일은 ${label(previous)}였는데, 최근 ${windowDays}거래일은 ${label(current)}로 방향은 바뀌었지만 아직 규모는 작아요.`;
    }
    return `흐름이 바뀌었어요. 직전 ${windowDays}거래일은 ${label(previous)}였는데, 최근 ${windowDays}거래일은 ${label(current)}로 ${current > 0 ? "사는" : "파는"} 쪽으로 돌아섰어요.`;
  }
  const ratio = Math.abs(current) / Math.abs(previous);
  const verb = current > 0 ? "사는" : "파는";
  const before = `직전 ${windowDays}거래일(${label(previous)})`;
  if (ratio >= 1.5) return `${verb} 힘은 더 세졌어요. ${before}보다 ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}배 많아요.`;
  if (ratio >= 1.2) return `${verb} 힘이 ${before}보다 조금 더 세졌어요.`;
  if (ratio > 0.7) return `${before}과 비슷한 속도로 ${verb} 흐름이 이어지고 있어요.`;
  if (ratio > 0.5) return `방향은 같지만 ${verb} 힘은 ${before}보다 조금 약해졌어요.`;
  return `방향은 같지만 ${verb} 힘은 약해졌어요. ${before}의 절반에도 못 미쳐요.`;
}

/** How the funds behaved on the market's big days: buying sharp drops, selling sharp rallies. */
export function bigMoveSentence(daily: { net_amount: number; kospi_change: number | null }[], threshold = 2) {
  const drops = daily.filter((day) => day.kospi_change !== null && day.kospi_change <= -threshold);
  const rallies = daily.filter((day) => day.kospi_change !== null && day.kospi_change >= threshold);
  if (drops.length + rallies.length < 3) return null;
  const boughtDrops = drops.filter((day) => day.net_amount > 0).length;
  const soldRallies = rallies.filter((day) => day.net_amount < 0).length;
  const parts = [
    drops.length
      ? `코스피가 ${threshold}% 넘게 떨어진 ${drops.length}일 중 ${boughtDrops ? `${boughtDrops}일은 순매수했고` : "순매수한 날은 없었고"}`
      : "",
    rallies.length
      ? `${threshold}% 넘게 오른 ${rallies.length}일 중 ${soldRallies ? `${soldRallies}일은 순매도했어요` : "순매도한 날은 없었어요"}`
      : "",
  ].filter(Boolean);
  const text = `최근 ${daily.length}거래일 동안 ${parts.join(", ").replace(/했고$/, "했어요").replace(/없었고$/, "없었어요")}.`;
  const share = (boughtDrops + soldRallies) / (drops.length + rallies.length);
  const reading =
    share >= 0.65 ? " 시장이 크게 흔들릴 때 반대로 움직여 충격을 받아 주는, 전형적인 연기금의 모습이에요."
      : share <= 0.35 ? " 큰 장에서는 오히려 시장 방향을 따라간 편이에요."
        : " 큰 장에서 한쪽으로 치우치지 않고 섞어서 대응했어요.";
  return text + reading;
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
  sectorShift: ReturnType<typeof sectorShifts>;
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
    sectorShift: sectorShifts(sectors),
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

/** The biggest buy and sell of the day, for days when the total nets out but stocks were swapped. */
export function rotation(stocks: OverviewStock[]) {
  const byAmount = [...stocks].sort((a, b) => b.today_amount - a.today_amount);
  const topBuy = byAmount[0]?.today_amount > 0 ? byAmount[0] : null;
  const last = byAmount[byAmount.length - 1];
  const topSell = last?.today_amount < 0 ? last : null;
  const gross = stocks.reduce((sum, stock) => sum + Math.abs(stock.today_amount), 0);
  return { topBuy, topSell, gross };
}

export type FlowPricePattern = "accumulate" | "chase" | "takeProfit" | "cut";

/**
 * Window flow read against the window's price move. Ranked by the share of trading value, so a
 * flow that dominated a smaller stock is not drowned out by large caps.
 */
export function flowPricePatterns(stocks: OverviewStock[], limit = 2) {
  const weight = (stock: OverviewStock) => Math.abs(stock.window_turnover_pct ?? 0);
  const pick = (test: (stock: OverviewStock & { window_amount: number; window_price_change: number }) => boolean) =>
    stocks
      .filter((stock): stock is OverviewStock & { window_amount: number; window_price_change: number } =>
        stock.window_amount !== null && stock.window_price_change !== null && weight(stock) >= 1)
      .filter(test)
      .sort((a, b) => weight(b) - weight(a))
      .slice(0, limit);
  return {
    accumulate: pick((s) => s.window_amount > 0 && s.window_price_change <= -3),
    chase: pick((s) => s.window_amount > 0 && s.window_price_change >= 5),
    takeProfit: pick((s) => s.window_amount < 0 && s.window_price_change >= 5),
    cut: pick((s) => s.window_amount < 0 && s.window_price_change <= -3),
  } satisfies Record<FlowPricePattern, OverviewStock[]>;
}

/** Stocks where the funds' net flow was a large share of everything traded in the window. */
export function heavyPresence(stocks: OverviewStock[], minPct = 10, limit = 3) {
  return stocks
    .filter((stock) => stock.window_turnover_pct !== null && Math.abs(stock.window_turnover_pct) >= minPct)
    .sort((a, b) => Math.abs(b.window_turnover_pct!) - Math.abs(a.window_turnover_pct!))
    .slice(0, limit);
}

/** The sector whose window total moved most versus the previous window, in each direction. */
export function sectorShifts(rows: SectorRow[]) {
  const sorted = [...rows].sort((a, b) => b.change - a.change);
  return {
    towardBuy: sorted[0]?.change > 0 ? sorted[0] : null,
    towardSell: sorted[sorted.length - 1]?.change < 0 ? sorted[sorted.length - 1] : null,
  };
}
