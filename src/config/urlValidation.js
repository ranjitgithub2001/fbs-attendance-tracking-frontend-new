/**
 * Production URL hardening for the Attendance frontend (D3.37).
 * Development keeps the documented localhost defaults. Production requires HTTPS.
 */

export const LOCAL_API_BASE = "http://localhost:8082/api";
export const LOCAL_UNIFIED_LOGIN_ORIGIN = "http://localhost:5179";

export function isLoopbackHostname(hostname) {
  const host = String(hostname ?? "")
    .trim()
    .replace(/^\[|\]$/g, "")
    .toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

function rejectWildcard(raw, envName) {
  if (String(raw).includes("*")) {
    throw new Error(`${envName} must not contain wildcards.`);
  }
}

/**
 * API base URL for production: required HTTPS, non-loopback, valid URL.
 * A path such as /api is allowed. Query, fragment, and userinfo are not.
 */
export function assertHttpsApiBaseUrl(raw, envName) {
  const value = String(raw ?? "").trim();
  if (!value) {
    throw new Error(
      `${envName} must be set to an HTTPS API base URL for production builds.`,
    );
  }
  rejectWildcard(value, envName);

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${envName} is not a valid URL.`);
  }

  if (parsed.protocol !== "https:") {
    throw new Error(
      `${envName} must use HTTPS in production (http and loopback are local-only).`,
    );
  }
  if (isLoopbackHostname(parsed.hostname)) {
    throw new Error(`${envName} must not use a loopback host in production.`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`${envName} must not include user info.`);
  }
  if (parsed.search || parsed.hash) {
    throw new Error(`${envName} must not include query or fragment.`);
  }

  return parsed.href.replace(/\/+$/, "");
}

/**
 * Exact origin for production: required HTTPS, no path, query, fragment, userinfo, or wildcard.
 */
export function assertHttpsExactOrigin(raw, envName) {
  const value = String(raw ?? "").trim();
  if (!value) {
    throw new Error(
      `${envName} must be set to an HTTPS exact origin for production builds.`,
    );
  }
  rejectWildcard(value, envName);

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${envName} is not a valid URL.`);
  }

  if (parsed.protocol !== "https:") {
    throw new Error(
      `${envName} must use HTTPS in production (http and loopback are local-only).`,
    );
  }
  if (isLoopbackHostname(parsed.hostname)) {
    throw new Error(`${envName} must not use a loopback host in production.`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`${envName} must not include user info.`);
  }
  if (parsed.search || parsed.hash) {
    throw new Error(`${envName} must not include query or fragment.`);
  }
  if (parsed.pathname && parsed.pathname !== "/") {
    throw new Error(
      `${envName} must be an exact origin (no path). Received path "${parsed.pathname}".`,
    );
  }

  return parsed.origin;
}

export function assertAttendanceProductionEnv(env = {}) {
  assertHttpsApiBaseUrl(env.VITE_API_URL, "VITE_API_URL");
  assertHttpsExactOrigin(env.VITE_UNIFIED_LOGIN_ORIGIN, "VITE_UNIFIED_LOGIN_ORIGIN");
}

/**
 * One API base for staff calls and CAS handoff redemption.
 * Production requires VITE_API_URL. Local development uses http://localhost:8082/api.
 */
export function resolveApiBaseUrl(raw, mode = "development") {
  if (mode === "production") {
    return assertHttpsApiBaseUrl(raw, "VITE_API_URL");
  }
  const configured = String(raw ?? "").trim().replace(/\/+$/, "");
  return configured || LOCAL_API_BASE;
}

export function resolveUnifiedLoginOrigin(raw, mode = "development") {
  if (mode === "production") {
    return assertHttpsExactOrigin(raw, "VITE_UNIFIED_LOGIN_ORIGIN");
  }
  const value = String(raw ?? "").trim() || LOCAL_UNIFIED_LOGIN_ORIGIN;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    return parsed.origin;
  } catch {
    return "";
  }
}
