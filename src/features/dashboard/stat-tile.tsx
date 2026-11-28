import type { LucideIcon } from "lucide-react";
import type * as React from "react";

export function StatTile({
  icon: Icon,
  label,
  value,
  caption,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  caption?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <dt className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4 text-brand" aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-3 space-y-1">
        <span className="tabular block text-2xl font-semibold tracking-tight">{value}</span>
        {caption ? <span className="block text-xs text-muted-foreground">{caption}</span> : null}
      </dd>
    </div>
  );
}
