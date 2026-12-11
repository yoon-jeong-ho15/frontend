import { fetchCompanyList } from "~/services/companyService";
import type { Company } from "~/types/domain";
import { useAsyncData } from "./useAsyncData";

const EMPTY_COMPANIES: Company[] = [];

/** The full company list, cached under one key so every page shares a single load. */
export function useCompanies() {
  return useAsyncData(fetchCompanyList, EMPTY_COMPANIES, "companies");
}
