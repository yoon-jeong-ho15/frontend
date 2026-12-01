import { useState } from "react";
import { EmptyState, Money, Panel, SegmentedControl } from "../shared";
import { Change, StockCell } from "../overview/StockCell";
import { CumulativeChart, SERIES_COLORS } from "./CumulativeChart";
import { patternOf, rankStocks, STAGE_INFO, type RankMode, type Side, type TrendStock } from "~/lib/trend";

function PatternBadge({ stock }: { stock: TrendStock }) {
  const pattern = patternOf(stock);
  if (!pattern) return <span className="muted">–</span>;
  const share = Math.round((stock.topDayShare ?? 0) * 100);
  return pattern === "burst" ? (
    <span className="badge tr-badge-burst" title={`가장 큰 하루가 같은 방향 거래의 ${share}%`}>하루 집중 {share}%</span>
  ) : (
    <span className="badge" title={`가장 큰 하루가 같은 방향 거래의 ${share}%`}>꾸준히 {stock.activeDays}일</span>
  );
}

export function FlowRanking({ stocks, dates, windowDays }: { stocks: TrendStock[]; dates: string[]; windowDays: number }) {
  const [mode, setMode] = useState<RankMode>("amount");
  const [side, setSide] = useState<Side>("buy");
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const rows = rankStocks(stocks, mode, side);
  const charted = rows.slice(0, 5);
  const verb = side === "buy" ? "순매수" : "순매도";
  return (
    <Panel
      title={`누적 ${verb} 흐름`}
      description={mode === "amount"
        ? `최근 ${windowDays}거래일 ${verb} 금액 상위 · 선은 상위 5개 종목의 누적 금액`
        : `최근 ${windowDays}거래일 거래대금 대비 ${verb} 비중 상위 · 작은 종목도 공평하게 비교됩니다 · 선은 상위 5개의 누적 금액`}
      action={
        <div className="tr-controls">
          <SegmentedControl value={mode} onChange={setMode} label="순위 기준"
            options={[{ value: "amount", label: "금액" }, { value: "turnover", label: "거래대금 대비" }]} />
          <SegmentedControl value={side} onChange={setSide} label="매매 방향"
            options={[{ value: "buy", label: "매수" }, { value: "sell", label: "매도" }]} />
        </div>
      }
      className="tr-panel"
    >
      {rows.length ? (
        <>
          <CumulativeChart stocks={charted} dates={dates} highlighted={highlighted} onHighlight={setHighlighted} />
          <div className="tr-table-wrap">
            <table className="tr-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">종목</th>
                  <th scope="col" className="num">누적 금액</th>
                  <th scope="col" className="num">거래대금 대비</th>
                  <th scope="col" className="num">기간 주가</th>
                  <th scope="col">패턴</th>
                  <th scope="col">단계</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((stock, index) => (
                  <tr
                    key={stock.company_id}
                    className={highlighted === stock.company_id ? "is-highlighted" : ""}
                    onMouseEnter={() => index < 5 && setHighlighted(stock.company_id)}
                    onMouseLeave={() => setHighlighted(null)}
                  >
                    <td className="tr-rank">
                      {index < 5 ? <i style={{ background: SERIES_COLORS[index] }} aria-hidden="true" /> : null}
                      {index + 1}
                    </td>
                    <td><StockCell id={stock.company_id} name={stock.name} meta={stock.sector_name} /></td>
                    <td className="num"><Money amount={stock.total} /></td>
                    <td className="num">
                      {stock.turnoverPct === null ? "–" : (
                        <span className={mode === "turnover" ? "tr-strong" : ""}>{Math.abs(stock.turnoverPct).toFixed(1)}%</span>
                      )}
                    </td>
                    <td className="num"><Change value={stock.priceChange} /></td>
                    <td><PatternBadge stock={stock} /></td>
                    <td>
                      {stock.stage ? (
                        <span className={`tr-stage-tag ${STAGE_INFO[stock.stage].tone}`}>{STAGE_INFO[stock.stage].label}</span>
                      ) : <span className="muted" title="기간 중 수집되지 않은 날이 있음">–</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <EmptyState title={`${verb} 종목이 없습니다`} description="기간이나 기준을 바꿔보세요." />
      )}
    </Panel>
  );
}
