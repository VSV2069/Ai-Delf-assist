"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

import { deleteAccountAction, deleteLearningDataAction, updateDisplayNameAction } from "./actions";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";

interface AccountSectionProps {
  displayName: string;
  email: string | null;
  accountDeletionAvailable: boolean;
}

export function AccountSection({
  displayName,
  email,
  accountDeletionAvailable,
}: AccountSectionProps) {
  const [name, setName] = useState(displayName);
  const [nameError, setNameError] = useState<string[] | undefined>();
  const [pending, startTransition] = useTransition();

  const saveName = () => {
    startTransition(async () => {
      const result = await updateDisplayNameAction(name);
      if (result.ok) {
        setNameError(undefined);
        toast.success("Name updated");
      } else {
        setNameError([result.message]);
      }
    });
  };

  return (
    <>
      <Card id="account">
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>How your teacher addresses you.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <FormField id="account-name" label="Name" errors={nameError}>
            {(control) => (
              <Input
                {...control}
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="given-name"
              />
            )}
          </FormField>
          <FormField
            id="account-email"
            label="Email"
            hint="Used to sign in. It can’t be changed here yet."
          >
            {(control) => <Input {...control} value={email ?? ""} readOnly disabled />}
          </FormField>
        </CardContent>
        <CardFooter className="justify-end border-t">
          <Button onClick={saveName} loading={pending} disabled={name.trim() === displayName}>
            Save name
          </Button>
        </CardFooter>
      </Card>

      <Card id="data" className="border-destructive/25">
        <CardHeader>
          <CardTitle>Your data</CardTitle>
          <CardDescription>Permanent actions. They cannot be undone.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-medium">Delete my learning data</p>
              <p className="text-sm text-pretty text-muted-foreground">
                Removes all sessions, transcripts, reports, detected mistakes, exam simulations and
                vocabulary progress. Your account and learning profile stay.
              </p>
            </div>
            <ConfirmDeleteDialog
              triggerLabel="Delete learning data"
              title="Delete all your learning data?"
              description={
                <p>
                  Every session, transcript, report and exam simulation will be erased permanently.
                </p>
              }
              confirmLabel="Delete learning data"
              onConfirm={deleteLearningDataAction}
              onDone={(result) => {
                if (result.ok) toast.success("Your learning data was deleted");
              }}
            />
          </div>
          <Separator />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-medium">Delete my account</p>
              <p className="text-sm text-pretty text-muted-foreground">
                {accountDeletionAvailable
                  ? "Deletes your account and everything linked to it, then signs you out."
                  : "Not available on this deployment yet: the server is missing SUPABASE_SECRET_KEY. You can still delete your learning data."}
              </p>
            </div>
            <ConfirmDeleteDialog
              triggerLabel="Delete account"
              title="Delete your account?"
              description={
                <>
                  <p>Your profile, preferences and all learning data will be erased permanently.</p>
                  <p>You will be signed out immediately.</p>
                </>
              }
              confirmLabel="Delete my account"
              onConfirm={deleteAccountAction}
              disabled={!accountDeletionAvailable}
            />
          </div>
        </CardContent>
      </Card>
    </>
  );
}
