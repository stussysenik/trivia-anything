import { useEffect, useState } from 'react';

/** Re-renders at `interval` so countdowns and progress bars stay live. */
export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** A clock that follows the server's time offset. */
export function useServerNow(offsetMs: number, intervalMs = 250): number {
  const now = useNow(intervalMs);
  return now + offsetMs;
}
