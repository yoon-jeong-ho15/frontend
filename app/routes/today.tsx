import { useMemo, type ReactNode } from "react";
import { ArrowRight, BookOpen, CircleHelp, LayoutDashboard } from "lucide-react";
import { Link } from "react-router";
import type { Route } from "./+types/today";
import { useOverview } from "~/hooks/useOverview";
import { useWatchlist } from "~/hooks/useWatchlist";
import { EmptyState, ErrorState, LoadingState, Panel } from "~/components/dashboard/shared";
import { formatCompactAmount, formatDateWithWeekday } from "~/lib/format";
import { marketPulse } from "~/lib/overview";
import {
  breadthSentence,
  headline,
  marketSentence,
  strengthSentence,
  timesLabel,
  todayReport,
  weekSentence,
} from "~/lib/today";
import type { OverviewStock } from "~/types/overview";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "NPS today · 오늘의 연기금" },
    {
      name: "description",
      content: "오늘 연기금이 주식을 얼마나 사고팔았는지, 어떤 종목과 업종에 돈이 몰렸는지 주식을 몰라도 읽기 쉽게 정리했어요.",
    },
  ];
}

const WINDOW = 5;
const won = (value: number) => formatCompactAmount(Math.abs(value), false);

function DetailButton({ className = "" }: { className?: string }) {
  return (
    <Link className={`button button-primary ${className}`} to="/dashboard">
      <LayoutDashboard size={14} /> 자세히 보기
    </Link>
  );
}

export default function Today() {
  const { data, initialLoading, error } = useOverview(WINDOW);
  const { ids } = useWatchlist();
  const pulse = useMemo(() => (data ? marketPulse(data.daily, WINDOW) : null), [data]);
  const report = useMemo(() => (data ? todayReport(data.stocks) : null), [data]);

  if (initialLoading) return <main className="dashboard-page today-page"><LoadingState /></main>;
  if (error) return <main className="dashboard-page today-page"><ErrorState message={error} /></main>;
  if (!data || !pulse || !report) {
    return (
      <main className="dashboard-page today-page">
        <Panel title="오늘">
          <EmptyState title="아직 수집된 거래 데이터가 없습니다" description="데이터가 수집되면 오늘의 요약이 여기에 표시됩니다." />
        </Panel>
      </main>
    );
  }

  const { today } = pulse;
  const title = headline(today.net_amount);
  const watched = data.stocks.filter((stock) => ids.includes(stock.company_id));

  return (
    <main className="dashboard-page today-page">
      <header className="today-hero">
        <span className="today-date">{formatDateWithWeekday(today.date)} 장 마감 기준</span>
        <h1>
          오늘 연기금은 주식을{" "}
          {title.amount ? (
            <>
              <span className={today.net_amount > 0 ? "positive" : "negative"}>{title.amount}</span>
              {title.verb}
            </>
          ) : (
            title.verb
          )}
        </h1>
        <p>
          국민연금 같은 큰손들이 오늘 우리나라 대표 주식 {today.company_count}개 종목을 어떻게 사고팔았는지, 주식을 몰라도 읽을 수 있게 정리했어요.
          그래프와 표로 더 자세히 보고 싶다면 대시보드로 넘어가세요.
        </p>
        <DetailButton />
      </header>

      <section className="today-glossary" aria-labelledby="today-glossary-title">
        <h2 id="today-glossary-title"><BookOpen size={15} /> 먼저, 이 단어들만 알고 가요</h2>
        <dl>
          <div>
            <dt>연기금</dt>
            <dd>국민연금, 공무원연금처럼 많은 사람의 노후 자금을 모아 대신 굴리는 기관이에요. 맡은 돈이 워낙 커서 시장의 &lsquo;큰손&rsquo;으로 불려요.</dd>
          </div>
          <div>
            <dt>순매수 · 순매도</dt>
            <dd>하루 동안 <strong>산 금액에서 판 금액을 뺀 값</strong>이에요. 더 많이 샀으면 순매수(+), 더 많이 팔았으면 순매도(−)라고 해요.</dd>
          </div>
          <div>
            <dt>코스피</dt>
            <dd>우리나라 대표 주식시장의 전체 분위기를 보여주는 점수예요. 오르면 대체로 주가가 오른 날, 내리면 내린 날이에요.</dd>
          </div>
        </dl>
      </section>

      <ol className="today-report">
        <ReportItem title="평소와 비교하면">
          <p>{strengthSentence(pulse)}</p>
        </ReportItem>

        <ReportItem title="시장 분위기와 비교하면">
          <p>{marketSentence(pulse)}</p>
        </ReportItem>

        <ReportItem title="몇 종목이나 샀을까">
          <p>{breadthSentence(pulse)}</p>
        </ReportItem>

        <ReportItem title={`최근 ${WINDOW}거래일 흐름`}>
          <p>{weekSentence(pulse)}</p>
          <p className="today-note">거래일은 주식시장이 열린 날이에요. 주말과 공휴일은 빼고 세요.</p>
        </ReportItem>

        <ReportItem title="평소와 유난히 다르게 거래한 종목">
          {report.unusual.length ? (
            <>
              <p>각 종목이 평소 하루에 거래되던 규모와 비교해, 오늘 유난히 크게 움직인 종목이에요.</p>
              <StockList
                rows={report.unusual}
                describe={(stock) =>
                  `평소의 ${timesLabel(stock.multiple)}만큼 ${stock.today_amount > 0 ? "샀어요" : "팔았어요"} (${won(stock.today_amount)})`
                }
              />
            </>
          ) : (
            <p>오늘은 평소와 크게 다르게 거래한 종목이 없었어요.</p>
          )}
        </ReportItem>

        <ReportItem title="마음을 바꾼 종목">
          <p>
            직전 {WINDOW}거래일과 최근 {WINDOW}거래일을 비교해, 팔다가 사기 시작한 종목이 {report.turnedToBuyCount}개,
            사다가 팔기 시작한 종목이 {report.turnedToSellCount}개 있어요.
          </p>
          <div className="today-columns">
            <StockColumn
              title="팔다가 → 사기 시작"
              tone="positive"
              rows={report.turnedToBuy}
              describe={(stock) => `최근 ${won(stock.window_amount ?? 0)} 순매수`}
            />
            <StockColumn
              title="사다가 → 팔기 시작"
              tone="negative"
              rows={report.turnedToSell}
              describe={(stock) => `최근 ${won(stock.window_amount ?? 0)} 순매도`}
            />
          </div>
        </ReportItem>

        <ReportItem title="며칠째 꾸준히 사고파는 종목">
          <p>같은 방향으로 3일 이상 이어서 거래한 종목 중 가장 오래된 것들이에요.</p>
          <div className="today-columns">
            <StockColumn
              title="계속 사는 중"
              tone="positive"
              rows={report.streakBuy}
              describe={(stock) => `${stock.streak_days}일째 · 그동안 ${won(stock.streak_amount)}`}
            />
            <StockColumn
              title="계속 파는 중"
              tone="negative"
              rows={report.streakSell}
              describe={(stock) => `${-stock.streak_days}일째 · 그동안 ${won(stock.streak_amount)}`}
            />
          </div>
        </ReportItem>

        <ReportItem title="돈이 들어간 업종, 빠진 업종">
          <p>업종은 전기·전자, 금융, 화학처럼 비슷한 일을 하는 회사끼리 묶은 거예요. 최근 {WINDOW}거래일 동안 합친 금액이에요.</p>
          <div className="today-columns">
            <SectorColumn title="많이 산 업종" tone="positive" rows={report.sectorsIn} />
            <SectorColumn title="많이 판 업종" tone="negative" rows={report.sectorsOut} />
          </div>
        </ReportItem>

        {watched.length > 0 && (
          <ReportItem title="내 관심 종목은">
            <StockList
              rows={watched}
              describe={(stock) =>
                stock.today_amount === 0
                  ? "오늘은 거래가 없었어요"
                  : `오늘 ${won(stock.today_amount)} ${stock.today_amount > 0 ? "순매수" : "순매도"}${
                      Math.abs(stock.streak_days) >= 2
                        ? ` · ${Math.abs(stock.streak_days)}일째 ${stock.streak_days > 0 ? "사는" : "파는"} 중`
                        : ""
                    }`
              }
            />
          </ReportItem>
        )}
      </ol>

      <section className="today-closing">
        <div>
          <h2>숫자와 그래프로 더 보고 싶다면</h2>
          <p>대시보드에서 하루하루의 막대 그래프, 종목별 금액, 20거래일 비교까지 확인할 수 있어요.</p>
        </div>
        <DetailButton />
      </section>

      <div className="data-note">
        <CircleHelp size={12} />
        <span>
          장이 끝난 뒤 모은 KOSPI 200 종목 자료라 실시간 시세가 아니에요. 증권사가 집계하는 &lsquo;연기금 등&rsquo; 순매수 기준이에요.
          연기금이 샀다고 해서 주가가 꼭 오르는 것은 아니니, 투자 판단은 참고용으로만 해주세요.
        </span>
      </div>
    </main>
  );
}

