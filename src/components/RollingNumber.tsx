import { useEffect, useRef, useState } from 'react';

interface RollingNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Lightweight tabular-nums rolling counter (inspired by NumberFlow / uncommon-web-catalog).
 * Uses strong ease-out cubic curve and respects prefers-reduced-motion.
 */
export function RollingNumber({
  value,
  decimals = 2,
  suffix = '',
  durationMs = 260,
  className = '',
}: RollingNumberProps) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || Math.abs(fromRef.current - value) < 0.001) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }

    const startVal = fromRef.current;
    const delta = value - startVal;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      // Strong ease-out cubic: 1 - (1 - p)^3
      const eased = 1 - Math.pow(1 - p, 3);
      const current = startVal + delta * eased;
      setDisplay(current);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      fromRef.current = value;
    };
  }, [value, durationMs]);

  const formatted =
    decimals === 0 ? Math.round(display).toLocaleString('en-US') : display.toFixed(decimals);

  return (
    <span className={`mh-tabular ${className}`}>
      {formatted}
      {suffix}
    </span>
  );
}
