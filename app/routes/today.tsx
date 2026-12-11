import { useMemo, type ReactNode } from "react";
import { BookOpen, CircleHelp, LayoutDashboard } from "lucide-react";
import { Link } from "react-router";
import type { Route } from "./+types/today";
import { useOverview } from "~/hooks/useOverview";
import { useWatchlist } from "~/hooks/useWatchlist";
import { EmptyState, ErrorState, LoadingState, Panel } from "~/components/dashboard/shared";
import { CompanyLogo } from "~/components/dashboard/company/CompanyLogo";
import { formatDateWithWeekday, formatPercent, getTodayDate, timesLabel } from "~/lib/format";
import { marketPulse, type SectorRow, type UnusualStock } from "~/lib/overview";
import {
  AGAINST_PRICE_MIN,
  againstPrice,
  bigMoveSentence,
  breadthSentence,
  concentration,
  copula,
  flowPricePatterns,
  headline,
  heavyPresence,
  historySentence,
  isQuiet,
  marketSentence,
  momentumSentence,
  overlappingSignals,
  particle,
  plainAmount,
  reasonSentence,
  rotation,
  strengthSentence,
  todayReport,
  weekSentence,
  type DayWord,
  type FlowPricePattern,
  type JosaPair,
  type SignalStock,
  type TodayReport,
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
const won = plainAmount;
/** Size of a share or move without its direction; the color or the sentence carries it. */
const percent = (value: number) => formatPercent(Math.abs(value), 1, false);
const tone = (value: number) => (value > 0 ? "today-up" : value < 0 ? "today-down" : "");

function DetailButton() {
  return (
    <Link className="button button-primary" to="/dashboard">
      <LayoutDashboard size={18} /> 자세히 보기
    </Link>
  );
}

/** A linked stock name with its logo, followed by its particle so the sentence reads naturally. */
function Name({ stock, josa }: { stock: Pick<OverviewStock, "company_id" | "name">; josa?: JosaPair }) {
  return (
    <>
      <Link className="today-stock" to={`/company/${stock.company_id}`}>
        <CompanyLogo company={{ id: stock.company_id, name: stock.name }} />
        <span className="today-link">{stock.name}</span>
      </Link>
      {josa && particle(stock.name, josa)}
    </>
  );
}

/** A stock name whose figures appear in a small box on hover or keyboard focus, keeping the sentence short. */
function NameWithDetail({ stock, children }: { stock: Pick<OverviewStock, "company_id" | "name">; children: ReactNode }) {
  return (
    <span className="today-tip">
      <Name stock={stock} />
      <span className="today-tip-body" role="tooltip">{children}</span>
    </span>
  );
}

/** "A, B와 C" with each name linked; josa attaches to the last name. */
function NameList({ stocks, josa }: { stocks: OverviewStock[]; josa?: JosaPair }) {
  return (
    <>
      {stocks.map((stock, index) => (
        <span key={stock.company_id}>
          {index > 0 && (index === stocks.length - 1 ? `${particle(stocks[index - 1].name, "과와")} ` : ", ")}
          <Name stock={stock} josa={index === stocks.length - 1 ? josa : undefined} />
        </span>
      ))}
    </>
  );
}

/** An amount colored by direction: green for buying, red for selling, as on the dashboard. */
function Amount({ value, net = false }: { value: number; net?: boolean }) {
  return (
    <span className={`today-num ${tone(value)}`}>
      {won(value)}
      {net && (value > 0 ? " 순매수" : " 순매도")}
    </span>
  );
}

/** A price change colored by direction. */
function Change({ value, signed = true }: { value: number; signed?: boolean }) {
  return (
    <span className={`today-num ${tone(value)}`}>
      {signed ? formatPercent(value) : percent(value)}
    </span>
  );
}

// Amounts inside the generated sentences, with the word that tells their direction.
const AMOUNT_IN_TEXT = /([0-9][0-9.,]*(?:조원|억원|만원))( 순매수| 순매도|어치를 더 샀|어치를 더 팔았|어치를 샀|어치를 팔았)/g;

/** Colors the amounts in a generated sentence by the buying or selling word that follows them. */
function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(AMOUNT_IN_TEXT)) {
    const start = match.index ?? 0;
    const buying = /순매수|샀/.test(match[2]);
    parts.push(text.slice(last, start));
    parts.push(<span key={start} className={`today-num ${buying ? "today-up" : "today-down"}`}>{match[1]}</span>, match[2]);
    last = start + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

/** First sentence as the section's takeaway, the rest as its body. */
function splitLead(text: string): [string, string] {
  const at = text.indexOf("요. ");
  return at < 0 ? [text, ""] : [text.slice(0, at + 2), text.slice(at + 3)];
}

function signalLead(signals: ReturnType<typeof overlappingSignals>, day: DayWord) {
  const { buyCount: buy, sellCount: sell } = signals;
  if (buy && sell) return `사는 쪽으로 ${buy}개, 파는 쪽으로 ${sell}개 종목에서 신호가 겹쳤어요.`;
  if (buy) return `사는 쪽으로 ${buy}개 종목에서 신호가 겹쳤고, 파는 쪽은 없었어요.`;
  if (sell) return `파는 쪽으로 ${sell}개 종목에서 신호가 겹쳤고, 사는 쪽은 없었어요.`;
  return `${day}은 여러 신호가 한 방향으로 겹친 종목이 없었어요.`;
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
  // Data is collected once a day at about 18:30 KST, so until then, and on weekends and holidays,
  // the latest session is an earlier day. The copy then says "이날" instead of "오늘".
  const isLatestToday = today.date === getTodayDate();
  const day: DayWord = isLatestToday ? "오늘" : "이날";
  const dateWord = isLatestToday ? "오늘" : `${Number(today.date.slice(4, 6))}월 ${Number(today.date.slice(6))}일`;
  const title = headline(today.net_amount);
  const watched = data.stocks.filter((stock) => ids.includes(stock.company_id));
  const history = historySentence(data.daily.slice(-60));
  const focus = concentration(data.stocks, today.net_amount);
  const signals = overlappingSignals(data.stocks, WINDOW, 3, day);
  const divergence = againstPrice(data.stocks);
  const patterns = flowPricePatterns(data.stocks);
  const presence = heavyPresence(data.stocks);
  const quiet = isQuiet(pulse);
  const swap = rotation(data.stocks);
  const direction = today.net_amount < 0 ? "sell" : "buy";
  const momentum = momentumSentence(data.daily, WINDOW);
  const bigMoves = bigMoveSentence(data.daily.slice(-60));
  const [strengthLead, strengthRest] = splitLead(strengthSentence(pulse, data.daily, day));
  const week = weekSentence(pulse);
  const [trendLead, trendRest] = splitLead(momentum ? momentum.text : week);
  const trendBody = momentum ? [week, trendRest].filter(Boolean).join(" ") : trendRest;
  const titles = {
    day: `${day} 하루는 어땠나요`,
    trend: "요즘 흐름은 어떤가요",
    signals: "여러 신호가 겹친 종목",
    price: "돈과 주가는 어떻게 움직였나요",
    unusual: "평소와 다르게 움직인 종목",
    streak: "방향을 바꾸거나 꾸준히 이어간 종목",
    sector: "어느 업종으로 돈이 움직였나요",
    watch: "내 관심 종목은요",
    use: "이 정보를 어떻게 활용하면 좋을까요",
  };
  type SectionKey = keyof typeof titles;
  const sections = (Object.keys(titles) as SectionKey[])
    .filter((key) => key !== "watch" || watched.length > 0)
    .map((key, index) => ({ id: `today-${key}`, title: titles[key], number: index + 1 }));
  const head = (key: SectionKey) => sections.find((section) => section.id === `today-${key}`) ?? { id: `today-${key}`, title: titles[key], number: 0 };

  return (
    <main className="dashboard-page today-page">
      <header className="today-hero">
        <div className="today-hero-text">
          <span className="today-date">
            {formatDateWithWeekday(today.date)} 장 마감 기준{!isLatestToday && " · 가장 최근에 모은 자료"}
          </span>
          <h1>
            {dateWord} 연기금은 주식을{" "}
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
            국민연금 같은 큰손들이 {day} 코스피 대표 종목 {today.company_count}개를 어떻게 사고팔았는지, 주식을 잘 몰라도 읽을 수 있게
            풀어서 정리했어요. 그래프와 표로 더 자세히 보고 싶다면 아래 버튼을 눌러 대시보드로 넘어가세요.
          </p>
          <DetailButton />
        </div>

        <section className="today-key" aria-labelledby="today-key-title">
          <h2 id="today-key-title">{day}의 핵심</h2>
          <KeyTakeaways
            marketLine={marketSentence(pulse, day)}
            focus={quiet ? null : focus}
            swap={quiet ? swap : null}
            net={today.net_amount}
            direction={direction}
            signals={signals[direction]}
            divergence={divergence}
            momentum={momentum?.short ?? null}
            day={day}
          />
        </section>
      </header>

      <nav className="today-toc" aria-label="이 보고서의 차례">
        {sections.map((section) => (
          <a key={section.id} href={`#${section.id}`}>
            <span>{String(section.number).padStart(2, "0")}</span>
            {section.title}
          </a>
        ))}
      </nav>

      <details className="today-glossary">
        <summary>
          <BookOpen size={18} />
          <span><strong>처음이라면</strong> 연기금 · 순매수 · 코스피가 무슨 뜻인지 먼저 보고 가세요</span>
        </summary>
        <dl className="today-glossary-items">
          <dt>연기금</dt>
          <dd>
            <strong>연기금</strong>은 국민연금, 공무원연금, 사학연금처럼 많은 사람의 노후 자금과 나라의 각종 기금을 모아 대신 굴리는
            기관들이에요. 맡은 돈이 워낙 커서 주식시장의 &lsquo;큰손&rsquo;으로 불리고, 이들이 무엇을 사고파는지 지켜보는 사람이 많아요.
          </dd>
          <dt>순매수 · 순매도</dt>
          <dd>
            <strong>순매수</strong>는 하루 동안 산 금액에서 판 금액을 뺀 값이에요. 100억원어치를 사고 70억원어치를 팔았다면
            30억원 순매수예요. 반대로 판 금액이 더 크면 <strong>순매도</strong>라고 해요. 이 페이지에서는 순매수를{" "}
            <span className="today-num today-up">초록색</span>, 순매도를 <span className="today-num today-down">빨간색</span>으로 표시해요.
          </dd>
          <dt>코스피</dt>
          <dd>
            <strong>코스피</strong>는 우리나라 대표 주식시장의 전체 주가 흐름을 하나로 나타낸 지수예요. 코스피가 오르면 대체로 주가가
            오른 날이에요. 이 사이트는 그중 규모가 큰 코스피200 종목을 중심으로 살펴봐요.
          </dd>
        </dl>
      </details>

      <article className="today-report">
        <ReportSection {...head("day")} lead={<Rich text={strengthLead} />}>
          {strengthRest && <p><Rich text={strengthRest} /></p>}
          <p>{breadthSentence(pulse, day)}</p>
        </ReportSection>

        <ReportSection {...head("trend")} lead={<Rich text={trendLead} />}>
          {trendBody && <p><Rich text={trendBody} /></p>}
          {history && <p><Rich text={history} /></p>}
          {bigMoves && <p>{bigMoves}</p>}
        </ReportSection>

        <ReportSection
          {...head("signals")}
          lead={signalLead(signals, day)}
          note={
            <p>
              하루만 크게 거래한 종목보다, 서로 다른 기준이 같은 방향을 가리키는 종목에서 연기금의 의도가 더 분명하게 드러나요.{" "}
              {day} 평소보다 유난히 크게 거래했는지, 직전 {WINDOW}거래일과 비교해 방향을 바꿨는지, 3거래일 이상 같은 방향으로
              이어가는지 세 가지를 보고, 두 가지 이상이 겹친 종목을 골랐어요.
            </p>
          }
        >
          <SignalStory signals={signals} />
        </ReportSection>

        <ReportSection
          {...head("price")}
          note={
            <p>
              연기금은 주식, 채권 같은 자산의 비중을 미리 정해 두고, 많이 오른 것은 덜어내고 내린 것은 채워서 그 비중을 맞추는 경우가
              많아요. 이걸 <strong>리밸런싱</strong>이라고 해요. 그래서 오를 때 파는 것이 꼭 그 회사를 나쁘게 본다는 뜻은 아니에요.
              반대로 주가가 내리는데도 며칠째 꾸준히 사는 종목이라면, 가격이 내려간 때를 사 모을 기회로 보고 있다고 해석할 수 있어요.
              최근 {WINDOW}거래일 흐름은 거래된 금액 중 연기금 몫이 큰 종목부터 골랐어요.
            </p>
          }
        >
          <DivergenceStory rows={divergence} patterns={patterns} day={day} />
        </ReportSection>

        <ReportSection
          {...head("unusual")}
          note={
            <p>
              같은 금액이라도 큰 회사와 작은 회사에서는 의미가 달라요. 그래서 종목마다 최근 60거래일 동안 평소 하루에 얼마나
              거래했는지와 비교해 {day} 유난히 크게 거래한 종목을 골랐어요. &lsquo;연기금 몫&rsquo;은 최근 {WINDOW}거래일 동안 그
              종목이 거래된 전체 금액 가운데 연기금의 순매수·순매도가 차지한 비중이에요. 이 비중이 높다고 해서 연기금이 주가를
              움직였다고 단정할 수는 없어요.
            </p>
          }
        >
          <UnusualStory rows={report.unusual} day={day} />
          <PresenceStory rows={presence} />
        </ReportSection>

        <ReportSection {...head("streak")}>
          <TransitionStory report={report} />
          <StreakStory report={report} />
        </ReportSection>

        <ReportSection
          {...head("sector")}
          note={
            <p>
              업종은 전기·전자, 금융, 화학처럼 비슷한 일을 하는 회사끼리 묶은 거예요. 업종별로 합쳐 보면 연기금이 어떤 산업을 더 담고
              어떤 산업을 덜어내는지 큰 그림이 보여요. 금액은 최근 {WINDOW}거래일 동안의 합계예요.
            </p>
          }
        >
          <SectorStory report={report} />
        </ReportSection>

        {watched.length > 0 && (
          <ReportSection {...head("watch")}>
            <WatchlistStory rows={watched} flagged={signals.ids} day={day} />
          </ReportSection>
        )}

        <ReportSection
          {...head("use")}
          lead="하루치 숫자 하나보다 며칠째 이어지는 흐름과, 여러 신호가 같은 방향을 가리키는지를 보세요."
        >
          <p>
            하루 크게 산 것은 일정 조정이나 한 번의 비중 맞추기일 수도 있지만, 방향을 바꾼 뒤 꾸준히 사들이는 종목은 연기금이 그 종목을
            보는 시각이 바뀌었다는 뜻일 가능성이 더 커요.
          </p>
          <p>
            다만 연기금이 샀다고 해서 주가가 오른다는 보장은 없어요. 연기금은 몇 년을 내다보고 투자하고, 정해 둔 비중을 맞추려고 기계적으로
            사고팔기도 해요. 실제로 이 사이트의 2026년 데이터로 확인했을 때도 연기금 매매 규모만으로는 이후 주가를 뚜렷하게 맞히지
            못했어요. 그래서 이 보고서는 &lsquo;무엇을 사라&rsquo;는 답이 아니라, 관심 가는 종목을 더 알아볼 계기와 시장 분위기를
            읽는 참고 자료로 쓰는 게 좋아요.
          </p>
          <p>
            궁금한 종목은 이름을 눌러 종목 페이지에서 최근 연기금 흐름과 주가를 함께 확인해 보세요. 종목 페이지나 종목 탐색 목록에서
            별표를 눌러 관심 종목으로 담아 두면, 다음부터 이 보고서에서 그 종목만 따로 짚어 드려요.
          </p>
        </ReportSection>
      </article>

      <section className="today-closing">
        <div>
          <h2>숫자와 그래프로 더 보고 싶다면</h2>
          <p>대시보드에서 최근 60거래일 막대 그래프, 종목별 금액, 업종 전체 목록, 20거래일 비교까지 볼 수 있어요.</p>
        </div>
        <DetailButton />
      </section>

      <div className="data-note">
        <CircleHelp size={16} />
        <span>
          장이 열린 날 저녁 6시 30분쯤 그날 자료를 모아 정리해요. 실시간 시세가 아니라 장 마감 뒤의 숫자이고, 한국투자증권이 집계하는
          &lsquo;연기금 등&rsquo; 순매수 기준이에요. 연기금이 샀다고 해서 주가가 꼭 오르는 것은 아니니, 투자 판단은 참고용으로만 해주세요.
        </span>
      </div>
    </main>
  );
}

function ReportSection({ id, number, title, lead, note, children }: {
  id: string;
  number: number;
  title: string;
  lead?: ReactNode;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="today-section" id={id} aria-labelledby={`${id}-title`}>
      <header className="today-section-head">
        <span className="today-section-number" aria-hidden="true">{String(number).padStart(2, "0")}</span>
        <h2 id={`${id}-title`}>{title}</h2>
      </header>
      <div className="today-section-body">
        {lead && <p className="today-lead">{lead}</p>}
        {children}
        {note && (
          <details className="today-note">
            <summary>이 내용은 어떻게 읽나요?</summary>
            <div className="today-note-body">{note}</div>
          </details>
        )}
      </div>
    </section>
  );
}

/** "샀고, 주가는 2.1% 올랐어요", or just "샀어요" when the day has no price. */
function TradeWithPrice({ amount, change }: { amount: number; change: number | null }) {
  const did = amount > 0 ? "샀" : "팔았";
  if (change === null) return <>{did}어요</>;
  if (Math.abs(change) < 0.05) return <>{did}고, 주가는 거의 그대로였어요</>;
  return <>{did}고, 주가는 <Change value={change} signed={false} /> {change > 0 ? "올랐어요" : "내렸어요"}</>;
}

function UnusualStory({ rows, day }: { rows: UnusualStock[]; day: DayWord }) {
  if (!rows.length) {
    return (
      <p>
        {day}은 평소 자기 거래 규모를 크게 벗어난 종목이 없었어요. 종목 하나하나로 보면 대부분 늘 하던 만큼 거래했다는 뜻이에요.
      </p>
    );
  }
  const [first, ...rest] = rows;
  return (
    <>
      <p>
        가장 눈에 띈 종목은 <Name stock={first} />{copula(first.name)}. 평소 하루 거래의 <span className="today-num">{timesLabel(first.multiple)}</span>에
        이르는 <Amount value={first.today_amount} />어치를 <TradeWithPrice amount={first.today_amount} change={first.today_price_change} />.
        {first.today_turnover_pct !== null && Math.abs(first.today_turnover_pct) >= 5 && (
          <> 이 금액은 그날 이 종목이 거래된 전체 금액의 {percent(first.today_turnover_pct)}에 이를 만큼 컸어요.</>
        )}
      </p>
      {rest.length > 0 && (
        <>
          <p className="today-sub">그다음으로 크게 움직인 종목</p>
          <ul className="today-list">
            {rest.map((stock) => (
              <li key={stock.company_id}>
                <Name stock={stock} josa="은는" /> 평소의 <span className="today-num">{timesLabel(stock.multiple)}</span>인{" "}
                <Amount value={stock.today_amount} net />{copula(stock.today_amount > 0 ? "순매수" : "순매도")}.
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function PresenceStory({ rows }: { rows: OverviewStock[] }) {
  if (!rows.length) return null;
  return (
    <>
      <p className="today-sub">거래에서 연기금 몫이 특히 큰 종목</p>
      <ul className="today-list">
        {rows.map((stock) => {
          const share = stock.window_turnover_pct ?? 0;
          return (
            <li key={stock.company_id}>
              <Name stock={stock} josa="은는" /> 최근 {WINDOW}거래일 거래 금액의{" "}
              <span className={`today-num ${tone(share)}`}>{percent(share)}</span>를 연기금이 {share > 0 ? "순매수" : "순매도"}했어요.
            </li>
          );
        })}
      </ul>
    </>
  );
}

function TransitionStory({ report }: { report: TodayReport }) {
  const { turnedToBuy: buy, turnedToSell: sell, turnedToBuyCount: buyCount, turnedToSellCount: sellCount } = report;
  const lead = `직전 ${WINDOW}거래일과 최근 ${WINDOW}거래일을 나눠 보면,`;
  const counts =
    buyCount && sellCount ? `${lead} 팔다가 사기 시작한 종목이 ${buyCount}개, 사다가 팔기 시작한 종목이 ${sellCount}개 있어요.`
      : buyCount ? `${lead} 팔다가 사기 시작한 종목이 ${buyCount}개 있고, 사다가 팔기 시작한 종목은 없었어요.`
        : sellCount ? `${lead} 사다가 팔기 시작한 종목이 ${sellCount}개 있고, 팔다가 사기 시작한 종목은 없었어요.`
          : `${lead} 사고파는 방향을 바꾼 종목은 없었어요.`;
  return (
    <>
      <p>{counts}</p>
      {buy.length > 0 && (
        <p>
          사는 쪽으로 가장 크게 돌아선 종목은 <Name stock={buy[0]} />인데, 최근 {WINDOW}거래일 동안{" "}
          <Amount value={buy[0].window_amount ?? 0} />어치를 샀어요.
          {buy.length > 1 && <> <NameList stocks={buy.slice(1)} josa="이가" /> 그 뒤를 이었어요.</>}
        </p>
      )}
      {sell.length > 0 && (
        <p>
          {buy.length > 0 ? "반대로 " : ""}파는 쪽으로 가장 크게 돌아선 종목은 <Name stock={sell[0]} />{copula(sell[0].name)}. 최근 {WINDOW}거래일
          동안 <Amount value={sell[0].window_amount ?? 0} />어치를 팔았어요.
          {sell.length > 1 && <> <NameList stocks={sell.slice(1)} />도 비슷하게 파는 쪽으로 바뀌었어요.</>}
        </p>
      )}
    </>
  );
}

function StreakList({ rows, sign }: { rows: OverviewStock[]; sign: 1 | -1 }) {
  return (
    <>
      {rows.map((stock, index) => (
        <span key={stock.company_id}>
          {index > 0 && ", "}
          <NameWithDetail stock={stock}>
            {Math.abs(stock.streak_days)}거래일째, <Amount value={Math.abs(stock.streak_amount) * sign} />
          </NameWithDetail>
        </span>
      ))}
    </>
  );
}

/** Trading days put into calendar terms: about 5 a week and 21 a month. */
function streakReading(days: number) {
  if (days >= 20) {
    const months = Math.floor(days / 21);
    const span = months === 0 ? "한 달 가까이" : `${["한 달", "두 달", "석 달", "넉 달"][months - 1] ?? `${months}개월`} 넘게`;
    return ` ${span} 이어진 흐름이라, 일시적인 매매보다 비중을 꾸준히 바꾸는 중으로 보는 게 자연스러워요.`;
  }
  if (days >= 10) return " 2주 이상 이어진 흐름이에요.";
  if (days >= 5) return " 일주일 이상 이어진 흐름이에요.";
  return "";
}

function StreakStory({ report }: { report: TodayReport }) {
  const { streakBuy: buy, streakSell: sell } = report;
  if (!buy.length && !sell.length) return <p>3거래일 이상 한 방향으로만 거래한 종목은 눈에 띄지 않았어요.</p>;
  return (
    <>
      {buy.length > 0 && (
        <p>
          한 방향으로 며칠째 꾸준히 거래하는 종목도 있어요. <Name stock={buy[0]} josa="은는" /> {buy[0].streak_days}거래일째 사고 있고,
          그동안 <Amount value={Math.abs(buy[0].streak_amount)} />어치를 샀어요.
          {streakReading(buy[0].streak_days)}
          {buy.length > 1 && <> <StreakList rows={buy.slice(1)} sign={1} />도 꾸준히 사는 중이에요.</>}
        </p>
      )}
      {sell.length > 0 && (
        <p>
          {buy.length > 0 ? "반대로 " : "한 방향으로 며칠째 꾸준히 거래하는 종목도 있어요. "}
          <Name stock={sell[0]} josa="은는" /> {-sell[0].streak_days}거래일째 팔고 있고, 그동안{" "}
          <Amount value={-Math.abs(sell[0].streak_amount)} />어치를 팔았어요.
          {streakReading(-sell[0].streak_days)}
          {sell.length > 1 && <> <StreakList rows={sell.slice(1)} sign={-1} />도 계속 파는 중이에요.</>}
        </p>
      )}
    </>
  );
}

/** A sector's change versus the previous window, read in the light of where it stands now. */
function shiftText(row: SectorRow) {
  const before = `직전 ${WINDOW}거래일`;
  const delta = won(row.change);
  if (row.previous < 0 && row.current > 0) return `${before}엔 ${won(row.previous)} 순매도였는데, 이번엔 순매수로 돌아섰어요.`;
  if (row.previous > 0 && row.current < 0) return `${before}엔 ${won(row.previous)} 순매수였는데, 이번엔 순매도로 돌아섰어요.`;
  if (row.change === 0) return `${before}과 비슷한 규모예요.`;
  if (row.current > 0) return row.change > 0 ? `${before}보다 ${delta} 더 샀어요.` : `여전히 사는 쪽이지만, ${before}보다 ${delta} 덜 샀어요.`;
  if (row.current < 0) return row.change < 0 ? `${before}보다 ${delta} 더 팔았어요.` : `여전히 파는 쪽이지만, ${before}보다 ${delta} 덜 팔았어요.`;
  return `${before}엔 ${won(row.previous)} ${row.previous > 0 ? "순매수" : "순매도"}였는데, 이번엔 사고판 금액이 거의 같아요.`;
}

function Sector({ name }: { name: string }) {
  return <strong className="today-sector">{name}</strong>;
}

function SectorStory({ report }: { report: TodayReport }) {
  const { sectorsIn: inflow, sectorsOut: outflow, sectorShift: shift } = report;
  const names = (rows: SectorRow[]) => rows.map((row) => row.sector_name).join(", ");
  // The top sectors already say how they changed, so the shift line only adds other sectors.
  const tops = new Set([inflow[0]?.sector_name, outflow[0]?.sector_name]);
  const towardBuy = shift.towardBuy && !tops.has(shift.towardBuy.sector_name) ? shift.towardBuy : null;
  const towardSell = shift.towardSell && !tops.has(shift.towardSell.sector_name) ? shift.towardSell : null;
  return (
    <>
      <p>
        {inflow.length ? (
          <>
            돈이 가장 많이 들어간 업종은 <Sector name={inflow[0].sector_name} />(<Amount value={inflow[0].current} net />)
            {copula(inflow[0].sector_name)}. {shiftText(inflow[0])}
            {inflow.length > 1 && <> {names(inflow.slice(1))} 업종이 그 뒤를 이었어요.</>}
          </>
        ) : (
          <>최근 {WINDOW}거래일 동안 전체로 순매수한 업종은 없었어요.</>
        )}
      </p>
      <p>
        {outflow.length ? (
          <>
            반대로 가장 많이 판 업종은 <Sector name={outflow[0].sector_name} />(<Amount value={outflow[0].current} net />)
            {copula(outflow[0].sector_name)}. {shiftText(outflow[0])}
            {outflow.length > 1 && <> {names(outflow.slice(1))} 업종도 판 쪽이었어요.</>}
          </>
        ) : (
          <>순매도한 업종은 없었어요.</>
        )}
      </p>
      {(towardBuy || towardSell) && (
        <p>
          금액 순위와 별개로, 직전 {WINDOW}거래일보다 분위기가 가장 많이 바뀐 업종도 볼 만해요.
          {towardBuy && <> <Sector name={towardBuy.sector_name} />{particle(towardBuy.sector_name, "은는")} {shiftText(towardBuy)}</>}
          {towardSell && <> <Sector name={towardSell.sector_name} />{particle(towardSell.sector_name, "은는")} {shiftText(towardSell)}</>}
        </p>
      )}
    </>
  );
}

function WatchlistStory({ rows, flagged, day }: { rows: OverviewStock[]; flagged: Set<string>; day: DayWord }) {
  const notes = (stock: OverviewStock) => {
    const extra: ReactNode[] = [];
    const change = stock.today_price_change;
    if (flagged.has(stock.company_id)) extra.push("여러 신호가 겹친 종목에도 들었어요.");
    if (change !== null && stock.today_amount < 0 && change > 0) extra.push(<>주가가 <Change value={change} signed={false} /> 오른 날 판 거예요.</>);
    if (change !== null && stock.today_amount > 0 && change < 0) extra.push(<>주가가 <Change value={change} signed={false} /> 내린 날 산 거예요.</>);
    if (stock.history_days >= 40 && stock.larger_than_pct >= 90 && stock.today_amount !== 0) extra.push("이 종목으로서는 평소보다 꽤 큰 금액이에요.");
    return extra.map((sentence, index) => <span key={index}> {sentence}</span>);
  };
  return (
    <>
      <p>별표로 담아 둔 관심 종목 {rows.length}개를 같은 기준으로 살펴봤어요.</p>
      <ul className="today-list">
        {rows.map((stock) => (
          <li key={stock.company_id}>
            <Name stock={stock} josa="은는" />{" "}
            {stock.today_amount === 0 ? (
              `${day} 연기금 거래가 없었어요.`
            ) : Math.abs(stock.streak_days) >= 2 ? (
              <>
                <Amount value={stock.today_amount} />어치를 {stock.today_amount > 0 ? "사서" : "팔아서"} {Math.abs(stock.streak_days)}거래일째{" "}
                {stock.streak_days > 0 ? "사는" : "파는"} 중이에요.
              </>
            ) : (
              <>
                <Amount value={stock.today_amount} />어치를 {stock.today_amount > 0 ? "샀어요" : "팔았어요"}.
              </>
            )}
            {notes(stock)}
          </li>
        ))}
      </ul>
    </>
  );
}

function KeyTakeaways({ marketLine, focus, swap, net, direction, signals, divergence, momentum, day }: {
  marketLine: string;
  focus: ReturnType<typeof concentration>;
  swap: ReturnType<typeof rotation> | null;
  net: number;
  direction: "buy" | "sell";
  signals: SignalStock[];
  divergence: ReturnType<typeof againstPrice>;
  momentum: string | null;
  day: DayWord;
}) {
  const verb = net > 0 ? "순매수" : "순매도";
  const did = net > 0 ? "산" : "판";
  const trimmed = divergence.soldRising[0];
  const dip = divergence.boughtFalling[0];
  const word = direction === "buy" ? "산다" : "판다";
  const focusLine = swap ? (
    swap.topBuy && swap.topSell ? (
      <>
        하지만 안을 들여다보면 <Name stock={swap.topBuy} josa="을를" /> <Amount value={swap.topBuy.today_amount} />어치 사고{" "}
        <Name stock={swap.topSell} josa="을를" /> <Amount value={swap.topSell.today_amount} />어치 팔았어요. 전체 금액이 아니라 종목을 바꿔 담은
        날에 가까워요.
      </>
    ) : null
  ) : focus && focus.share > 100 ? (
    <>
      특히 <Name stock={focus.stock} /> 한 종목에서만 <Amount value={focus.stock.today_amount} />어치를 {net > 0 ? "사서" : "팔아서"} 하루 전체{" "}
      {verb}보다 많았어요. 나머지 종목들은 합쳐 보면 반대로 움직였다는 뜻이라, {day}은 시장 전체보다 이 종목 하나의 이야기에 가까워요.
    </>
  ) : focus && focus.share >= 30 ? (
    <>
      {verb}의 <span className="today-num">{Math.round(focus.share)}%</span>가 <Name stock={focus.stock} /> 한 종목(
      <Amount value={focus.stock.today_amount} />)에서 나왔어요. 금액이 한 종목에 크게 쏠린 날이라, 전체 숫자만 보고 시장 전체를{" "}
      {net > 0 ? "샀다" : "팔았다"}고 보기는 어려워요.
    </>
  ) : focus && focus.share >= 15 ? (
    <>가장 많이 {did} <Name stock={focus.stock} />도 전체의 {Math.round(focus.share)}% 정도라, 한 종목에 크게 쏠리지는 않았어요.</>
  ) : focus ? (
    <>가장 많이 {did} <Name stock={focus.stock} />도 전체의 {Math.round(focus.share)}%에 그쳐서, 여러 종목에 고르게 나눠 거래한 날이에요.</>
  ) : null;
  return (
    <ol className="today-key-list">
      <li><Rich text={marketLine} /></li>
      {focusLine && <li>{focusLine}</li>}
      {momentum && <li>{momentum}</li>}
      {signals.length > 0 && (
        <li>
          눈여겨볼 종목은 <NameList stocks={signals.map((signal) => signal.stock)} />{copula(signals[signals.length - 1].stock.name)}. 크게
          거래했거나, 방향을 바꿨거나, 며칠째 이어 가는 등 &lsquo;{word}&rsquo;는 신호가 여러 개 겹쳤어요.
        </li>
      )}
      {dip && (
        <li>
          주가가 내린 <Name stock={dip} josa="을를" /> <Amount value={dip.today_amount} />어치 사들인 것도 눈에 띄어요.
        </li>
      )}
      {trimmed && (
        <li>
          주가가 오른 <Name stock={trimmed} josa="은는" /> <Amount value={trimmed.today_amount} />어치를 팔았는데, 오른 김에 비중을 덜어낸 것일 수
          있어요.
        </li>
      )}
    </ol>
  );
}

function SignalStory({ signals }: { signals: ReturnType<typeof overlappingSignals> }) {
  const block = (label: string, rows: SignalStock[], count: number) =>
    rows.length > 0 && (
      <>
        <p className="today-sub">
          {label} {count > rows.length ? `${count}개 중 신호가 많이 겹친 ${rows.length}개` : `${count}개`}
        </p>
        <ul className="today-list">
          {rows.map((signal) => (
            <li key={signal.stock.company_id}>
              <Name stock={signal.stock} josa="은는" /> {reasonSentence(signal.reasons)}
            </li>
          ))}
        </ul>
      </>
    );
  return (
    <>
      {block("사는 쪽", signals.buy, signals.buyCount)}
      {block("파는 쪽", signals.sell, signals.sellCount)}
    </>
  );
}

function PriceList({ rows }: { rows: OverviewStock[] }) {
  return (
    <>
      {rows.map((stock, index) => (
        <span key={stock.company_id}>
          {index > 0 && ", "}
          <NameWithDetail stock={stock}>
            주가 <Change value={stock.today_price_change ?? 0} />, <Amount value={stock.today_amount} net />
          </NameWithDetail>
        </span>
      ))}
    </>
  );
}

const PATTERN_TEXT: Record<FlowPricePattern, { label: string; reading: string }> = {
  accumulate: { label: "주가가 내리는 동안 사 모은 종목", reading: "값이 내려간 때를 사 모을 기회로 보는 것일 수 있어요" },
  chase: { label: "주가가 오르는 동안 따라 산 종목", reading: "오르는 흐름을 따라 비중을 늘리는 것으로 보여요" },
  takeProfit: { label: "주가가 오르는 동안 판 종목", reading: "오른 만큼 이익을 챙기거나 비중을 맞추는 것일 수 있어요" },
  cut: { label: "주가가 내리는 동안 판 종목", reading: "약해진 종목의 비중을 줄이는 것으로 보여요" },
};

function PatternLine({ pattern, rows }: { pattern: FlowPricePattern; rows: OverviewStock[] }) {
  if (!rows.length) return null;
  const text = PATTERN_TEXT[pattern];
  return (
    <li>
      <strong>{text.label}</strong>{particle(text.label, "은는")}{" "}
      {rows.map((stock, index) => (
        <span key={stock.company_id}>
          {index > 0 && ", "}
          <NameWithDetail stock={stock}>
            주가 <Change value={stock.window_price_change ?? 0} />, <Amount value={stock.window_amount ?? 0} net />
          </NameWithDetail>
        </span>
      ))}
      {copula(rows[rows.length - 1].name)}. {text.reading}.
    </li>
  );
}

function DivergenceStory({ rows, patterns, day }: {
  rows: ReturnType<typeof againstPrice>;
  patterns: ReturnType<typeof flowPricePatterns>;
  day: DayWord;
}) {
  const anyPattern = Object.values(patterns).some((list) => list.length > 0);
  const min = won(AGAINST_PRICE_MIN);
  return (
    <>
      <p>
        {rows.boughtFalling.length ? (
          <>
            {day} 주가가 내렸는데도 연기금이 {min} 이상 사들인 종목은 <PriceList rows={rows.boughtFalling} />
            {copula(rows.boughtFalling[rows.boughtFalling.length - 1].name)}.
          </>
        ) : (
          <>{day}은 주가가 내린 종목을 {min} 이상 사들인 경우가 없었어요.</>
        )}
      </p>
      <p>
        {rows.soldRising.length ? (
          <>
            반대로 주가가 올랐는데도 {min} 이상 판 종목은 <PriceList rows={rows.soldRising} />
            {copula(rows.soldRising[rows.soldRising.length - 1].name)}.
          </>
        ) : (
          <>주가가 오른 종목을 {min} 이상 판 경우도 없었어요.</>
        )}
      </p>
      {anyPattern && (
        <>
          <p className="today-sub">최근 {WINDOW}거래일 주가 흐름과 함께 보면</p>
          <ul className="today-list">
            <PatternLine pattern="accumulate" rows={patterns.accumulate} />
            <PatternLine pattern="chase" rows={patterns.chase} />
            <PatternLine pattern="takeProfit" rows={patterns.takeProfit} />
            <PatternLine pattern="cut" rows={patterns.cut} />
          </ul>
        </>
      )}
    </>
  );
}
