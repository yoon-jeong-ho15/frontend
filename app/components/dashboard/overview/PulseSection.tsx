import { FlowChart } from "../FlowChart";
import { formatCompactAmount, shortDate } from "~/lib/format";
import { formatPercent } from "~/lib/format";
import { percentileLabel, type MarketPulse } from "~/lib/overview";
import type { OverviewDay } from "~/types/overview";

function stanceSentence(pulse: MarketPulse) {
  const { today, stance } = pulse;
  const verb = today.net_amount >= 0 ? "샀어요" : "팔았어요";
  if (today.kospi_change === null || stance === null) return `시장 지수 데이터 없이 ${verb}.`;
  const market = `KOSPI가 ${formatPercent(today.kospi_change, 2)} ${today.kospi_change >= 0 ? "오른" : "내린"} 날`;
  if (stance === "against") return `${market}, 시장과 반대로 ${verb}.`;
  if (stance === "with") return `${market}, 시장 방향을 따라 ${verb}.`;
  return `${market}이었어요.`;
}

export function PulseSection({ pulse, daily, windowDays }: { pulse: MarketPulse; daily: OverviewDay[]; windowDays: number }) {
  const { today, percentile, breadth } = pulse;
  const buying = today.net_amount >= 0;
  return (
    <section className="ov-pulse" aria-labelledby="ov-pulse-title">
      <div className="ov-pulse-summary">
        <span className="ov-kicker">{shortDate(today.date)} · 오늘의 연기금</span>
        <h2 id="ov-pulse-title">
          <span className={buying ? "positive" : "negative"}>{formatCompactAmount(today.net_amount)}</span>
          <span className="ov-pulse-verb"> 순{buying ? "매수" : "매도"}</span>
        </h2>
        <p className="ov-pulse-sentence">{stanceSentence(pulse)}</p>

        <div className="ov-pulse-stats">
          <div className="ov-stat">
            <span className="ov-stat-label">평소 대비 강도</span>
            {percentile === null ? (
              <span className="ov-stat-value muted">기록 부족</span>
            ) : (
              <>
                <span className="ov-stat-value">{percentileLabel(percentile)}</span>
                <div className="ov-gauge" role="img" aria-label={`최근 ${pulse.priorDays}거래일 중 ${Math.round(percentile)}% 지점`}>
                  <span className="ov-gauge-band" />
                  <span className="ov-gauge-marker" style={{ left: `${Math.min(98, Math.max(2, percentile))}%` }} />
                </div>
                <span className="ov-stat-hint">
                  <span>강한 매도</span>
                  <span>최근 {pulse.priorDays}일 평균 ±{formatCompactAmount(pulse.averageAbs, false)}</span>
                  <span>강한 매수</span>
                </span>
              </>
            )}
          </div>

          <div className="ov-stat">
            <span className="ov-stat-label">매수 우위 종목 비율</span>
            <span className="ov-stat-value">
              {breadth === null ? "–" : `${Math.round(breadth)}%`}
              <small> · 매수 {today.buy_count} / 매도 {today.sell_count}</small>
            </span>
            {breadth !== null && (
              <div className="ov-breadth" aria-hidden="true">
                <span className="buy" style={{ width: `${breadth}%` }} />
                <span className="sell" />
              </div>
            )}
            <span className="ov-stat-hint"><span>금액이 몇 종목에 몰렸는지, 넓게 퍼졌는지</span></span>
          </div>

          <div className="ov-stat">
            <span className="ov-stat-label">최근 {windowDays}거래일 누적</span>
            <span className={`ov-stat-value ${pulse.windowNet >= 0 ? "positive" : "negative"}`}>
              {formatCompactAmount(pulse.windowNet)}
            </span>
            <span className="ov-stat-hint">
              <span>그중 {pulse.windowAgainstDays}일은 시장과 반대 방향</span>
            </span>
          </div>
        </div>
      </div>

      <div className="ov-pulse-chart">
        <div className="ov-chart-heading">
          <strong>최근 {daily.length}거래일 순매수</strong>
          <span>막대 하나가 하루의 전체 종목 합계</span>
        </div>
        <FlowChart data={daily.map((day) => ({ date: day.date, amount: day.net_amount }))} />
      </div>
    </section>
  );
}
