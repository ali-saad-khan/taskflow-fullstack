import { ApiError } from "@/api";

export interface FormError {
  /** A message for the whole form, or null when only fields are wrong. */
  message: string | null;
  fields: Record<string, string>;
}

/** Turns an API failure into something a person can read, with per-field messages from a 422. */
export function toFormError(e: unknown): FormError {
  if (!(e instanceof ApiError))
    return { message: "Something went wrong. Please try again.", fields: {} };
  const fields: Record<string, string> = {};
  for (const [name, messages] of Object.entries(e.fieldErrors)) fields[name] = messages[0] ?? "";
  if (e.status === 422) return { message: null, fields };
  if (e.status === 0)
    return { message: "Could not reach the server. Check your connection.", fields };
  if (e.status === 401) return { message: e.message || "Please sign in again.", fields };
  if (e.status === 429)
    return { message: "Too many attempts. Wait a minute and try again.", fields };
  if (e.status === 403) return { message: "You do not have access to that.", fields };
  if (e.status === 404) return { message: "That item no longer exists.", fields };
  return { message: e.message || "Something went wrong. Please try again.", fields };
}
