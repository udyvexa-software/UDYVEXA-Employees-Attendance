// Frontend/src/hooks/useApiData.js
import { useState, useEffect, useCallback, useRef } from "react";
import { getCache, setCache, subscribeCache } from "../utils/apiCache";

/**
 * Custom SWR Hook for AspireNext Admin Dashboard
 * Handles Stale-While-Revalidate caching, zero-empty-state flashing,
 * background revalidation, error fallbacks, and user isolation.
 */
export function useApiData(cacheKey, fetcher, options = {}) {
  const {
    enabled = true,
    initialData = null,
    userKey = "global",
    onSuccess,
    onError,
  } = options;

  // Read cached data synchronously on initial render
  const cachedValue = cacheKey ? getCache(cacheKey, userKey) : null;
  const hasCache = cachedValue !== null && cachedValue !== undefined;

  const [data, setDataState] = useState(() => (hasCache ? cachedValue : initialData));
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState(null);
  const [refreshError, setRefreshError] = useState(null);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Update cached state if cache changes elsewhere
  useEffect(() => {
    if (!cacheKey) return;
    const unsub = subscribeCache(
      cacheKey,
      (updatedVal, meta) => {
        if (!isMountedRef.current) return;
        if (meta?.invalidated) {
          // If invalidated externally, trigger background revalidate
          executeFetch({ forceLoading: false });
        } else if (updatedVal !== undefined) {
          setDataState(updatedVal);
        }
      },
      userKey
    );
    return unsub;
  }, [cacheKey, userKey]);

  const executeFetch = useCallback(
    async ({ forceLoading = false } = {}) => {
      if (!cacheKey || !fetcherRef.current || !enabled) return;

      const currentCache = getCache(cacheKey, userKey);
      const exists = currentCache !== null && currentCache !== undefined;

      if (forceLoading || !exists) {
        setLoading(true);
        setRefreshing(false);
      } else {
        setLoading(false);
        setRefreshing(true);
      }

      try {
        const result = await fetcherRef.current();
        if (!isMountedRef.current) return;

        setCache(cacheKey, result, userKey);
        setDataState(result);
        setError(null);
        setRefreshError(null);

        if (onSuccess) onSuccess(result);
        return result;
      } catch (err) {
        console.error(`useApiData error for key [${cacheKey}]:`, err);
        if (!isMountedRef.current) return;

        if (exists) {
          // Keep old cached data visible, record non-blocking refresh error
          setRefreshError(err);
        } else {
          setError(err);
        }

        if (onError) onError(err);
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [cacheKey, userKey, enabled, onSuccess, onError]
  );

  useEffect(() => {
    if (enabled && cacheKey) {
      executeFetch();
    }
  }, [cacheKey, enabled, userKey]);

  const setData = useCallback(
    (updater) => {
      setDataState((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        if (cacheKey) {
          setCache(cacheKey, next, userKey);
        }
        return next;
      });
    },
    [cacheKey, userKey]
  );

  const refetch = useCallback(
    (opts = {}) => {
      return executeFetch(opts);
    },
    [executeFetch]
  );

  // Compute canonical data status
  let status = "INITIAL_LOADING";
  if (loading && (data === null || data === undefined)) {
    status = "INITIAL_LOADING";
  } else if (refreshing) {
    status = "REFRESHING";
  } else if (error && (data === null || data === undefined)) {
    status = "ERROR";
  } else {
    const isArray = Array.isArray(data);
    const isEmpty = isArray ? data.length === 0 : !data;
    status = isEmpty ? "SUCCESS_EMPTY" : "SUCCESS_WITH_DATA";
  }

  return {
    data,
    loading: status === "INITIAL_LOADING",
    refreshing: status === "REFRESHING",
    error,
    refreshError,
    status,
    refetch,
    setData,
  };
}
