import { Link } from "react-router";
import { CompanyLogo } from "../company/CompanyLogo";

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
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return (
    <span className={`ov-change ${tone}`}>
      {sign}
      {Math.abs(value).toLocaleString("ko-KR", { maximumFractionDigits: 1 })}%{suffix}
    </span>
  );
}
