import type { MetaDescriptor } from "react-router";
import type { CompanyPage } from "~/types/companyPage";
import { describeCompanyPage } from "./companyPage";
import { OG_IMAGE_PATH, SITE_NAME, absoluteUrl } from "./site";

export function buildCompanyMeta(
  page: CompanyPage | null,
  companyId: string,
): MetaDescriptor[] {
  if (!page) {
    return [
      { title: `종목을 찾을 수 없어요 · ${SITE_NAME}` },
      {
        name: "description",
        content: "요청한 종목의 연기금 매매 동향을 찾을 수 없어요.",
      },
      { name: "robots", content: "noindex" },
    ];
  }
  const { title, description } = describeCompanyPage(page);
  const url = absoluteUrl(`/company/${companyId}`);
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: absoluteUrl(OG_IMAGE_PATH) },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "ko_KR" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}
