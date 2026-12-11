import { useCallback } from "react";
import { fetchDateNetBuyRecords } from "~/services/tradeService";
import { getTodayDate } from "~/lib/format";
import type { NetBuyRecord } from "~/types/domain";
import { useAsyncData } from "./useAsyncData";
import { useCompanies } from "./useCompanies";

const EMPTY_RECORDS: NetBuyRecord[] = [];

export function useDateDetailData(routeDate: string | undefined) {
  const selectedDate = routeDate || getTodayDate();
  const companies = useCompanies();
  const loadRecords = useCallback(
    (signal: AbortSignal) => fetchDateNetBuyRecords(selectedDate, signal),
    [selectedDate],
  );
  const records = useAsyncData(
    loadRecords,
    EMPTY_RECORDS,
    `date-records:${selectedDate}`,
  );
  return {
    data: records.data,
    companies: companies.data,
    selectedDate,
    initialLoading: companies.initialLoading || records.initialLoading,
    dataLoading: records.dataLoading,
    error: companies.error || records.error,
  };
}
