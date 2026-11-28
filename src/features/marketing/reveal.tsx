import type * as React from "react";

import { cn } from "@/lib/utils/cn";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Stagger offset (seconds-like units mapped to a scroll range offset). */
  delay?: number;
  as?: "div" | "li";
}

/**
 * Subtle fade-and-rise as the element scrolls into view, implemented with
 * CSS scroll-driven animations (see `.reveal` in globals.css): no JavaScript,
 * no hydration differences, content visible when unsupported or when the user
 * prefers reduced motion.
 */
export function Reveal({ children, className, delay = 0, as: Component = "div" }: RevealProps) {
  return (
    <Component
      className={cn("reveal", className)}
      style={{ "--reveal-offset": `${Math.round(delay * 60)}%` } as React.CSSProperties}
    >
      {children}
    </Component>
  );
}
