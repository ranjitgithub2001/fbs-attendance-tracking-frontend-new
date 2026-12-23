import { describe, expect, it } from "vitest";
import {
  LOCAL_API_BASE,
  LOCAL_UNIFIED_LOGIN_ORIGIN,
  assertHttpsApiBaseUrl,
  assertHttpsExactOrigin,
  resolveApiBaseUrl,
  resolveUnifiedLoginOrigin,
} from "./urlValidation";

describe("attendance production URL validation", () => {
  it("accepts a valid HTTPS API base and exact origin", () => {
    expect(assertHttpsApiBaseUrl("https://attendance-api.example/api", "VITE_API_URL")).toBe(
      "https://attendance-api.example/api",
    );
    expect(assertHttpsExactOrigin("https://login.example", "VITE_UNIFIED_LOGIN_ORIGIN")).toBe(
      "https://login.example",
    );
  });

  it("rejects a missing API URL and Unified Login origin in production", () => {
    expect(() => resolveApiBaseUrl("", "production")).toThrow(/must be set/);
    expect(() => resolveUnifiedLoginOrigin("", "production")).toThrow(/must be set/);
  });

  it("rejects HTTP in production", () => {
    expect(() => resolveApiBaseUrl("http://attendance-api.example/api", "production")).toThrow(
      /HTTPS/,
    );
    expect(() => resolveUnifiedLoginOrigin("http://login.example", "production")).toThrow(/HTTPS/);
  });

  it("rejects loopback in production", () => {
    expect(() => resolveApiBaseUrl("https://localhost:8082/api", "production")).toThrow(/loopback/);
    expect(() => resolveApiBaseUrl("https://127.0.0.1:8082/api", "production")).toThrow(
      /loopback/,
    );
    expect(() => resolveUnifiedLoginOrigin("https://localhost:5179", "production")).toThrow(
      /loopback/,
    );
  });

  it("rejects wildcards, query, fragment, userinfo, and a non-origin path", () => {
    expect(() => assertHttpsApiBaseUrl("https://*.example/api", "VITE_API_URL")).toThrow(
      /wildcard/,
    );
    expect(() => assertHttpsApiBaseUrl("https://api.example/api?x=1", "VITE_API_URL")).toThrow(
      /query or fragment/,
    );
    expect(() => assertHttpsApiBaseUrl("https://api.example/api#token", "VITE_API_URL")).toThrow(
      /query or fragment/,
    );
    expect(() =>
      assertHttpsApiBaseUrl("https://user:pass@api.example/api", "VITE_API_URL"),
    ).toThrow(/user info/);
    expect(() => assertHttpsExactOrigin("https://login.example/cas", "VITE_UNIFIED_LOGIN_ORIGIN"))
      .toThrow(/exact origin/);
    expect(() => assertHttpsApiBaseUrl("not-a-url", "VITE_API_URL")).toThrow(/valid URL/);
  });

  it("keeps the localhost defaults outside production", () => {
    expect(resolveApiBaseUrl("", "development")).toBe(LOCAL_API_BASE);
    expect(resolveApiBaseUrl(undefined, "test")).toBe("http://localhost:8082/api");
    expect(resolveUnifiedLoginOrigin("", "development")).toBe(LOCAL_UNIFIED_LOGIN_ORIGIN);
    expect(resolveApiBaseUrl("http://localhost:8082/api/", "development")).toBe(
      "http://localhost:8082/api",
    );
  });
});
