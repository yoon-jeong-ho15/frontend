import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompactAmount, shortDate } from "~/lib/format";
import type { TrendStock } from "~/lib/trend";

export const SERIES_COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)"];

export function CumulativeChart({ stocks, dates, highlighted, onHighlight }: {
  stocks: TrendStock[];
  dates: string[];
  highlighted: string | null;
  onHighlight: (id: string | null) => void;
}) {
  const data = dates.map((date, index) => ({
    date,
    ...Object.fromEntries(stocks.map((stock) => [stock.company_id, stock.cumulative[index]])),
  }));
  const names = new Map(stocks.map((stock) => [stock.company_id, stock.name]));
  return (
    <div className="tr-chart">
      <ul className="tr-legend" aria-label="차트 범례">
        {stocks.map((stock, index) => (
          <li key={stock.company_id}>
            <button
              type="button"
              aria-pressed={highlighted === stock.company_id}
              onMouseEnter={() => onHighlight(stock.company_id)}
              onMouseLeave={() => onHighlight(null)}
              onFocus={() => onHighlight(stock.company_id)}
              onBlur={() => onHighlight(null)}
            >
              <i style={{ background: SERIES_COLORS[index] }} />
              {stock.name}
            </button>
          </li>
        ))}
      </ul>
      <div
        className="tr-chart-canvas"
        role="img"
        aria-label={`${dates.length}거래일 누적 순매수 추이: ${stocks.map((s) => `${s.name} ${formatCompactAmount(s.total)}`).join(", ")}`}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 600, height: 300 }}>
          <LineChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: -8 }} onMouseLeave={() => onHighlight(null)}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              minTickGap={28}
              tickMargin={10}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickFormatter={(value: string) => `${Number(value.slice(4, 6))}.${value.slice(6, 8)}`}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={72}
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              tickFormatter={(value: number) => formatCompactAmount(value).replace("원", "")}
            />
            <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeOpacity={0.4} />
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.4 }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="chart-tooltip tr-tooltip">
                    <small>{shortDate(String(label))} 기준 누적</small>
                    {[...payload]
                      .sort((a, b) => Number(b.value) - Number(a.value))
                      .map((item) => (
                        <span key={String(item.dataKey)}>
                          <i style={{ background: item.color }} />
                          {names.get(String(item.dataKey))}
                          <strong>{formatCompactAmount(Number(item.value))}</strong>
                        </span>
                      ))}
                  </div>
                ) : null
              }
            />
            {stocks.map((stock, index) => (
              <Line
                key={stock.company_id}
                dataKey={stock.company_id}
                name={stock.name}
                type="linear"
                stroke={SERIES_COLORS[index]}
                strokeWidth={highlighted === stock.company_id ? 3 : 2}
                strokeOpacity={highlighted && highlighted !== stock.company_id ? 0.2 : 1}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Tiny cumulative line for list rows. */
export function Sparkline({ values, tone }: { values: number[]; tone: "buy" | "sell" | "neutral" }) {
  if (values.length < 2) return null;
  const width = 88, height = 28, pad = 2;
  const min = Math.min(0, ...values), max = Math.max(0, ...values);
  const span = max - min || 1;
  const x = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  return (
    <svg className={`tr-spark ${tone}`} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <line x1={pad} x2={width - pad} y1={y(0)} y2={y(0)} className="tr-spark-zero" />
      <polyline points={values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} />
    </svg>
  );
}
