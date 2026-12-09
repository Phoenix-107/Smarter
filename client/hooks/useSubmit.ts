import { useCallback, useState } from 'react';

/** Wraps an async action with busy + error + success-message state for forms. */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<void>, successMessage?: string) => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await action();
      if (successMessage) setSuccess(successMessage);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const fail = useCallback((message: string) => {
    setSuccess(null);
    setError(message);
  }, []);

  return { busy, error, success, run, fail };
}
