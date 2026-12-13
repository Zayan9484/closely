"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A stat whose number counts up the first time it scrolls into view.
 * Renders the final value on the server and when motion is reduced, so the
 * number is always right without JavaScript.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const match = /^(\D*)(\d+)(.*)$/.exec(value);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || !match || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [, prefix, digits, suffix] = match;
    const target = Number(digits);
    let frame = 0;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / 1200);
          const eased = 1 - Math.pow(1 - t, 3);
          setShown(`${prefix}${Math.round(target * eased)}${suffix}`);
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.6 }
    );

    // Only animate numbers that start off screen; one already in view stays put.
    const rect = el.getBoundingClientRect();
    if (rect.top > window.innerHeight) {
      setShown(`${prefix}0${suffix}`);
      io.observe(el);
    }
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per value
  }, [value]);

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
