"use client";

import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { useMediaQuery } from "@/lib/hooks/use-media-query";

/**
 * App-wide toast host. Trigger toasts with `import { toast } from "sonner"`.
 * Styled with design tokens so it follows light/dark surfaces.
 * Bottom-right on larger screens, top-center on phones.
 */
export function Toaster(props: ToasterProps) {
  // On phones, bottom toasts cover primary actions; show them at the top instead.
  const isPhone = useMediaQuery("(max-width: 639px)");
  return (
    <Sonner
      position={isPhone ? "top-center" : "bottom-right"}
      closeButton
      icons={{
        success: <CircleCheck className="size-4 text-success" />,
        info: <Info className="size-4 text-info" />,
        warning: <TriangleAlert className="size-4 text-warning" />,
        error: <CircleAlert className="size-4 text-destructive" />,
        loading: <LoaderCircle className="size-4 animate-spin text-muted-foreground" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-xl !border !border-border !bg-popover !text-popover-foreground !shadow-elevated !font-sans",
          description: "!text-muted-foreground",
          actionButton: "!bg-primary !text-primary-foreground",
          cancelButton: "!bg-muted !text-foreground",
        },
      }}
      {...props}
    />
  );
}
