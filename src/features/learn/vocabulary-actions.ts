"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { SRS_GRADES } from "@/domain/srs";
import { failure, type ActionResult } from "@/lib/actions/result";
import { requireOnboardedLearner } from "@/server/learner";
import { reviewCard } from "@/server/vocabulary";

const inputSchema = z.object({ itemId: z.uuid(), grade: z.enum(SRS_GRADES) });

/** Records a flashcard review (learner-owned progress, under RLS). */
export async function reviewCardAction(
  itemId: string,
  grade: (typeof SRS_GRADES)[number],
): Promise<ActionResult<{ dueAt: string }>> {
  const { user } = await requireOnboardedLearner("/learn/vocabulary");
  const parsed = inputSchema.safeParse({ itemId, grade });
  if (!parsed.success) return { ok: false, message: "This review couldn’t be saved." };
  try {
    const result = await reviewCard(user, parsed.data.itemId, parsed.data.grade);
    refresh();
    return { ok: true, data: { dueAt: result.dueAt } };
  } catch (error) {
    return failure("Your review couldn’t be saved. Please try again.", "learn:review-card", error);
  }
}
