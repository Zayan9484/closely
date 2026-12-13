"use client";

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "Just now", "5 minutes ago", "yesterday"… */
export function relativeTime(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  if (Math.abs(seconds) < 45) return "Just now";
  const fmt = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size || unit === "minute") {
      const text = fmt.format(Math.round(seconds / size), unit);
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
  }
  return "Just now";
}

/** A relative time with the exact time on hover. */
export function RelativeTime({ iso, title }: { iso: string; title: string }) {
  return (
    // Rendered on the server at request time; the client may differ by a few seconds.
    <time dateTime={iso} title={title} suppressHydrationWarning>
      {relativeTime(iso)}
    </time>
  );
}
