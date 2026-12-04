import { RANGE_OPTIONS } from "~/lib/companyPage";
import type { CompanyPage, RangeDays } from "~/types/companyPage";
import { Money, Panel, SegmentedControl } from "../shared";
import { PriceFlowChart } from "./PriceFlowChart";

export function CompanyFlowPanel({
  page,
  onDaysChange,
}: {
  page: CompanyPage;
  onDaysChange: (days: RangeDays) => void;
}) {
  const { summary } = page;
  const change = summary.price_change_pct;
  return (
    <Panel
      title="연기금 순매수와 주가"
      description="막대는 연기금 일별 순매수 금액, 선은 주가입니다."
      action={
        <SegmentedControl
          value={page.days}
          onChange={onDaysChange}
          options={RANGE_OPTIONS.map((value) => ({
            value,
            label: `${value}거래일`,
          }))}
          label="조회 기간"
        />
      }
    >
      <div className="chart-summary">
        {summary.collected_days === 0 ? (
          <span>최근 {page.days}거래일 수급 미수집</span>
        ) : (
          <>
            <strong>
              <Money amount={summary.net_amount} />
            </strong>
            <span>
              국민연금(연기금) 순매수 · 최근 {summary.collected_days}거래일
            </span>
            <span>
              매수 {summary.buy_days}일 · 매도 {summary.sell_days}일
            </span>
          </>
        )}
        {change !== null && (
          <span>
            주가 {change > 0 ? "+" : ""}
            {change.toFixed(1)}%
          </span>
        )}
      </div>
      <PriceFlowChart rows={page.rows} />
      <div className="chart-footer">
        <div className="chart-legend">
          <span>
            <i className="legend-dot" /> 순매수
          </span>
          <span>
            <i className="legend-dot sell" /> 순매도
          </span>
          <span>
            <i className="legend-line" /> 주가(오른쪽 축)
          </span>
        </div>
      </div>
    </Panel>
  );
}