function ReportItem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="today-item">
      <h2>{title}</h2>
      {children}
    </li>
  );
}

function StockList<T extends OverviewStock>({ rows, describe }: { rows: T[]; describe: (stock: T) => string }) {
  return (
    <ul className="today-stocks">
      {rows.map((stock) => (
        <li key={stock.company_id}>
          <Link to={`/company/${stock.company_id}`}>{stock.name}</Link>
          <small>{stock.sector_name}</small>
          <span>{describe(stock)}</span>
        </li>
      ))}
    </ul>
  );
}

function StockColumn({ title, tone, rows, describe }: {
  title: string; tone: "positive" | "negative"; rows: OverviewStock[]; describe: (stock: OverviewStock) => string;
}) {
  return (
    <div className="today-column">
      <h3 className={tone}>{title}</h3>
      {rows.length ? <StockList rows={rows} describe={describe} /> : <p className="today-note">해당 종목이 없어요.</p>}
    </div>
  );
}

function SectorColumn({ title, tone, rows }: {
  title: string; tone: "positive" | "negative"; rows: { sector_name: string; current: number; company_count: number }[];
}) {
  return (
    <div className="today-column">
      <h3 className={tone}>{title}</h3>
      {rows.length ? (
        <ul className="today-stocks">
          {rows.map((row) => (
            <li key={row.sector_name}>
              <strong>{row.sector_name}</strong>
              <small>{row.company_count}종목</small>
              <span>{won(row.current)} {row.current > 0 ? "순매수" : "순매도"}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="today-note">해당 업종이 없어요.</p>
      )}
    </div>
  );
}
