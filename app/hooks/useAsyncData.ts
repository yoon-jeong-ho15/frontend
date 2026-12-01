import { useEffect, useState } from "react";
import { fetchCached, peekCache } from "~/lib/queryCache";

type Loader<T> = (signal: AbortSignal) => Promise<T>;

// Keep load stable with useCallback when it depends on route parameters.
// Pass a cacheKey that changes together with load to reuse results across pages:
// fresh cached data renders immediately; stale data renders while it is refreshed.
export function useAsyncData<T>(
  load: Loader<T>,
  initialData: T,
  cacheKey?: string,
) {
  const hit = cacheKey ? peekCache<T>(cacheKey) : undefined;
  const [state, setState] = useState(() => ({
    data: hit ? hit.data : initialData,
    loader: load,
    loading: !hit?.fresh,
    hasLoaded: Boolean(hit),
    error: null as string | null,
  }));

  useEffect(() => {
    const cached = cacheKey ? peekCache<T>(cacheKey) : undefined;
    if (cached?.fresh) {
      setState({
        data: cached.data,
        loader: load,
        loading: false,
        hasLoaded: true,
        error: null,
      });
      return;
    }

    const controller = new AbortController();
    setState((previous) => ({
      data: cached ? cached.data : previous.data,
      loader: load,
      loading: true,
      hasLoaded: previous.hasLoaded || Boolean(cached),
      error: null,
    }));

    async function run() {
      try {
        const data = cacheKey
          ? await fetchCached(cacheKey, load)
          : await load(controller.signal);
        if (!controller.signal.aborted) {
          setState({
            data,
            loader: load,
            loading: false,
            hasLoaded: true,
            error: null,
          });
        }
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          setState((previous) => ({
            ...previous,
            loading: false,
            error:
              error instanceof Error
                ? error.message
                : "데이터를 불러오지 못했습니다.",
          }));
          controller.abort();
        }
      }
    }

    void run();
    return () => controller.abort();
  }, [load, cacheKey]);

  // Parameter changes take effect in this render, before the next effect runs:
  // show cached data for the new parameters if any, otherwise report loading.
  const switching = state.loader !== load;
  const data = switching && hit ? hit.data : state.data;
  const hasLoaded = state.hasLoaded || Boolean(hit);
  const loading = switching ? !hit?.fresh : state.loading;
  return {
    data,
    loading,
    initialLoading: !hasLoaded && loading,
    dataLoading: hasLoaded && loading,
    error: switching ? null : state.error,
  };
}
