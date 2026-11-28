"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";

import { setMaterialPublishedAction } from "./actions";

export function PublishSwitch({
  materialId,
  title,
  published,
}: {
  materialId: string;
  title: string;
  published: boolean;
}) {
  const [value, setValue] = useState(published);
  const [pending, startTransition] = useTransition();

  return (
    <Switch
      checked={value}
      disabled={pending}
      aria-label={`Published: ${title}`}
      onCheckedChange={(next) => {
        setValue(next);
        startTransition(async () => {
          const result = await setMaterialPublishedAction(materialId, next);
          if (result.ok) {
            toast.success(next ? "Published" : "Unpublished", { description: title });
          } else {
            setValue(!next);
            toast.error(result.message);
          }
        });
      }}
    />
  );
}
