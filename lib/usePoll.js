import { useState, useEffect, useCallback } from 'react';
export function usePoll(fn, ms = 4000) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const value = await fn();
      setD(value);
      setError('');
      return value;
    } catch (e) {
      setError(e?.message || 'Could not load this information. Please try again.');
      return null;
    }
  }, [fn]);
  useEffect(() => { load(); const t = setInterval(load, ms); return () => clearInterval(t); }, [load, ms]);
  return [d, load, error];
}
