"use client";

import { CircleAlert } from "lucide-react";
import { useId, useState, useTransition } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DELETE_CONFIRMATION } from "@/domain/preferences";

type ConfirmResult = { ok: true } | { ok: false; message: string };

interface ConfirmDeleteDialogProps {
  triggerLabel: string;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  onConfirm: (confirmation: string) => Promise<ConfirmResult | undefined>;
  onDone?: (result: ConfirmResult) => void;
  disabled?: boolean;
}

/** Destructive confirmation that requires typing DELETE. */
export function ConfirmDeleteDialog({
  triggerLabel,
  title,
  description,
  confirmLabel,
  onConfirm,
  onDone,
  disabled,
}: ConfirmDeleteDialogProps) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = useId();

  const confirm = () => {
    setError(null);
    startTransition(async () => {
      const result = await onConfirm(typed);
      if (!result) return; // redirected
      if (result.ok) {
        setOpen(false);
        setTyped("");
      } else {
        setError(result.message);
      }
      onDone?.(result);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setTyped("");
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="border-destructive/40 text-destructive hover:bg-destructive-soft"
          disabled={disabled}
        >
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-2">{description}</div>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor={inputId}>
            Type <span className="font-mono">{DELETE_CONFIRMATION}</span> to confirm
          </Label>
          <Input
            id={inputId}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </div>
        {error ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription className="text-foreground">{error}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={pending}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            onClick={confirm}
            disabled={typed !== DELETE_CONFIRMATION}
            loading={pending}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
