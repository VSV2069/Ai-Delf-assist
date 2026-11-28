"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getSnapshot(): boolean {
  return window.matchMedia(QUERY).matches;
}

/** The server cannot know the preference; assume motion is allowed, then sync. */
function getServerSnapshot(): boolean {
  return false;
}

/**
 * Hydration-safe reduced-motion preference. The server snapshot is used for
 * hydration, so server and client markup always match; React re-renders with
 * the real value immediately afterwards.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
