import { Skeleton } from "@/components/ui/skeleton";
import { getIsAdmin } from "@/server/admin";
import { requireUser } from "@/server/auth/session";
import { getProfile } from "@/server/profiles";

import { UserMenuClient } from "./user-menu-client";

/** Streams in behind a Suspense boundary (reads the session). */
export async function UserMenu({ compact = false }: { compact?: boolean }) {
  const user = await requireUser();
  const [profile, isAdmin] = await Promise.all([getProfile(user), getIsAdmin()]);
  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "Learner";
  return <UserMenuClient name={name} email={user.email} compact={compact} isAdmin={isAdmin} />;
}

export function UserMenuSkeleton({ compact = false }: { compact?: boolean }) {
  return compact ? (
    <Skeleton className="size-9 rounded-full" />
  ) : (
    <div className="flex items-center gap-3 p-2">
      <Skeleton className="size-9 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );
}
