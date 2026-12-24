import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("axios", () => ({
  default: {
    post: vi.fn(),
  },
}));

import axios from "axios";
import { API_BASE } from "./apiBase";
import { redeemCasHandoff } from "./casHandoffClient";

describe("redeemCasHandoff", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("posts the code to the Attendance backend redeem path", async () => {
    axios.post.mockResolvedValue({
      data: {
        token: "attendance-app-jwt",
        role: "ADMIN",
        fullName: "Ada Admin",
        userId: 1,
        email: "admin@fbs.test",
      },
    });

    const data = await redeemCasHandoff("one-time-code");
    expect(API_BASE).toBe("http://localhost:8082/api");
    expect(axios.post).toHaveBeenCalledWith(
      `${API_BASE}/auth/cas/handoff/redeem`,
      { code: "one-time-code" },
    );
    expect(data.token).toBe("attendance-app-jwt");
    expect(data.email).toBe("admin@fbs.test");
  });

  it("surfaces redeem failures without inventing a session", async () => {
    axios.post.mockRejectedValue(new Error("Unauthorized"));
    await expect(redeemCasHandoff("bad")).rejects.toThrow("Unauthorized");
  });
});
