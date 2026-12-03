import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactAmount, shortDate } from "~/lib/format";
import type { CompanyPageRow } from "~/types/companyPage";
import { EmptyState } from "../shared";

export function priceText(row: CompanyPageRow) {
  if (row.adjusted_close === null) return "—";
  const pct =
    row.change_pct === null
      ? ""
      : ` (${row.change_pct > 0 ? "+" : ""}${row.change_pct.toFixed(1)}%)`;
  return `${row.adjusted_close.toLocaleString("ko-KR")}원${pct}`;
}

export function PriceFlowChart({ rows }: { rows: CompanyPageRow[] }) {
  if (!rows.length) return <EmptyState />;
  return (
    <div
      className="flow-chart"
      role="img"
      aria-label={`${rows.length}거래일 연기금 순매수 금액과 주가 차트. 녹색 막대는 순매수, 빨간색 막대는 순매도, 선은 주가입니다.`}
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        initialDimension={{ width: 500, height: 255 }}
      >
        <ComposedChart
          data={rows}
          margin={{ top: 12, right: 4, bottom: 0, left: -14 }}
          accessibilityLayer
        >
          <CartesianGrid
            vertical={false}
            yAxisId="flow"
            stroke="var(--border)"
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            minTickGap={24}
            tickMargin={12}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickFormatter={(value: string) =>
              `${Number(value.slice(4, 6))}.${value.slice(6, 8)}`
            }
          />
          <YAxis
            yAxisId="flow"
            tickLine={false}
            axisLine={false}
            width={76}
            tick={{ fontSize: 10, fill: "var(--positive)" }}
            tickFormatter={(value: number) =>
              value === 0 ? "0" : formatCompactAmount(value).replace("원", "")
            }
          />
          <YAxis
            yAxisId="price"
            orientation="right"
            tickLine={false}
            axisLine={false}
            width={64}
            domain={["auto", "auto"]}
            tick={{ fontSize: 10, fill: "var(--foreground)" }}
            tickFormatter={(value: number) => value.toLocaleString("ko-KR")}
          />
          <Tooltip
            filterNull={false}
            cursor={{ fill: "var(--muted)", radius: 5 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as CompanyPageRow;
              return (
                <div className="chart-tooltip">
                  <small>{shortDate(row.date)}</small>
                  <strong
                    className={
                      row.amount === null
                        ? "muted"
                        : row.amount >= 0
                          ? "positive"
                          : "negative"
                    }
                  >
                    {row.amount === null
                      ? "수집되지 않음"
                      : formatCompactAmount(row.amount)}
                  </strong>
                  <small>
                    {row.adjusted_close === null
                      ? "주가 정보 없음"
                      : `수정종가 ${priceText(row)}`}
                  </small>
                </div>
              );
            }}
          />
          <ReferenceLine
            yAxisId="flow"
            y={0}
            stroke="var(--muted-foreground)"
            strokeOpacity={0.3}
          />
          <Bar
            yAxisId="flow"
            dataKey="amount"
            maxBarSize={28}
            radius={[4, 4, 4, 4]}
            isAnimationActive={false}
          >
            {rows.map((row) => (
              <Cell
                key={row.date}
                fill={
                  (row.amount ?? 0) >= 0 ? "var(--positive)" : "var(--negative)"
                }
                fillOpacity={0.8}
              />
            ))}
          </Bar>
          <Line
            yAxisId="price"
            dataKey="adjusted_close"
            type="monotone"
            stroke="var(--foreground)"
            strokeWidth={1.5}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
