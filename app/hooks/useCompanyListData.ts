import { useState, useMemo } from "react";
import { useCompanies } from "./useCompanies";

export function useCompanyListData() {
  const [searchTerm, setSearchTerm] = useState("");
  const {
    data: companies,
    loading,
    error,
  } = useCompanies();
  const filteredCompanies = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return companies
      .filter(
        (company) =>
          company.name.toLowerCase().includes(term) ||
          company.id.includes(term),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "ko"));
  }, [companies, searchTerm]);
  return { filteredCompanies, searchTerm, setSearchTerm, loading, error };
}
