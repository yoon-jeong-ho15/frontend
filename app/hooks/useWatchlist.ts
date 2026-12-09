import { useSyncExternalStore } from "react";
import { getWatchlist, subscribeWatchlist, toggleWatchlist, type WatchlistState } from "~/lib/watchlist";

const serverState: WatchlistState = { ids: [], userId: null, syncing: false, error: null };

export function useWatchlist() {
  const state = useSyncExternalStore(subscribeWatchlist, getWatchlist, () => serverState);
  return { ...state, toggle: (id: string) => void toggleWatchlist(id) };
}
