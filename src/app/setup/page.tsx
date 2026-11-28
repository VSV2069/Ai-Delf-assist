import { CircleCheck, CircleDashed, Palette } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { getIntegrationStatuses } from "@/lib/env/integrations";
import { getServerEnv } from "@/lib/env/server";

export const metadata: Metadata = {
  title: "Setup status",
  robots: { index: false, follow: false },
};

/**
 * Internal setup page: which external providers this deployment can use.
 * Shows variable names only, never values. Development/preview only.
 */
export default function SetupPage() {
  if (process.env.NODE_ENV === "production" && getServerEnv().ENABLE_INTERNAL_TOOLS !== "true") {
    notFound();
  }
  const integrations = getIntegrationStatuses();

  return (
    <main className="container-page flex flex-1 flex-col py-8 sm:py-10">
      <header className="flex items-center justify-between">
        <Link href="/" className="rounded-md">
          <Logo />
        </Link>
        <Badge variant="outline">Internal · Setup</Badge>
      </header>

      <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
        <div className="space-y-7">
          <h1 className="font-display text-display-xl text-balance">Environment setup</h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">
            Fill the missing variables in <span className="font-mono text-base">.env.local</span>{" "}
            (see <span className="font-mono text-base">.env.example</span>) to unlock each part of{" "}
            {siteConfig.name}. Values are never displayed here.
          </p>
          <Button asChild size="lg" variant="outline">
            <Link href="/design-system">
              <Palette /> View the design system
            </Link>
          </Button>
        </div>

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle>Integrations</CardTitle>
            <CardDescription>
              External providers this environment can reach. Missing providers are reported
              honestly, never simulated.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {integrations.map((integration) => (
                <li
                  key={integration.id}
                  className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                >
                  {integration.state === "configured" ? (
                    <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  ) : (
                    <CircleDashed
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium">
                      {integration.label}
                      <span className="sr-only">
                        {integration.state === "configured" ? " — configured" : " — not configured"}
                      </span>
                    </p>
                    {integration.state === "missing" ? (
                      <p className="text-xs text-muted-foreground">
                        Set <span className="font-mono">{integration.missing.join(", ")}</span>.{" "}
                        {integration.fallback}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
