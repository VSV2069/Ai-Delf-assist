"use client";

import { Ban, CircleAlert, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/features/settings/confirm-delete-dialog";

import { deleteUserAction, setUserBlockedAction } from "./actions";

interface UserActionsProps {
  userId: string;
  email: string | null;
  blocked: boolean;
  isSelf: boolean;
  writeActionsAvailable: boolean;
}

export function UserActions({
  userId,
  email,
  blocked,
  isSelf,
  writeActionsAvailable,
}: UserActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (isSelf) {
    return (
      <p className="text-sm text-muted-foreground">
        This is your own account. Manage it from Settings.
      </p>
    );
  }

  const toggleBlock = () => {
    setError(null);
    startTransition(async () => {
      const result = await setUserBlockedAction(userId, !blocked);
      if (result.ok) {
        toast.success(blocked ? "Account unblocked" : "Account blocked", {
          description: email ?? undefined,
        });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  };

  return (
    <div className="space-y-4">
      {writeActionsAvailable ? null : (
        <Alert variant="warning">
          <CircleAlert />
          <AlertDescription className="text-foreground">
            Blocking and deleting need{" "}
            <span className="font-mono text-xs">SUPABASE_SECRET_KEY</span> on the server.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          onClick={toggleBlock}
          loading={pending}
          disabled={!writeActionsAvailable}
        >
          {pending ? null : blocked ? <ShieldCheck /> : <Ban />}
          {blocked ? "Unblock account" : "Block account"}
        </Button>
        <ConfirmDeleteDialog
          triggerLabel="Delete account"
          title={`Delete ${email ?? "this account"}?`}
          description={
            <>
              <p>The account and all of its learning data will be erased permanently.</p>
              <p>This is recorded in the audit log.</p>
            </>
          }
          confirmLabel="Delete account"
          disabled={!writeActionsAvailable}
          onConfirm={(confirmation) => deleteUserAction(userId, confirmation)}
          onDone={(result) => {
            if (result.ok) {
              toast.success("Account deleted");
              router.push("/admin/users");
            }
          }}
        />
      </div>
      {error ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription className="text-foreground">{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
