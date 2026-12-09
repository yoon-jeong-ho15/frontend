import { describe, expect, it } from "vitest";
import { sitemapXml } from "./sitemap";

describe("sitemapXml", () => {
  const xml = sitemapXml(["005930", "0126Z0"]);

  it("starts with the XML declaration and urlset namespace", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
  });

  it("lists static pages and each company", () => {
    expect(xml).toContain("<loc>https://nps.yoonjeongho.com/</loc>");
    expect(xml).toContain("<loc>https://nps.yoonjeongho.com/dashboard</loc>");
    expect(xml).toContain("<loc>https://nps.yoonjeongho.com/company/0126Z0</loc>");
    expect(xml.match(/<url>/g)).toHaveLength(7);
  });
});
