import { useMemo, useState } from "react";
import { CalendarDays, CircleHelp } from "lucide-react";
import { Link } from "react-router";
import type { Route } from "./+types/dashboard";
import { useOverview } from "~/hooks/useOverview";
import { useWatchlist } from "~/hooks/useWatchlist";
import { EmptyState, ErrorState, LoadingState, PageHeading, Panel, SegmentedControl } from "~/components/dashboard/shared";
import { PulseSection } from "~/components/dashboard/overview/PulseSection";
import { SectorPanel, ShiftPanel, UnusualPanel, WatchlistPanel } from "~/components/dashboard/overview/InsightPanels";
import { marketPulse } from "~/lib/overview";
import { shortDate } from "~/lib/format";
import type { InsightWindow } from "~/types/insights";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "NPS today · 대시보드" },
    {
      name: "description",
      content: "오늘 연기금이 얼마나, 평소와 얼마나 다르게 움직였는지와 방향이 바뀐 종목, 업종별 자금 이동을 확인하세요.",
    },
  ];
}

export default function Dashboard() {
  const [windowDays, setWindowDays] = useState<InsightWindow>(5);
  const { data, loading, initialLoading, error } = useOverview(windowDays);
  const { ids, toggle } = useWatchlist();
  const pulse = useMemo(() => (data ? marketPulse(data.daily, windowDays) : null), [data, windowDays]);

  return (
    <main className="dashboard-page ov-page">
      <PageHeading
        eyebrow="NATIONAL PENSION FLOW"
        title="오늘 연기금은 무엇을 했을까?"
        description="얼마나 샀는지보다, 평소와 얼마나 달랐는지를 먼저 보여드려요."
        actions={
          <>
            <span className="data-date">
              <span className="status-dot" />
              {data?.as_of ? <><strong>{shortDate(data.as_of)}</strong> 기준</> : "거래일 데이터"}
            </span>
            <SegmentedControl
              value={windowDays}
              onChange={setWindowDays}
              label="비교 기간"
              options={[{ value: 5, label: "5거래일" }, { value: 20, label: "20거래일" }]}
            />
            <Link className="button button-secondary" to="/date">
              <CalendarDays size={14} /> 거래일별 보기
            </Link>
          </>
        }
      />

      {initialLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} />
      ) : !data || !pulse ? (
        <Panel title="대시보드">
          <EmptyState title="아직 수집된 거래 데이터가 없습니다" description="데이터가 수집되면 오늘의 수급이 여기에 표시됩니다." />
        </Panel>
      ) : (
        <div className={`ov-body ${loading ? "is-refreshing" : ""}`} aria-busy={loading}>
          <PulseSection pulse={pulse} daily={data.daily.slice(-60)} windowDays={windowDays} />
          <div className="ov-grid">
            <UnusualPanel stocks={data.stocks} />
            <ShiftPanel stocks={data.stocks} windowDays={windowDays} />
          </div>
          <div className="ov-grid">
            <SectorPanel stocks={data.stocks} windowDays={windowDays} classificationAsOf={data.classification_as_of} />
            <WatchlistPanel stocks={data.stocks} ids={ids} onToggle={toggle} windowDays={windowDays} />
          </div>
          <div className="data-note">
            <CircleHelp size={12} />
            <span>
              거래일 장 마감 후 수집한 KOSPI 200 종목 데이터이며 실시간 시세가 아닙니다. 금액은 연기금 등 순매수 기준입니다.
              2026년 데이터로 확인했을 때 수급 강도만으로는 이후 주가를 뚜렷하게 예측하지 못했으니, 투자 판단의 참고 자료로만 활용하세요.
            </span>
          </div>
        </div>
      )}
    </main>
  );
}
