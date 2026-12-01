import { portraitRigSchema, type PortraitRig } from "./portrait-rig";

/** Where `npm run avatar:landmarks` puts the teacher's rig (next to the portrait). */
export const TEACHER_RIG_URL = "/avatar/camille.json";

/**
 * The teacher's portrait rig, fetched only when the portrait teacher is shown
 * and validated like any input. Rejects if it is missing (the classroom then
 * falls back to the 3D teacher).
 */
export async function loadTeacherRig(fetcher: typeof fetch = fetch): Promise<PortraitRig> {
  const response = await fetcher(TEACHER_RIG_URL);
  if (!response.ok) throw new Error("portrait rig unavailable");
  return portraitRigSchema.parse(await response.json());
}
