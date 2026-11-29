import type { EvaluateRequest } from "@/domain/reports";
import type { TranscriptTurn } from "@/lib/realtime/transcript";

export type ReportRequestResult = { ok: true } | { ok: false; message: string };

/**
 * Turns sent once for the report when transcripts are off (never stored).
 * `sequence` is the turn's position in the live transcript, so exam tasks can
 * be told apart.
 */
export function transientTurns(
  turns: readonly TranscriptTurn[],
): NonNullable<EvaluateRequest["turns"]> {
  return turns
    .map((turn, sequence) => ({ turn, sequence }))
    .filter(({ turn }) => turn.status === "final" || turn.status === "interrupted")
    .filter(({ turn }) => turn.text.trim())
    .slice(-400)
    .map(({ turn, sequence }) => ({
      role: turn.role,
      text: turn.text.slice(0, 8000),
      sequence,
      lowConfidenceSpans: turn.confidence?.lowConfidenceSpans.map(({ start, end }) => ({
        start,
        end,
      })),
    }));
}

/**
 * Asks the server to write the learning report. `turns` is passed only when
 * transcripts are off (used once, never stored).
 */
export async function requestReport(
  sessionId: string,
  turns?: EvaluateRequest["turns"],
  fetchImpl: typeof fetch = fetch,
): Promise<ReportRequestResult> {
  try {
    const response = await fetchImpl(`/api/sessions/${sessionId}/evaluate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(turns ? { turns } : {}),
    });
    if (response.ok) return { ok: true };
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string; details?: { missing?: string[] } };
    } | null;
    const missing = body?.error?.details?.missing;
    return {
      ok: false,
      message: missing?.length
        ? `Reports are not configured on this deployment yet (missing ${missing.join(", ")}).`
        : (body?.error?.message ?? "Your report could not be written. Please try again."),
    };
  } catch {
    return { ok: false, message: "Check your internet connection and try again." };
  }
}
