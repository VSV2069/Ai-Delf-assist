/** "1 h 05 min", "12 min", "0 min" — compact durations for stat tiles. */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.max(0, Math.round(totalSeconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")} min`;
}

/** Like formatDuration, but shows seconds under a minute (short practice). */
export function formatShortDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  return seconds < 60 ? `${seconds} s` : formatDuration(seconds);
}

/** Whole days from today (UTC) until an ISO date; negative when past. */
export function daysUntil(isoDate: string, now: Date = new Date()): number {
  const target = Date.parse(`${isoDate}T00:00:00Z`);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target - today) / 86_400_000);
}

export function formatSessionDate(iso: string, locale = "en-GB"): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}

/**
 * French typography: a narrow no-break space before ? ! : ; and inside « »,
 * so punctuation never wraps onto its own line.
 */
export function frenchTypography(text: string): string {
  return text
    .replace(/ ([?!:;])/g, " $1")
    .replace(/« /g, "« ")
    .replace(/ »/g, " »");
}
