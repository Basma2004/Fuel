'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface SimulatedFetchResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Generic data-fetching hook for mock and future live API calls.
 * Handles loading/error states, cancellation on unmount, and manual refetches.
 */
export function useSimulatedFetch<T>(
  fetchFn: () => Promise<T>,
  deps: readonly unknown[] = []
): SimulatedFetchResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  const fetchFnRef = useRef(fetchFn);
  fetchFnRef.current = fetchFn;

  const refetch = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isActive = true;
    setLoading(true);
    setError(null);

    fetchFnRef
      .current()
      .then((result) => {
        if (!isActive) return;
        setData(result);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        const message = err instanceof Error ? err.message : 'Failed to load data.';
        setError(message);
        setLoading(false);
      });

    return () => {
      isActive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken, ...deps]);

  return { data, loading, error, refetch };
}
