export const SITE_URL = "https://nps.yoonjeongho.com";
export const SITE_NAME = "NPS today";
export const OG_IMAGE_PATH = "/og-default.png";
export const CACHE_CONTROL =
  "public, max-age=0, s-maxage=600, stale-while-revalidate=3600";

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function cacheHeaders(isError: boolean): Record<string, string> {
  return { "Cache-Control": isError ? "no-store" : CACHE_CONTROL };
}
