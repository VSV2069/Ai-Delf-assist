/**
 * Avatar abstraction. The conversation engine knows nothing about avatars:
 * the classroom hands the teacher's remote audio stream to whichever
 * renderer is active. Labels are explicit so a stylised or illustrated
 * teacher is never presented as a realistic person.
 */
export type AvatarKind = "three_d" | "illustrated" | "simli";

export const AVATAR_LABELS: Record<AvatarKind, { badge: string; tooltip: string }> = {
  three_d: {
    badge: "Animated 3D teacher",
    tooltip:
      "An animated character drawn in your browser. Camille is an AI voice, not a real person.",
  },
  illustrated: {
    badge: "Illustrated teacher",
    tooltip: "No video avatar is available here. Camille is an AI voice, not a real person.",
  },
  simli: {
    badge: "AI video avatar",
    tooltip: "A realistic AI-generated face (Simli) lip-synced to the AI voice. Not a real person.",
  },
};

/** What the server decided for this deployment (no secrets). */
export interface AvatarConfig {
  /** Preferred renderer; the browser falls back to three_d → illustrated on failure. */
  preferred: AvatarKind;
}
