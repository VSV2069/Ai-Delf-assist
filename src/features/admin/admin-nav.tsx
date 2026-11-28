"use client";

import { BookOpen, LayoutGrid, ScrollText, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";

const ITEMS = [
  { label: "Overview", href: "/admin", icon: LayoutGrid, exact: true },
  { label: "Users", href: "/admin/users", icon: Users, exact: false },
  { label: "Content", href: "/admin/content", icon: BookOpen, exact: false },
  { label: "Audit log", href: "/admin/audit", icon: ScrollText, exact: false },
] as const;

/** Uses the URL, so render it inside <Suspense> (dynamic routes). */
export function AdminNav() {
  return <AdminNavLinks pathname={usePathname()} />;
}

/** Presentational list; `pathname: null` renders without an active item (Suspense fallback). */
export function AdminNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.map((item) => {
        const active =
          pathname !== null &&
          (item.exact ? pathname === item.href : pathname.startsWith(item.href));
        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                active
                  ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon className="size-4" aria-hidden="true" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
