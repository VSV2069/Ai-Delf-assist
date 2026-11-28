import { cn } from "@/lib/utils/cn";

interface LogoMarkProps {
  className?: string;
}

/**
 * Brand mark: a speech bubble carrying an acute accent (the "é" of
 * "parlez français") — conversation first, French at its heart.
 */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M11.5 8.5h9.5a3.5 3.5 0 0 1 3.5 3.5v5.5a3.5 3.5 0 0 1-3.5 3.5h-6l-4 3.25v-3.4a3.5 3.5 0 0 1-3-3.35V12a3.5 3.5 0 0 1 3.5-3.5z"
        className="fill-primary-foreground"
      />
      <path
        d="M14.8 17l3-4.2"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="stroke-brand"
        fill="none"
      />
    </svg>
  );
}

interface LogoProps {
  className?: string;
  /** Hide the wordmark on very small layouts. */
  compact?: boolean;
}

export function Logo({ className, compact = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {compact ? (
        <span className="sr-only">DELF AI Examiner</span>
      ) : (
        <span className="text-[0.95rem] leading-none tracking-tight whitespace-nowrap">
          <span className="font-display font-semibold">DELF</span>
          <span className="ml-1 font-medium text-muted-foreground">AI Examiner</span>
        </span>
      )}
    </span>
  );
}
