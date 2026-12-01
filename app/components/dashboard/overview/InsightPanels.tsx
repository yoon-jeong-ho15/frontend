import { useState } from "react";
import { ArrowRight, Star } from "lucide-react";
import { Link } from "react-router";
import { EmptyState, FavoriteButton, Money, Panel, SegmentedControl } from "../shared";
import { Change, StockCell } from "./StockCell";
import { formatCompactAmount } from "~/lib/format";
import { sectorRotation, streakLeaders, transitions, unusualStocks } from "~/lib/overview";
import type { OverviewStock } from "~/types/overview";

function multipleLabel(multiple: number) {
  return `평소의 ${multiple >= 10 ? Math.round(multiple) : multiple.toFixed(1)}배`;
}

/* B. Stocks where today's flow is extreme against that stock's own history. */
export function UnusualPanel({ stocks }: { stocks: OverviewStock[] }) {
  const rows = unusualStocks(stocks);
  return (
    <Panel
      title="평소와 다른 움직임"
      description="각 종목의 최근 60거래일 기록 중 상위 5%에 드는 오늘 수급 · 평소 하루 평균 대비 배수 순"
      className="ov-panel"
    >
      {rows.length ? (
        <ul className="ov-list">
          {rows.map((stock) => (
            <li key={stock.company_id} className="ov-row">
              <StockCell id={stock.company_id} name={stock.name} meta={stock.sector_name} />
              <span className="ov-row-tags">
                <span className={`badge ${stock.today_amount > 0 ? "badge-buy" : "badge-sell"}`}>{multipleLabel(stock.multiple)}</span>
                {stock.today_turnover_pct !== null && Math.abs(stock.today_turnover_pct) >= 5 && (
                  <span className="badge" title="당일 거래대금 대비 순매수 금액 비율">거래대금의 {Math.abs(stock.today_turnover_pct).toFixed(1)}%</span>
                )}
              </span>
              <span className="ov-row-values">
                <Money amount={stock.today_amount} />
                <small>주가 <Change value={stock.today_price_change} /></small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="오늘은 평소 범위 안에서 움직였어요" description="최근 60거래일 기록의 상위 5%를 넘는 종목이 없습니다." />
      )}
    </Panel>
  );
}

/* C. Direction changes and persistent streaks. */
export function ShiftPanel({ stocks, windowDays }: { stocks: OverviewStock[]; windowDays: number }) {
  const [view, setView] = useState<"transition" | "streak">("transition");
  const shift = transitions(stocks);
  const streaks = streakLeaders(stocks);
  return (
    <Panel
      title="흐름이 바뀐 종목"
      description={view === "transition"
        ? `직전 ${windowDays}거래일과 최근 ${windowDays}거래일의 순매수 방향이 뒤집힌 종목`
        : "오늘까지 같은 방향으로 이어진 날 수 · 3일 이상"}
      action={
        <SegmentedControl
          value={view}
          onChange={setView}
          label="흐름 보기 방식"
          options={[{ value: "transition", label: "방향 전환" }, { value: "streak", label: "연속 매매" }]}
        />
      }
      className="ov-panel"
    >
      <div className="ov-split">
        {view === "transition" ? (
          <>
            <ShiftColumn title={`매도 → 매수 ${shift.toBuyCount}개`} tone="buy" rows={shift.toBuy} render={(s) => (
              <span className="ov-flip"><Money amount={s.previous_amount!} /><ArrowRight size={11} /><Money amount={s.window_amount!} /></span>
            )} />
            <ShiftColumn title={`매수 → 매도 ${shift.toSellCount}개`} tone="sell" rows={shift.toSell} render={(s) => (
              <span className="ov-flip"><Money amount={s.previous_amount!} /><ArrowRight size={11} /><Money amount={s.window_amount!} /></span>
            )} />
          </>
        ) : (
          <>
            <ShiftColumn title="연속 순매수" tone="buy" rows={streaks.buy} render={(s) => (
              <span className="ov-flip"><span className="badge badge-buy">{s.streak_days}일</span><Money amount={s.streak_amount} /></span>
            )} />
            <ShiftColumn title="연속 순매도" tone="sell" rows={streaks.sell} render={(s) => (
              <span className="ov-flip"><span className="badge badge-sell">{-s.streak_days}일</span><Money amount={s.streak_amount} /></span>
            )} />
          </>
        )}
      </div>
    </Panel>
  );
}

function ShiftColumn({ title, tone, rows, render }: {
  title: string; tone: "buy" | "sell"; rows: OverviewStock[]; render: (stock: OverviewStock) => React.ReactNode;
}) {
  return (
    <div className="ov-split-col">
      <h3 className={tone === "buy" ? "positive" : "negative"}>{title}</h3>
      {rows.length ? (
        <ul className="ov-list ov-list-compact">
          {rows.map((stock) => (
            <li key={stock.company_id} className="ov-row">
              <StockCell id={stock.company_id} name={stock.name} meta={stock.sector_name} />
              {render(stock)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="ov-empty-line">해당 종목이 없습니다.</p>
      )}
    </div>
  );
}

/* D. Sector rotation over the selected window. */
export function SectorPanel({ stocks, windowDays, classificationAsOf }: { stocks: OverviewStock[]; windowDays: number; classificationAsOf: string | null }) {
  const [expanded, setExpanded] = useState(false);
  const all = sectorRotation(stocks);
  const collapsible = all.length > 10;
  const rows = collapsible && !expanded ? [...all.slice(0, 5), ...all.slice(-5)] : all;
  const max = Math.max(1, ...all.map((row) => Math.abs(row.current)));
  return (
    <Panel
      title="업종별 자금 이동"
      description={`최근 ${windowDays}거래일 업종 합계 · 오른쪽 숫자는 직전 ${windowDays}거래일 대비 변화${classificationAsOf ? ` · 업종 분류 ${classificationAsOf.slice(0, 4)}.${classificationAsOf.slice(4, 6)}.${classificationAsOf.slice(6)} 기준` : ""}`}
      className="ov-panel"
    >
      {rows.length ? (
        <ul className="ov-sectors">
          {rows.map((row) => (
            <li key={row.sector_name}>
              <span className="ov-sector-name">
                {row.sector_name}
                <small>{row.company_count}종목</small>
              </span>
              <span className="ov-diverging" aria-hidden="true">
                <span className="ov-diverging-half neg">
                  {row.current < 0 && <span style={{ width: `${(Math.abs(row.current) / max) * 100}%` }} />}
                </span>
                <span className="ov-diverging-half pos">
                  {row.current > 0 && <span style={{ width: `${(row.current / max) * 100}%` }} />}
                </span>
              </span>
              <Money amount={row.current} />
              <span className={`ov-sector-change ${row.change > 0 ? "positive" : row.change < 0 ? "negative" : "muted"}`}>
                {row.change === 0 ? "변화 없음" : `${row.change > 0 ? "▲" : "▼"} ${formatCompactAmount(Math.abs(row.change), false)}`}
              </span>
            </li>
          ))}
          {collapsible && (
            <li className="ov-sectors-toggle">
              <button type="button" className="text-link" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? "유입·유출 상위 5개씩만 보기" : `전체 ${all.length}개 업종 보기 (중간 ${all.length - 10}개 숨김)`}
              </button>
            </li>
          )}
        </ul>
      ) : (
        <EmptyState title="비교할 업종 데이터가 없습니다" description="두 기간 모두 수집된 종목이 있어야 업종 이동을 계산할 수 있어요." />
      )}
    </Panel>
  );
}

/* G. Watchlist read through the same lenses. */
export function WatchlistPanel({ stocks, ids, onToggle, windowDays }: {
  stocks: OverviewStock[]; ids: string[]; onToggle: (id: string) => void; windowDays: number;
}) {
  const rows = stocks.filter((stock) => ids.includes(stock.company_id));
  return (
    <Panel
      title="내 관심 종목"
      description="오늘 수급 · 그 종목의 평소 대비 위치 · 이어진 날 수"
      action={<Link className="text-link" to="/company?view=watchlist">전체 보기 <ArrowRight size={12} /></Link>}
      className="ov-panel"
    >
      {rows.length ? (
        <ul className="ov-list">
          {rows.map((stock) => (
            <li key={stock.company_id} className="ov-row">
              <StockCell id={stock.company_id} name={stock.name} meta={stock.sector_name} />
              <span className="ov-row-tags">
                {stock.history_days >= 40 && stock.today_amount !== 0 && (
                  <span className="badge" title="최근 60거래일 중 오늘보다 규모가 작았던 날의 비율">
                    평소 상위 {Math.max(1, Math.round(100 - stock.larger_than_pct))}%
                  </span>
                )}
                {stock.streak_days !== 0 && (
                  <span className={`badge ${stock.streak_days > 0 ? "badge-buy" : "badge-sell"}`}>
                    {Math.abs(stock.streak_days)}일 연속 {stock.streak_days > 0 ? "매수" : "매도"}
                  </span>
                )}
              </span>
              <span className="ov-row-values">
                <Money amount={stock.today_amount} />
                <small>{windowDays}일 {stock.window_amount === null ? "–" : formatCompactAmount(stock.window_amount)}</small>
              </span>
              <FavoriteButton selected name={stock.name} onClick={() => onToggle(stock.company_id)} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="관심 종목을 담아보세요"
          description="종목 상세나 목록에서 별표를 누르면 여기서 매일 수급을 확인할 수 있어요."
          action={<Link to="/company" className="button button-secondary"><Star size={13} /> 종목 찾아보기</Link>}
        />
      )}
    </Panel>
  );
}
