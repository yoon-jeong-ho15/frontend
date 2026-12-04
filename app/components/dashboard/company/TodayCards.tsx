import { comparisonLabel, monthDayLabel, streakText } from "~/lib/companyPage";
import { formatCompactAmount } from "~/lib/format";
import type { CompanyPageToday } from "~/types/companyPage";
import { MetricCard, Panel } from "../shared";

export function TodayCards({ today }: { today: CompanyPageToday }) {
  const title = `${monthDayLabel(today.date)} 연기금은`;
  if (today.amount === null) {
    return (
      <Panel title={title}>
        <p className="muted">기준일 수급이 수집되지 않았어요</p>
      </Panel>
    );
  }
  const tone =
    today.amount > 0 ? "positive" : today.amount < 0 ? "negative" : "neutral";
  return (
    <section>
      <h2 className="today-title">{title}</h2>
      <div className="metrics-grid today-cards">
        <MetricCard
          label="오늘 순매수"
          tone={tone}
          value={formatCompactAmount(today.amount)}
          detail={
            today.turnover_pct === null
              ? "거래대금 정보 없음"
              : `그날 거래대금의 ${today.turnover_pct}%`
          }
        />
        <MetricCard
          label="연속 흐름"
          tone={
            today.streak_days > 0
              ? "positive"
              : today.streak_days < 0
                ? "negative"
                : "neutral"
          }
          value={streakText(today)}
          detail={
            today.streak_days === 0
              ? "오늘 순매수·순매도 없음"
              : `연속 구간 합계 ${formatCompactAmount(today.streak_amount)}`
          }
        />
        <MetricCard
          label="평소와 비교"
          value={comparisonLabel(today)}
          detail={
            today.prior_avg_abs === null || today.history_days < 40
              ? null
              : `최근 60거래일 평균 ${formatCompactAmount(today.prior_avg_abs, false)}`
          }
        />
      </div>
    </section>
  );
}
