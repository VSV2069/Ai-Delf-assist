import { cn } from "@/lib/utils/cn";

interface TeacherPortraitProps {
  /** Animated voice rings while the teacher is speaking. */
  speaking?: boolean;
  size?: "md" | "lg";
  className?: string;
}

/**
 * Illustrated teacher identity used in previews and as the fallback avatar
 * frame. It is deliberately stylised (monogram, not a face) so it can never
 * be mistaken for a realistic video avatar.
 */
export function TeacherPortrait({
  speaking = false,
  size = "lg",
  className,
}: TeacherPortraitProps) {
  const dimension = size === "lg" ? "size-28 sm:size-36" : "size-20";

  return (
    <div
      className={cn("relative flex items-center justify-center", className)}
      data-speaking={speaking}
    >
      {speaking ? (
        <>
          <span
            aria-hidden="true"
            className={cn("absolute animate-pulse-ring rounded-full bg-brand/30", dimension)}
          />
          <span
            aria-hidden="true"
            className={cn(
              "absolute animate-pulse-ring rounded-full bg-brand/20 [animation-delay:0.8s]",
              dimension,
            )}
          />
        </>
      ) : null}
      <div
        className={cn(
          "relative flex items-center justify-center rounded-full shadow-floating ring-1 ring-white/15",
          "bg-[radial-gradient(120%_120%_at_30%_20%,var(--brand)_0%,oklch(0.35_0.12_275)_55%,oklch(0.22_0.06_264)_100%)]",
          dimension,
        )}
      >
        <span
          className={cn(
            "font-display font-medium text-white/95 select-none",
            size === "lg" ? "text-5xl sm:text-6xl" : "text-4xl",
          )}
          aria-hidden="true"
        >
          C
        </span>
      </div>
    </div>
  );
}
