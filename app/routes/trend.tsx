import { useMemo, useState } from "react";
import { CircleHelp } from "lucide-react";
import type { Route } from "./+types/trend";
import { useFlowTrend } from "~/hooks/useFlowTrend";
import { EmptyState, ErrorState, LoadingState, PageHeading, Panel, SegmentedControl } from "~/components/dashboard/shared";
import { FlowRanking } from "~/components/dashboard/trend/FlowRanking";
import { StagePanel } from "~/components/dashboard/trend/StagePanel";
import { analyzeStock } from "~/lib/trend";
import { shortDate } from "~/lib/format";
import type { TrendWindow } from "~/types/trend";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "수급 트렌드 · NPS today" },
    { name: "description", content: "몇 주에 걸쳐 연기금이 꾸준히 모으거나 덜어내는 종목과 매집 단계를 확인하세요." },
  ];
}

export default function TrendRoute() {
  const [windowDays, setWindowDays] = useState<TrendWindow>(20);
  const { data, initialLoading, error } = useFlowTrend();
  const dates = useMemo(() => data?.dates.slice(-windowDays) ?? [], [data, windowDays]);
  const stocks = useMemo(() => data?.stocks.map((stock) => analyzeStock(stock, windowDays)) ?? [], [data, windowDays]);

  return (
    <main className="dashboard-page tr-page">
      <PageHeading
        eyebrow="FOLLOW THE FLOW"
        title="몇 주에 걸쳐 무엇을 모으고 있을까?"
        description="하루치 숫자가 아니라 쌓여온 흐름으로, 꾸준히 모으는 종목과 방향을 바꾸는 종목을 찾아보세요."
        actions={
          <>
            {data?.as_of && (
              <span className="data-date">
                <span className="status-dot" />
                <strong>{shortDate(dates[0] ?? data.as_of)}</strong>~<strong>{shortDate(data.as_of)}</strong>
              </span>
            )}
            <SegmentedControl
              value={windowDays}
              onChange={setWindowDays}
              label="분석 기간"
              options={[{ value: 20, label: "20거래일" }, { value: 60, label: "60거래일" }]}
            />
          </>
        }
      />
      {initialLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} />
      ) : !data || dates.length < windowDays ? (
        <Panel title="수급 트렌드">
          <EmptyState title="데이터가 부족합니다" description={`${windowDays}거래일 이상 쌓이면 흐름을 보여드릴게요.`} />
        </Panel>
      ) : (
        <>
          <FlowRanking stocks={stocks} dates={dates} windowDays={windowDays} />
          <StagePanel stocks={stocks} windowDays={windowDays} />
          <div className="data-note">
            <CircleHelp size={12} />
            <span>
              금액은 연기금 등 순매수 합계(KRX)이고, 거래대금 대비는 같은 기간 KRX 거래대금에 대한 비율입니다. 수집되지 않은 날은 0으로
              채우지 않으며, 그런 날이 있는 종목은 단계를 분류하지 않습니다. 기간 주가는 수정종가 기준입니다.
            </span>
          </div>
        </>
      )}
    </main>
  );
}
