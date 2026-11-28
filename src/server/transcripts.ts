import "server-only";

import type { TranscriptBatch, TranscriptBatchResult } from "@/domain/transcripts";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";
import { getPreferences } from "./learner";
import { enforceRateLimit } from "./rate-limit";
import { getOwnSession } from "./sessions";

/**
 * Stores finalised transcript turns for a live (or just-completed) session.
 * Idempotent: rows are keyed by (conversation, provider item id), so retries
 * and re-sent turns update instead of duplicating. When the learner turned
 * transcript storage off, nothing is written (RLS enforces the same rule).
 */
export async function saveTranscriptBatch(
  user: SessionUser,
  sessionId: string,
  batch: TranscriptBatch,
): Promise<TranscriptBatchResult> {
  const session = await getOwnSession(user, sessionId);
  if (session.status !== "active" && session.status !== "completed") {
    throw new ApiError("INVALID_STATE", "This session is not running.", {
      details: { status: session.status },
    });
  }

  const preferences = await getPreferences(user);
  if (!preferences?.store_transcripts) return { storageEnabled: false, stored: 0 };

  const supabase = await createSupabaseServerClient();
  await enforceRateLimit(supabase, "transcriptSync");

  const { data: conversationId, error: conversationError } = await supabase.rpc(
    "ensure_conversation",
    { p_session_id: sessionId },
  );
  if (conversationError) throw conversationError;
  if (!conversationId) throw new ApiError("NOT_FOUND", "Session not found.");

  // The same item twice in one statement is a Postgres error: keep the last.
  const byItem = new Map(batch.messages.map((message) => [message.providerItemId, message]));
  const rows: TablesInsert<"conversation_messages">[] = [...byItem.values()].map((message) => ({
    conversation_id: conversationId,
    user_id: user.id,
    role: message.role,
    content: message.content,
    provider_item_id: message.providerItemId,
    sequence: message.sequence,
    offset_ms: message.offsetMs ?? null,
    duration_ms: message.durationMs ?? null,
    transcription_confidence: message.confidence ?? null,
    low_confidence_spans: message.lowConfidenceSpans ?? null,
  }));

  const { error } = await supabase
    .from("conversation_messages")
    .upsert(rows, { onConflict: "conversation_id,provider_item_id" });
  if (error) throw error;
  return { storageEnabled: true, stored: rows.length };
}
