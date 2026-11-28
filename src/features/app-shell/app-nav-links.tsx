"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";

import { APP_NAV } from "./nav";

interface AppNavLinksProps {
  orientation?: "vertical" | "horizontal";
}

/** Uses the URL, so render it inside <Suspense> (required on dynamic routes). */
export function AppNavLinks(props: AppNavLinksProps) {
  return <AppNavList {...props} pathname={usePathname()} />;
}

/** Presentational list; `pathname: null` renders without an active item (Suspense fallback). */
export function AppNavList({
  orientation = "vertical",
  pathname,
}: AppNavLinksProps & { pathname: string | null }) {
  return (
    <ul className={cn("flex gap-1", orientation === "vertical" ? "flex-col" : "flex-row")}>
      {APP_NAV.map((item) => {
        const active =
          pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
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
