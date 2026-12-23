import { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getUnifiedLoginOrigin, login, navigate, redeemCasHandoff } = vi.hoisted(
  () => ({
    getUnifiedLoginOrigin: vi.fn(),
    login: vi.fn(),
    navigate: vi.fn(),
    redeemCasHandoff: vi.fn(),
  }),
);

vi.mock("react-router-dom", () => ({
  useNavigate: () => navigate,
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ login }),
}));

vi.mock("../api/casHandoffClient", () => ({
  redeemCasHandoff,
}));

vi.mock("../auth/handoffProtocol", async (importOriginal) => {
  const actual = await importOriginal();
  getUnifiedLoginOrigin.mockImplementation(() => actual.getUnifiedLoginOrigin());
  return {
    ...actual,
    getUnifiedLoginOrigin,
  };
});

import CasHandoffPage from "./CasHandoffPage";
import {
  ATTENDANCE_AUDIENCE,
  HANDOFF_CODE,
  HANDOFF_MESSAGE_VERSION,
  buildHandoffReadyMessage,
} from "../auth/handoffProtocol";

const UNIFIED_ORIGIN = "http://localhost:5179";
const HANDOFF_CODE_VALUE = "one-time-handoff-code";

function validCodeMessage(overrides = {}) {
  return {
    type: HANDOFF_CODE,
    version: HANDOFF_MESSAGE_VERSION,
    audience: ATTENDANCE_AUDIENCE,
    code: HANDOFF_CODE_VALUE,
    ...overrides,
  };
}

function createOpener() {
  return { postMessage: vi.fn() };
}

function setOpener(opener) {
  Object.defineProperty(window, "opener", {
    configurable: true,
    writable: true,
    value: opener,
  });
}

function dispatchHandoffMessage({
  data = validCodeMessage(),
  origin = UNIFIED_ORIGIN,
  source,
} = {}) {
  window.dispatchEvent(
    new MessageEvent("message", {
      data,
      origin,
      source,
    }),
  );
}

function renderHandoffPage({ strict = false } = {}) {
  const page = <CasHandoffPage />;
  return render(strict ? <StrictMode>{page}</StrictMode> : page);
}

