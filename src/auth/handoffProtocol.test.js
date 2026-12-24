import { describe, expect, it } from "vitest";
import {
  ATTENDANCE_AUDIENCE,
  buildHandoffReadyMessage,
  exactOriginFromUrl,
  isHandoffCodeMessage,
} from "./handoffProtocol";

describe("handoffProtocol", () => {
  it("extracts exact origins and rejects wildcards", () => {
    expect(exactOriginFromUrl("http://localhost:5179/")).toBe("http://localhost:5179");
    expect(exactOriginFromUrl("*")).toBe("");
    expect(exactOriginFromUrl("")).toBe("");
  });

  it("accepts only attendance audience code messages", () => {
    expect(
      isHandoffCodeMessage({
        type: "fbs.cas.handoff.code",
        version: 1,
        audience: "attendance",
        code: "abc",
      }),
    ).toBe(true);
    expect(
      isHandoffCodeMessage({
        type: "fbs.cas.handoff.code",
        version: 1,
        audience: "sms",
        code: "abc",
      }),
    ).toBe(false);
    expect(
      isHandoffCodeMessage({
        type: "fbs.cas.handoff.code",
        version: 1,
        audience: "attendance",
      }),
    ).toBe(false);
  });

  it("ready message uses attendance audience and never includes tokens", () => {
    const ready = buildHandoffReadyMessage();
    expect(ready.audience).toBe(ATTENDANCE_AUDIENCE);
    expect(JSON.stringify(ready)).not.toContain("access_token");
    expect(JSON.stringify(ready)).not.toContain("Bearer");
  });
});
