import { useMemo } from "react";
import { ArrowLeft, CircleHelp } from "lucide-react";
import {
  data,
  isRouteErrorResponse,
  Link,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSearchParams,
} from "react-router";
import type { Route } from "./+types/company-detail";
import { fetchCompanyList } from "~/services/companyService";
import { fetchCompanyPage } from "~/services/companyPageService";
import { daysSearch, parseDays } from "~/lib/companyPage";
import { buildCompanyMeta } from "~/lib/companyMeta";
import { cacheHeaders, SITE_NAME } from "~/lib/site";
import { useAsyncData } from "~/hooks/useAsyncData";
import type { Company } from "~/types/domain";
import type { RangeDays } from "~/types/companyPage";
import { CompanyDashboardHeader } from "~/components/dashboard/company/CompanyDashboardHeader";
import { CompanyFlowPanel } from "~/components/dashboard/company/CompanyFlowPanel";
import { TodayCards } from "~/components/dashboard/company/TodayCards";
import { CompanyHistoryTable } from "~/components/dashboard/company/CompanyHistoryTable";

// Rendering the app-level boundary here lets meta() run for the 404 (noindex).
// no-store is set on the thrown response because errorHeaders was not applied.
export { ErrorBoundary } from "~/root";

const EMPTY_COMPANIES: Company[] = [];
const NO_STORE = { "Cache-Control": "no-store" };

export async function loader({ params, request }: Route.LoaderArgs) {
  const days = parseDays(new URL(request.url).searchParams.get("days"));
  let page;
  try {
    page = await fetchCompanyPage(params.id, days, request.signal);
  } catch (error) {
    console.error(`company page load failed (${params.id})`, error);
    throw data(error instanceof Error ? error.message : "load failed", {
      status: 500,
      headers: NO_STORE,
    });
  }
  if (!page) throw data(null, { status: 404, headers: NO_STORE });
  return page;
}

export function headers({ errorHeaders }: Route.HeadersArgs) {
  return cacheHeaders(Boolean(errorHeaders));
}

export function meta({ data, params, error }: Route.MetaArgs) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  if (!data && error && !notFound) {
    return [
      { title: `페이지를 불러오지 못했어요 · ${SITE_NAME}` },
      { name: "robots", content: "noindex" },
    ];
  }
  return buildCompanyMeta(data ?? null, params.id);
}

export default function CompanyDetailRoute() {
  const page = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [, setSearchParams] = useSearchParams();
  const companies = useAsyncData(fetchCompanyList, EMPTY_COMPANIES, "companies");
  const sortedCompanies = useMemo(
    () =>
      [...companies.data].sort((a, b) => a.name.localeCompare(b.name, "ko")),
    [companies.data],
  );
  const refreshing = navigation.state === "loading";
  const handleDaysChange = (days: RangeDays) =>
    setSearchParams(daysSearch(days), { preventScrollReset: true });
  return (
    <main className="dashboard-page">
      <Link className="back-link" to="/company">
        <ArrowLeft size={14} /> 종목 탐색으로 돌아가기
      </Link>
      <CompanyDashboardHeader
        company={page.company}
        sortedCompanies={sortedCompanies}
        onCompanyChange={(companyId) =>
          navigate(`/company/${companyId}${daysSearch(page.days)}`)
        }
      />
      <div
        className={`detail-content ${refreshing ? "is-refreshing" : ""}`}
        aria-busy={refreshing}
      >
        <CompanyFlowPanel page={page} onDaysChange={handleDaysChange} />
        <TodayCards today={page.today} />
        <CompanyHistoryTable
          key={`${page.company.id}-${page.days}`}
          rows={page.rows}
          companyId={page.company.id}
        />
      </div>
      <div className="data-note">
        <CircleHelp size={12} />
        <span>
          국민연금(연기금)은 한국투자증권 '연기금 등' 분류로, 국민연금 외
          공무원·사학연금과 각종 기금을 포함합니다. 장 마감 후 수집한 값이며
          실시간 시세가 아닙니다. 수집되지 않은 날은 0으로 채우지 않습니다.
        </span>
      </div>
    </main>
  );
}
