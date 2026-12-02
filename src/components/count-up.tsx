'use client';

import { useEffect, useRef } from 'react';

/**
 * Counts from 0 up to `value` the first time it scrolls into view.
 * Writes the text directly (no re-render per frame). Screen readers get the
 * final value via aria-label; reduced-motion users see it immediately.
 */
export function CountUp({ value, suffix = '', duration = 900, className }: { value: number; suffix?: string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = (n: number) => {
      el.textContent = `${Math.round(n).toLocaleString()}${suffix}`;
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || value === 0) {
      show(value);
      return;
    }

    let frame = 0;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        show(value * (1 - Math.pow(1 - t, 3))); // ease-out cubic
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, suffix, duration]);

  return (
    <span ref={ref} aria-label={`${value.toLocaleString()}${suffix}`} className={className}>
      {`0${suffix}`}
    </span>
  );
}
