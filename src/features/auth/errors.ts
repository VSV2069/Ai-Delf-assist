/**
 * Maps Supabase Auth error codes to safe, actionable messages. Unknown errors
 * get a generic message; raw provider messages are never shown to users.
 */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don’t match. Check them and try again.",
  email_not_confirmed:
    "Please confirm your email address first — we sent you a link when you signed up.",
  weak_password: "That password is too easy to guess. Try a longer one with letters and numbers.",
  same_password: "Your new password must be different from the current one.",
  over_email_send_rate_limit:
    "We’ve sent several emails already. Please wait a few minutes before trying again.",
  over_request_rate_limit: "Too many attempts. Please wait a moment and try again.",
  email_address_invalid: "That email address can’t be used. Please try another one.",
  // Supabase's built-in mailer only delivers to the project team until custom
  // SMTP is configured (docs/DEPLOYMENT.md §2.5).
  email_address_not_authorized:
    "We can’t send a confirmation email to this address yet. Please try again later.",
  signup_disabled: "New sign-ups are paused at the moment. Please try again later.",
  email_provider_disabled: "Email sign-in is currently unavailable.",
  session_not_found: "Your session has expired. Please sign in again.",
  reauthentication_needed: "Please sign in again to change your password.",
  otp_expired: "This link has expired. Request a new one.",
  flow_state_expired: "This link has expired. Request a new one.",
  flow_state_not_found:
    "This link is invalid or was opened in a different browser. Request a new one.",
  bad_code_verifier: "This link was opened in a different browser. Request a new one.",
  link_invalid: "This link is invalid or has already been used. Request a new one.",
  user_banned: "This account has been suspended. Contact support if you think this is a mistake.",
  not_configured: "Accounts are not available on this deployment yet.",
};

export const GENERIC_AUTH_ERROR = "Something went wrong. Please try again in a moment.";

export function authErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string" && Object.hasOwn(MESSAGES, code)) {
      return MESSAGES[code]!;
    }
  }
  return GENERIC_AUTH_ERROR;
}
