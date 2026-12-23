/** CAS handoff postMessage contract (must match Unified Login). */

import { resolveUnifiedLoginOrigin } from "../config/urlValidation";

export const HANDOFF_MESSAGE_VERSION = 1;
export const HANDOFF_READY = "fbs.cas.handoff.ready";
export const HANDOFF_CODE = "fbs.cas.handoff.code";
export const ATTENDANCE_AUDIENCE = "attendance";

export function exactOriginFromUrl(url) {
  const raw = typeof url === "string" ? url.trim() : "";
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.origin;
  } catch {
    return "";
  }
}

export function getUnifiedLoginOrigin() {
  return resolveUnifiedLoginOrigin(
    import.meta.env.VITE_UNIFIED_LOGIN_ORIGIN,
    import.meta.env.MODE,
  );
}

export function isHandoffCodeMessage(data) {
  return (
    data !== null &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    data.type === HANDOFF_CODE &&
    data.version === HANDOFF_MESSAGE_VERSION &&
    data.audience === ATTENDANCE_AUDIENCE &&
    typeof data.code === "string" &&
    data.code.trim().length > 0
  );
}

export function buildHandoffReadyMessage() {
  return {
    type: HANDOFF_READY,
    version: HANDOFF_MESSAGE_VERSION,
    audience: ATTENDANCE_AUDIENCE,
  };
}
