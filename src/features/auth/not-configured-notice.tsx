import { Settings2 } from "lucide-react";
import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/** Shown instead of auth forms when Supabase credentials are missing. Never a fake form. */
export function NotConfiguredNotice() {
  return (
    <div className="space-y-5">
      <Alert variant="warning">
        <Settings2 />
        <AlertTitle>Accounts aren’t available on this deployment yet</AlertTitle>
        <AlertDescription>
          <p>
            No Supabase project is configured. Set{" "}
            <span className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</span> and{" "}
            <span className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</span> to
            enable sign-up and sign-in.
          </p>
        </AlertDescription>
      </Alert>
      <Button asChild variant="outline" className="w-full">
        <Link href="/">Back to the homepage</Link>
      </Button>
    </div>
  );
}
