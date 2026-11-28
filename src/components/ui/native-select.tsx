import { ChevronDown } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils/cn";

/** Styled native <select>: best keyboard, screen-reader and mobile behaviour. */
export function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="native-select"
        className={cn(
          "h-10 w-full cursor-pointer appearance-none rounded-lg border border-input bg-card py-2 pr-9 pl-3 text-[0.9375rem] shadow-xs transition-[color,box-shadow,border-color] outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}
