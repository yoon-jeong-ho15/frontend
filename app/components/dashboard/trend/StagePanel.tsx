import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { EmptyState, Money, Panel } from "../shared";
import { Change, StockCell } from "../overview/StockCell";
import { Sparkline } from "./CumulativeChart";
import { groupByStage, STAGE_INFO, STAGES, type Stage, type TrendStock } from "~/lib/trend";

const PAGE = 12;

export function StagePanel({ stocks, windowDays }: { stocks: TrendStock[]; windowDays: number }) {
  const groups = groupByStage(stocks);
  const [stage, setStage] = useState<Stage>("starting");
  const [expanded, setExpanded] = useState(false);
  const rows = groups[stage];
  const half = windowDays / 2;
  const staged = STAGES.reduce((sum, key) => sum + groups[key].length, 0);
  return (
    <Panel
      title="매집 단계"
      description={`${windowDays}거래일을 앞 ${half}일과 뒤 ${half}일로 나눠 순매수 방향과 속도를 비교했어요 · ${staged}개 종목 분류`}
      className="tr-panel"
    >
      <div className="tr-stages" role="tablist" aria-label="매집 단계">
        {STAGES.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={stage === key}
            className={`tr-stage ${STAGE_INFO[key].tone}`}
            onClick={() => { setStage(key); setExpanded(false); }}
          >
            <span className="tr-stage-count">{groups[key].length}</span>
            <span className="tr-stage-label">{STAGE_INFO[key].label}</span>
          </button>
        ))}
      </div>
      <p className="tr-stage-rule">
        <strong>{STAGE_INFO[stage].label}</strong> · {STAGE_INFO[stage].rule}. 뒤 {half}일 움직임이 큰 순서입니다.
      </p>
      {rows.length ? (
        <ul className="ov-list" role="tabpanel">
          {rows.slice(0, expanded ? undefined : PAGE).map((stock) => (
            <StageRow key={stock.company_id} stock={stock} tone={STAGE_INFO[stage].tone} half={half} />
          ))}
        </ul>
      ) : (
        <EmptyState title="이 단계에 해당하는 종목이 없습니다" description="다른 단계나 기간을 선택해보세요." />
      )}
      {rows.length > PAGE && (
        <button type="button" className="show-more-button" onClick={() => setExpanded(!expanded)}>
          {expanded ? "접기" : `${rows.length}개 종목 모두 보기`}
        </button>
      )}
    </Panel>
  );
}

function StageRow({ stock, tone, half }: { stock: TrendStock; tone: "buy" | "sell" | "neutral"; half: number }) {
  return (
    <li className="ov-row tr-stage-row">
      <StockCell id={stock.company_id} name={stock.name} meta={stock.sector_name} />
      <Sparkline values={stock.cumulative} tone={tone} />
      <span className="tr-halves" title={`앞 ${half}일 → 뒤 ${half}일`}>
        <Money amount={stock.earlier} />
        <ArrowRight size={11} />
        <Money amount={stock.recent} />
      </span>
      <span className="ov-row-values">
        <small>기간 주가</small>
        <Change value={stock.priceChange} />
      </span>
    </li>
  );
}
