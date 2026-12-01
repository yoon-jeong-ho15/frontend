import { fetchFlowTrend } from "~/services/trendService";
import type { FlowTrend } from "~/types/trend";
import { useAsyncData } from "./useAsyncData";

// One payload covers both 20- and 60-day views; the window is sliced on the client.
export function useFlowTrend() {
  return useAsyncData<FlowTrend | null>(fetchFlowTrend, null, "flow-trend");
}
