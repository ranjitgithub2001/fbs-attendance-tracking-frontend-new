import { resolveApiBaseUrl } from "../config/urlValidation";

export const API_BASE = resolveApiBaseUrl(
  import.meta.env.VITE_API_URL,
  import.meta.env.MODE,
);

export function isUnauthenticatedApiCall(url = "") {
  const path = String(url);
  return (
    path.includes("/auth/") ||
    path.includes("/public/phone") ||
    path.includes("/public/otp/") ||
    path.includes("/trainer-requests/public/")
  );
}
