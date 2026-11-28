import { ScrollText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { listAdminAudit, requireAdmin } from "@/server/admin";

export const metadata: Metadata = { title: "Audit log" };

const ACTION_LABEL: Record<
  string,
  { label: string; variant: "secondary" | "warning" | "success" | "destructive" | "info" }
> = {
  user_viewed: { label: "Viewed user", variant: "secondary" },
  user_blocked: { label: "Blocked user", variant: "warning" },
  user_unblocked: { label: "Unblocked user", variant: "success" },
  user_deleted: { label: "Deleted user", variant: "destructive" },
  material_published: { label: "Published", variant: "success" },
  material_unpublished: { label: "Unpublished", variant: "warning" },
};

async function AuditList() {
  await requireAdmin("/admin/audit");
  let entries;
  try {
    entries = await listAdminAudit(100);
  } catch {
    return <ErrorState description="The audit log could not be loaded." />;
  }
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={ScrollText}
        title="No admin actions yet"
        description="Every admin action will be listed here."
      />
    );
  }

  return (
    <ol className="divide-y overflow-hidden rounded-2xl border bg-card shadow-soft">
      {entries.map((entry) => {
        const meta = ACTION_LABEL[entry.action] ?? {
          label: entry.action,
          variant: "info" as const,
        };
        return (
          <li
            key={entry.id}
            className="flex flex-col gap-1.5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={meta.variant}>{meta.label}</Badge>
              <span className="text-muted-foreground">
                by {entry.actor_email ?? "deleted admin"}
              </span>
              {entry.target_user_id ? (
                entry.target_email ? (
                  <Link
                    href={`/admin/users/${entry.target_user_id}`}
                    className="font-medium hover:underline"
                  >
                    {entry.target_email}
                  </Link>
                ) : (
                  <span className="font-mono text-xs text-muted-foreground">
                    deleted account {entry.target_user_id.slice(0, 8)}
                  </span>
                )
              ) : null}
              {entry.target_material_title ? (
                <span className="font-medium" lang="fr">
                  {entry.target_material_title}
                </span>
              ) : null}
            </div>
            <time
              dateTime={entry.created_at}
              className="tabular font-mono text-xs text-muted-foreground"
            >
              {new Date(entry.created_at).toISOString().replace("T", " ").slice(0, 19)} UTC
            </time>
          </li>
        );
      })}
    </ol>
  );
}

export default function AdminAuditPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-display-lg">Audit log</h1>
        <p className="text-sm text-muted-foreground">The latest 100 admin actions, newest first.</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <AuditList />
      </Suspense>
    </div>
  );
}
