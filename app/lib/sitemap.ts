import { absoluteUrl } from "./site";

const STATIC_PATHS = ["/", "/dashboard", "/trend", "/company", "/date"];

export function sitemapXml(companyIds: string[]): string {
  const paths = [
    ...STATIC_PATHS,
    ...companyIds.map((id) => `/company/${encodeURIComponent(id)}`),
  ];
  const urls = paths
    .map((path) => `  <url><loc>${absoluteUrl(path)}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
