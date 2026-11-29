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

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export interface StoredTurn {
  role: "learner" | "teacher";
  text: string;
  sequence: number;
  /** Null when the recogniser gave no confidence (learner) or for teacher turns. */
  lowConfidenceSpans: { start: number; end: number }[] | null;
}

/** The session's stored transcript, in order (empty if none or storage off). */
export async function loadStoredTurns(
  supabase: ServerClient,
  sessionId: string,
): Promise<StoredTurn[]> {
  const conversations = await supabase
    .from("conversations")
    .select("id")
    .eq("session_id", sessionId);
  if (conversations.error) throw conversations.error;
  const ids = (conversations.data ?? []).map((row) => row.id);
  if (ids.length === 0) return [];
  const messages = await supabase
    .from("conversation_messages")
    .select("role, content, sequence, low_confidence_spans")
    .in("conversation_id", ids)
    .order("sequence", { ascending: true })
    .limit(1000);
  if (messages.error) throw messages.error;
  return (messages.data ?? [])
    .filter((row) => row.role === "student" || row.role === "teacher")
    .map((row) => ({
      role: row.role === "student" ? ("learner" as const) : ("teacher" as const),
      text: row.content,
      sequence: row.sequence,
      lowConfidenceSpans: Array.isArray(row.low_confidence_spans)
        ? (row.low_confidence_spans as { start: number; end: number }[]).filter(
            (span) => typeof span?.start === "number" && typeof span?.end === "number",
          )
        : null,
    }));
}
