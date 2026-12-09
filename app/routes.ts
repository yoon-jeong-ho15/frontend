import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/today.tsx"),
  route("dashboard", "routes/dashboard.tsx"),
  route("date", "routes/date-list.tsx"),
  route("date/:date", "routes/date-detail.tsx"),
  route("company", "routes/company-list.tsx"),
  route("company/:id", "routes/company-detail.tsx"),
  route("trend", "routes/trend.tsx"),
  route("account", "routes/account.tsx"),
  route("sitemap.xml", "routes/sitemap.ts"),
] satisfies RouteConfig;
