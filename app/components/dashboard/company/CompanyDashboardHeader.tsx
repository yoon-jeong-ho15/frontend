import type { Company } from "~/types/domain";
import type { CompanyPageCompany } from "~/types/companyPage";
import { formatMarketCap } from "~/lib/format";
import { CompanyLogo } from "./CompanyLogo";
import { FavoriteButton } from "../shared";
import { useWatchlist } from "~/hooks/useWatchlist";
interface Props {
  company: CompanyPageCompany;
  sortedCompanies: Company[];
  onCompanyChange: (id: string) => void;
}
export function CompanyDashboardHeader({
  company,
  sortedCompanies,
  onCompanyChange,
}: Props) {
  const { ids, toggle } = useWatchlist();
  const options = sortedCompanies.some((item) => item.id === company.id)
    ? sortedCompanies
    : [{ id: company.id, name: company.name }];
  const subtitle = [
    company.id,
    company.sector_name,
    company.market_cap_krw === null
      ? null
      : `시가총액 ${formatMarketCap(company.market_cap_krw)}`,
  ].filter((part): part is string => Boolean(part));
  return (
    <header className="company-hero">
      <div className="company-hero-identity">
        <CompanyLogo company={company} />
        <div>
          <h1>{company.name}</h1>
          <p>
            {subtitle.map((part, index) => (
              <span key={index}>
                {index > 0 && <span className="footer-divider"> · </span>}
                {part}
              </span>
            ))}
          </p>
        </div>
        <FavoriteButton
          name={company.name}
          selected={ids.includes(company.id)}
          onClick={() => toggle(company.id)}
        />
      </div>
      <div className="company-controls">
        <label>
          분석 종목
          <select
            className="select-field"
            value={company.id}
            onChange={(event) => onCompanyChange(event.target.value)}
            aria-label="분석 종목 변경"
          >
            {options.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.id})
              </option>
            ))}
          </select>
        </label>
      </div>
    </header>
  );
}
