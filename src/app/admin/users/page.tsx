import { ChevronLeft, ChevronRight, Search, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ADMIN_PAGE_SIZE,
  ADMIN_USER_FILTER_LABELS,
  ADMIN_USER_FILTERS,
  adminUsersHref,
  isBlocked,
  parseAdminUserQuery,
  type AdminUserRow,
} from "@/domain/admin";
import { formatSessionDate } from "@/lib/utils/format";
import { listAdminUsers, requireAdmin } from "@/server/admin";

export const metadata: Metadata = { title: "Users" };

function StatusBadges({ user }: { user: AdminUserRow }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {user.is_admin ? <Badge variant="brand">Admin</Badge> : null}
      {isBlocked(user.banned_until) ? <Badge variant="destructive">Blocked</Badge> : null}
      {user.email_confirmed_at ? null : <Badge variant="warning">Unconfirmed</Badge>}
      {user.onboarding_completed_at ? (
        <Badge variant="success">Onboarded</Badge>
      ) : (
        <Badge variant="secondary">Not onboarded</Badge>
      )}
    </div>
  );
}

async function UsersContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/users">["searchParams"];
}) {
  await requireAdmin("/admin/users");
  const query = parseAdminUserQuery(await searchParams);

  let result;
  try {
    result = await listAdminUsers(query);
  } catch {
    return <ErrorState description="Users could not be loaded. Try again in a moment." />;
  }
  const { rows, total } = result;
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const from = total === 0 ? 0 : (query.page - 1) * ADMIN_PAGE_SIZE + 1;
  const to = Math.min(total, query.page * ADMIN_PAGE_SIZE);

  return (
    <div className="space-y-5">
      <form
        action="/admin/users"
        method="get"
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        role="search"
      >
        <div className="flex-1 space-y-1.5">
          <label htmlFor="user-search" className="text-sm font-medium">
            Search
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="user-search"
              name="q"
              defaultValue={query.q}
              placeholder="Email or name"
              className="pl-9"
            />
          </div>
        </div>
        <div className="space-y-1.5 sm:w-56">
          <label htmlFor="user-filter" className="text-sm font-medium">
            Show
          </label>
          <NativeSelect id="user-filter" name="filter" defaultValue={query.filter}>
            {ADMIN_USER_FILTERS.map((filter) => (
              <option key={filter} value={filter}>
                {ADMIN_USER_FILTER_LABELS[filter]}
              </option>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit">Apply</Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={query.q || query.filter !== "all" ? "No users match" : "No users yet"}
          description={
            query.q || query.filter !== "all"
              ? "Try a different search or filter."
              : "Registrations will appear here as soon as people sign up."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">Registered users</caption>
              <thead className="border-b bg-surface-sunken text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    User
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Signed up
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Last sign-in
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Level
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Sessions
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((user) => (
                  <tr key={user.id} className="transition-colors hover:bg-muted/50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/users/${user.id}`}
                        className="font-medium hover:text-brand hover:underline"
                      >
                        {user.display_name ?? "—"}
                      </Link>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </td>
                    <td className="tabular px-4 py-3">{formatSessionDate(user.created_at)}</td>
                    <td className="tabular px-4 py-3">
                      {user.last_sign_in_at ? formatSessionDate(user.last_sign_in_at) : "Never"}
                    </td>
                    <td className="px-4 py-3">
                      {user.current_level
                        ? `${user.current_level} → ${user.target_level ?? "?"}`
                        : "—"}
                    </td>
                    <td className="tabular px-4 py-3">{user.session_count}</td>
                    <td className="px-4 py-3">
                      <StatusBadges user={user} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm">
            <span className="tabular text-muted-foreground">
              {from}–{to} of {total}
            </span>
            <div className="flex gap-2">
              {query.page > 1 ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={adminUsersHref({ ...query, page: query.page - 1 })}>
                    <ChevronLeft /> Previous
                  </Link>
                </Button>
              ) : null}
              {query.page < pages ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={adminUsersHref({ ...query, page: query.page + 1 })}>
                    Next <ChevronRight />
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-display-lg">Users</h1>
        <p className="text-sm text-muted-foreground">
          Account metadata only. Conversation transcripts are never shown here.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <UsersContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
