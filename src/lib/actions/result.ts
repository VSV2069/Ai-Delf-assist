/** Result shape for Server Actions called directly from client components. */
export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T }))
  | { ok: false; message: string; fieldErrors?: Partial<Record<string, string[]>> };

/** Logs a server-side failure without user data and returns a safe message. */
export function failure(
  message: string,
  context: string,
  error?: unknown,
): { ok: false; message: string } {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code: unknown }).code)
      : "unknown";
  console.error(`[action:${context}] failed (code=${code})`);
  return { ok: false, message };
}
