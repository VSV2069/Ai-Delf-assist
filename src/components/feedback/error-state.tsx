import { CircleAlert } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils/cn";

interface ErrorStateProps {
  title?: string;
  /** User-safe message. Never pass raw error messages or stack traces. */
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this right now. Please try again in a moment.",
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-2xl border border-destructive/20 bg-destructive-soft/50 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-xl bg-destructive-soft">
        <CircleAlert className="size-5 text-destructive" aria-hidden="true" />
      </div>
      <div className="max-w-sm space-y-1.5">
        <h3 className="text-base font-semibold tracking-tight">{title}</h3>
        <p className="text-sm text-pretty text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
