import { cn } from "@/lib/utils/cn";

import { Spinner } from "../ui/spinner";

interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({ label = "Loading…", className }: LoadingStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-12 text-sm text-muted-foreground",
        className,
      )}
    >
      <Spinner className="size-6 text-brand" label={label} />
      <span aria-hidden="true">{label}</span>
    </div>
  );
}
