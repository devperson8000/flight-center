import { useState, useEffect, useCallback } from 'react';
export function usePoll(fn, ms = 4000) {
  const [d, setD] = useState(null);
  const load = useCallback(() => fn().then(setD).catch(() => {}), [fn]);
  useEffect(() => { load(); const t = setInterval(load, ms); return () => clearInterval(t); }, [load, ms]);
  return [d, load];
}
