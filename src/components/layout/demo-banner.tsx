import { isDemoMode } from "@/lib/env/public";

/** Shown on every page in local demo mode so sample data is never mistaken for real data. */
export function DemoBanner() {
  if (!isDemoMode) return null;
  return (
    <div
      role="note"
      aria-label="Demo mode"
      className="border-b border-warning/30 bg-warning-soft px-4 py-2 text-center text-sm text-warning-foreground dark:text-warning"
    >
      <strong className="font-semibold">Demo mode</strong> — local test stand-in. The account,
      history and AI replies are simulated sample data, not real results. The live teacher needs a
      Gemini or OpenAI key.
    </div>
  );
}
