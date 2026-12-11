import { Link } from "react-router";
import { CompanyLogo } from "../company/CompanyLogo";
import { formatPercent } from "~/lib/format";

export function StockCell({ id, name, meta }: { id: string; name: string; meta?: string }) {
  return (
    <Link className="ov-stock" to={`/company/${id}`}>
      <CompanyLogo company={{ id, name }} />
      <span className="ov-stock-title">
        <strong>{name}</strong>
        <small>{meta ?? id}</small>
      </span>
    </Link>
  );
}

export function Change({ value, suffix = "" }: { value: number | null; suffix?: string }) {
  if (value === null) return <span className="muted">–</span>;
  const tone = value > 0 ? "positive" : value < 0 ? "negative" : "muted";
  return (
    <span className={`ov-change ${tone}`}>
      {formatPercent(value)}
      {suffix}
    </span>
  );
}
