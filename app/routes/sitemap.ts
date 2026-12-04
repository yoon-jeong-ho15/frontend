import { cacheHeaders } from "~/lib/site";
import { sitemapXml } from "~/lib/sitemap";
import { fetchCompanyList } from "~/services/companyService";

export async function loader() {
  try {
    const companies = await fetchCompanyList();
    return new Response(sitemapXml(companies.map((c) => c.id)), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        ...cacheHeaders(false),
      },
    });
  } catch (error) {
    console.error("sitemap generation failed", error);
    return new Response("Sitemap unavailable", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8", ...cacheHeaders(true) },
    });
  }
}
