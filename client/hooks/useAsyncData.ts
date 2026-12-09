import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/** Loads data on screen focus, exposes pull-to-refresh state, and lets screens patch data locally. */
export function useAsyncData<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const load = useCallback(async (mode: 'focus' | 'pull') => {
    if (mode === 'pull') setRefreshing(true);
    try {
      setData(await loaderRef.current());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load('focus');
    }, [load])
  );

  return { data, setData, loading, refreshing, error, refresh: () => load('pull'), reload: () => load('focus') };
}
