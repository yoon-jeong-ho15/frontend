import { useCallback } from "react";
import { fetchOverview } from "~/services/overviewService";
import type { InsightWindow } from "~/types/insights";
import type { DashboardOverview } from "~/types/overview";
import { useAsyncData } from "./useAsyncData";

export function useOverview(days: InsightWindow) {
  const load = useCallback((signal: AbortSignal) => fetchOverview(days, signal), [days]);
  return useAsyncData<DashboardOverview | null>(load, null, `overview:${days}`);
}
