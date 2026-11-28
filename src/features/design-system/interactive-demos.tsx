"use client";

import { Mic } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function InteractiveDemos() {
  const [saving, setSaving] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="outline"
        onClick={() =>
          toast.success("Session saved", {
            description: "Your transcript and report are in your history.",
          })
        }
      >
        Success toast
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.error("Microphone unavailable", {
            description: "Allow microphone access in your browser settings to speak.",
          })
        }
      >
        Error toast
      </Button>
      <Button
        variant="outline"
        loading={saving}
        onClick={() => {
          setSaving(true);
          window.setTimeout(() => setSaving(false), 1500);
        }}
      >
        Loading button
      </Button>

      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary">Open dialog</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>End this session?</DialogTitle>
            <DialogDescription>
              Your teacher will stop listening and we will prepare your learning report.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Keep talking</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button variant="destructive">End session</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Microphone">
            <Mic />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Mute microphone (M)</TooltipContent>
      </Tooltip>
    </div>
  );
}
