import type { EvaluateRequest } from "@/domain/reports";

export type ReportRequestResult = { ok: true } | { ok: false; message: string };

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