describe("CasHandoffPage", () => {
  let opener;

  beforeEach(() => {
    login.mockReset();
    navigate.mockReset();
    redeemCasHandoff.mockReset();
    getUnifiedLoginOrigin.mockReset();
    getUnifiedLoginOrigin.mockImplementation(() => UNIFIED_ORIGIN);
    opener = createOpener();
    setOpener(opener);
    redeemCasHandoff.mockResolvedValue({
      token: "attendance-app-jwt",
      role: "TRAINER",
      fullName: "Test Trainer",
      userId: 14,
      email: "trainer@example.invalid",
    });
  });

  afterEach(() => {
    setOpener(null);
  });

  it("shows an unavailable error when Unified Login origin is missing", () => {
    getUnifiedLoginOrigin.mockReturnValue("");

    renderHandoffPage();

    expect(screen.getByRole("status")).toHaveTextContent("Handoff unavailable");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unified Login origin is not configured.",
    );
    expect(opener.postMessage).not.toHaveBeenCalled();
    expect(redeemCasHandoff).not.toHaveBeenCalled();
  });

  it("shows an unavailable error when window.opener is missing", () => {
    setOpener(null);

    renderHandoffPage();

    expect(screen.getByRole("status")).toHaveTextContent("Handoff unavailable");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Open Attendance from Unified Login.",
    );
    expect(redeemCasHandoff).not.toHaveBeenCalled();
  });

  it("sends exactly one READY message to the Unified Login origin", () => {
    renderHandoffPage();

    expect(opener.postMessage).toHaveBeenCalledTimes(1);
    expect(opener.postMessage).toHaveBeenCalledWith(
      buildHandoffReadyMessage(),
      UNIFIED_ORIGIN,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Waiting for secure handoff…",
    );
  });

  it("ignores a handoff message from an incorrect origin", async () => {
    renderHandoffPage();

    dispatchHandoffMessage({
      origin: "http://evil.example",
      source: opener,
    });

    await Promise.resolve();
    expect(redeemCasHandoff).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("ignores a handoff message from an incorrect source window", async () => {
    renderHandoffPage();

    dispatchHandoffMessage({
      origin: UNIFIED_ORIGIN,
      source: createOpener(),
    });

    await Promise.resolve();
    expect(redeemCasHandoff).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each([
    ["invalid type", validCodeMessage({ type: "fbs.cas.handoff.ready" })],
    ["invalid version", validCodeMessage({ version: 2 })],
    ["invalid audience", validCodeMessage({ audience: "sms" })],
    ["empty code", validCodeMessage({ code: "   " })],
  ])("ignores a message with %s", async (_label, data) => {
    renderHandoffPage();

    dispatchHandoffMessage({ data, source: opener });

    await Promise.resolve();
    expect(redeemCasHandoff).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("redeems a valid handoff code exactly once", async () => {
    renderHandoffPage();

    dispatchHandoffMessage({ source: opener });

    await waitFor(() => {
      expect(redeemCasHandoff).toHaveBeenCalledTimes(1);
    });
    expect(redeemCasHandoff).toHaveBeenCalledWith(HANDOFF_CODE_VALUE);
  });

  it("stores an ADMIN session and navigates to the admin dashboard", async () => {
    redeemCasHandoff.mockResolvedValue({
      token: "attendance-app-jwt",
      role: "ADMIN",
      fullName: "Ada Admin",
      userId: 1,
      email: "admin@example.invalid",
    });
    renderHandoffPage();

    dispatchHandoffMessage({ source: opener });

    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith("/admin/dashboard", { replace: true });
    });
    expect(login).toHaveBeenCalledTimes(1);
    expect(login).toHaveBeenCalledWith(
      {
        email: "admin@example.invalid",
        role: "ADMIN",
        fullName: "Ada Admin",
        userId: 1,
      },
      "attendance-app-jwt",
    );
  });

  it("stores a TRAINER session and navigates to the trainer dashboard", async () => {
    renderHandoffPage();

    dispatchHandoffMessage({ source: opener });

    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith("/trainer/dashboard", {
        replace: true,
      });
    });
    expect(login).toHaveBeenCalledTimes(1);
    expect(login).toHaveBeenCalledWith(
      {
        email: "trainer@example.invalid",
        role: "TRAINER",
        fullName: "Test Trainer",
        userId: 14,
      },
      "attendance-app-jwt",
    );
  });

  it.each([
    ["missing token", { role: "TRAINER", fullName: "Test Trainer", userId: 14 }],
    [
      "non-string token",
      {
        token: { value: "attendance-app-jwt" },
        role: "TRAINER",
        fullName: "Test Trainer",
        userId: 14,
      },
    ],
  ])("does not create a session when redemption returns a %s", async (_label, data) => {
    redeemCasHandoff.mockResolvedValue(data);
    renderHandoffPage();

    dispatchHandoffMessage({ source: opener });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Could not complete sign-in. Return to Unified Login and try again.",
      );
    });
    expect(login).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Handoff failed");
  });

  it("shows an error and does not navigate when redemption fails", async () => {
    redeemCasHandoff.mockRejectedValue(new Error("Unauthorized"));
    renderHandoffPage();

    dispatchHandoffMessage({ source: opener });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Could not complete sign-in. Return to Unified Login and try again.",
      );
    });
    expect(login).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Handoff failed");
  });

  it("does not redeem a second handoff message while the first is processing", async () => {
    let resolveRedeem;
    redeemCasHandoff.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRedeem = resolve;
        }),
    );
    renderHandoffPage();

    dispatchHandoffMessage({ source: opener });
    dispatchHandoffMessage({
      data: validCodeMessage({ code: "second-handoff-code" }),
      source: opener,
    });

    await waitFor(() => {
      expect(redeemCasHandoff).toHaveBeenCalledTimes(1);
    });
    expect(redeemCasHandoff).toHaveBeenCalledWith(HANDOFF_CODE_VALUE);

    resolveRedeem({
      token: "attendance-app-jwt",
      role: "TRAINER",
      fullName: "Test Trainer",
      userId: 14,
      email: "trainer@example.invalid",
    });

    await waitFor(() => {
      expect(navigate).toHaveBeenCalledTimes(1);
    });
    expect(redeemCasHandoff).toHaveBeenCalledTimes(1);
  });

  it("sends READY once when mounted under React Strict Mode", () => {
    renderHandoffPage({ strict: true });

    expect(opener.postMessage).toHaveBeenCalledTimes(1);
    expect(opener.postMessage).toHaveBeenCalledWith(
      buildHandoffReadyMessage(),
      UNIFIED_ORIGIN,
    );
  });

  it("stops handling handoff messages after unmount", async () => {
    const { unmount } = renderHandoffPage();
    unmount();

    dispatchHandoffMessage({ source: opener });

    await Promise.resolve();
    expect(redeemCasHandoff).not.toHaveBeenCalled();
    expect(login).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
