import { useEffect, useRef, useState } from 'react';

interface RoughAnnotationProps {
  children: React.ReactNode;
  variant?: 'underline' | 'bracket';
  color?: string;
}

/**
 * Hand-drawn editorial ink annotation (inspired by Rough Notation / uncommon-web-catalog).
 * Deterministic SVG path with stroke-dashoffset draw-in on viewport entry.
 */
export function RoughAnnotation({
  children,
  variant = 'underline',
  color = 'var(--mh-brass)',
}: RoughAnnotationProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDrawn(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className={`mh-rough-wrap ${drawn ? 'is-drawn' : ''}`}>
      <span className="mh-rough-text">{children}</span>
      {variant === 'underline' ? (
        <svg
          className="mh-rough-svg"
          viewBox="0 0 200 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 2 9 C 48 6.5, 112 10.5, 198 7.2"
            fill="none"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
            pathLength={1}
          />
          <path
            d="M 6 10.8 C 68 8.8, 134 11.4, 195 9.2"
            fill="none"
            stroke={color}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.65"
            pathLength={1}
          />
        </svg>
      ) : (
        <svg
          className="mh-rough-bracket"
          viewBox="0 0 200 40"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 8 3 L 2 4 L 2 36 L 9 37"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={1}
          />
          <path
            d="M 192 3 L 198 4 L 198 36 L 191 37"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={1}
          />
        </svg>
      )}
    </span>
  );
}
