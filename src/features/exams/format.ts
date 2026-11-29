/** "5–7 min", "≈ 2 min", "1 min 30" — for exam timings in the UI. */
export function formatMinutes(value: number): string {
  const whole = Math.floor(value);
  const seconds = Math.round((value - whole) * 60);
  if (seconds === 0) return `${whole} min`;
  return whole === 0 ? `${seconds} s` : `${whole} min ${String(seconds).padStart(2, "0")}`;
}

export function formatMinuteRange(range: { min: number; max: number }): string {
  if (range.min === range.max) return `≈ ${formatMinutes(range.min)}`;
  if (Number.isInteger(range.min) && Number.isInteger(range.max))
    return `${range.min}–${range.max} min`;
  return `${formatMinutes(range.min)} – ${formatMinutes(range.max)}`;
}
