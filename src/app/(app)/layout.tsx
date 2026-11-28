import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { AppNavLinks, AppNavList } from "@/features/app-shell/app-nav-links";
import { UserMenu, UserMenuSkeleton } from "@/features/app-shell/user-menu";

/**
 * Authenticated shell. The chrome is static; anything that reads the session
 * streams in behind Suspense. Pages still verify the user themselves (layouts
 * do not re-render on navigation, so they are not an authorization boundary).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 bg-surface-sunken/60">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-surface-sunken px-4 py-5 lg:flex">
        <Link href="/dashboard" className="w-fit rounded-md px-2">
          <Logo />
        </Link>
        <nav aria-label="App" className="mt-8 flex-1">
          <Suspense fallback={<AppNavList pathname={null} />}>
            <AppNavLinks />
          </Suspense>
        </nav>
        <Suspense fallback={<UserMenuSkeleton />}>
          <UserMenu />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/85 px-4 backdrop-blur-md lg:hidden">
          <Link href="/dashboard" className="rounded-md">
            <Logo />
          </Link>
          <Suspense fallback={<UserMenuSkeleton compact />}>
            <UserMenu compact />
          </Suspense>
        </header>
        <nav aria-label="App" className="border-b bg-background px-4 py-2 lg:hidden">
          <Suspense fallback={<AppNavList orientation="horizontal" pathname={null} />}>
            <AppNavLinks orientation="horizontal" />
          </Suspense>
        </nav>
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
