import { describe, expect, it } from "vitest";
import { claimHandoffReadySend } from "./handoffReadyGuard";

describe("claimHandoffReadySend", () => {
  it("allows the first send only", () => {
    const readySentRef = { current: false };
    expect(claimHandoffReadySend(readySentRef)).toBe(true);
    expect(readySentRef.current).toBe(true);
    expect(claimHandoffReadySend(readySentRef)).toBe(false);
  });

  it("models Strict Mode remount without a second READY", () => {
    const readySentRef = { current: false };
    expect(claimHandoffReadySend(readySentRef)).toBe(true);
    // Cleanup must not reset readySentRef (CasHandoffPage contract).
    expect(claimHandoffReadySend(readySentRef)).toBe(false);
  });
});
