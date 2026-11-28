import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <main className="container-page flex flex-1 flex-col py-8">
      <Link href="/" className="w-fit rounded-md">
        <Logo />
      </Link>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-24 text-center">
        <p className="font-display text-xl text-brand italic" lang="fr">
          « Pardon, je n’ai pas compris… »
        </p>
        <h1 className="font-display text-display-xl text-balance">This page doesn’t exist.</h1>
        <p className="max-w-md text-pretty text-muted-foreground">
          The link may be broken or the page may have moved. Let’s get you back to class.
        </p>
        <Button asChild size="lg">
          <Link href="/">
            <ArrowLeft /> Back to the homepage
          </Link>
        </Button>
      </div>
    </main>
  );
}
