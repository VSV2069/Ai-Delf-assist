import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Suspense } from "react";

import { AdminNav, AdminNavLinks } from "@/features/admin/admin-nav";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · DELF AI Examiner" },
  robots: { index: false, follow: false },
};

/**
 * Admin shell (static chrome only). The proxy answers 404 to non-admins and
 * every page verifies the role again with requireAdmin().
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-surface-sunken/60 lg:flex-row">
      <aside className="border-b bg-surface-sunken px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0 lg:py-5">
        <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start">
          <Link href="/admin" className="rounded-md px-2">
            <Logo />
          </Link>
          <Badge variant="brand" className="gap-1 lg:ml-2">
            <ShieldCheck aria-hidden="true" /> Admin
          </Badge>
        </div>
        <nav aria-label="Admin" className="mt-4 lg:mt-8">
          <Suspense fallback={<AdminNavLinks pathname={null} />}>
            <AdminNav />
          </Suspense>
        </nav>
        <Link
          href="/dashboard"
          className="mt-4 hidden items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground lg:absolute lg:bottom-5 lg:mt-auto lg:flex"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to the app
        </Link>
      </aside>
      <main id="main" className="min-w-0 flex-1">
        <div className="container-page py-8 sm:py-10">{children}</div>
      </main>
    </div>
  );
}
