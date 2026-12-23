import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { redeemCasHandoff } from "../api/casHandoffClient";
import { claimHandoffReadySend } from "../auth/handoffReadyGuard";
import {
  buildHandoffReadyMessage,
  getUnifiedLoginOrigin,
  isHandoffCodeMessage,
} from "../auth/handoffProtocol";
import { useAuth } from "../context/AuthContext";

function redirectPathForRole(role) {
  if (role === "ADMIN") return "/admin/dashboard";
  if (role === "TRAINER") return "/trainer/dashboard";
  return "/login";
}

function getInitialHandoffUi() {
  const unifiedOrigin = getUnifiedLoginOrigin();
  if (!unifiedOrigin) {
    return {
      unifiedOrigin: "",
      status: "Handoff unavailable",
      error: "Unified Login origin is not configured.",
    };
  }
  if (!window.opener) {
    return {
      unifiedOrigin,
      status: "Handoff unavailable",
      error: "Open Attendance from Unified Login.",
    };
  }
  return {
    unifiedOrigin,
    status: "Waiting for secure handoff…",
    error: "",
  };
}

/**
 * Receives a one-time CAS handoff code from Unified Login via postMessage,
 * redeems it through the Attendance backend, then stores the staff session.
 */
export default function CasHandoffPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [initialHandoffUi] = useState(getInitialHandoffUi);
  const [status, setStatus] = useState(initialHandoffUi.status);
  const [error, setError] = useState(initialHandoffUi.error);
  const consumedRef = useRef(false);
  const readySentRef = useRef(false);

  useEffect(() => {
    const unifiedOrigin = initialHandoffUi.unifiedOrigin;
    if (!unifiedOrigin || !window.opener) {
      return undefined;
    }

    function onMessage(event) {
      if (event.origin !== unifiedOrigin) {
        return;
      }
      if (event.source !== window.opener) {
        return;
      }
      if (!isHandoffCodeMessage(event.data)) {
        return;
      }
      if (consumedRef.current) {
        return;
      }
      consumedRef.current = true;

      const code = event.data.code.trim();
      event.data.code = "";
      setStatus("Signing you in…");

      redeemCasHandoff(code)
        .then((data) => {
          const token = data?.token;
          if (!token || typeof token !== "string") {
            throw new Error("Missing session");
          }
          login(
            {
              email: data.email || "",
              role: data.role,
              fullName: data.fullName,
              userId: data.userId,
            },
            token,
          );
          navigate(redirectPathForRole(data.role), { replace: true });
        })
        .catch(() => {
          consumedRef.current = false;
          setError("Could not complete sign-in. Return to Unified Login and try again.");
          setStatus("Handoff failed");
        });
    }

    window.addEventListener("message", onMessage);
    if (claimHandoffReadySend(readySentRef)) {
      window.opener.postMessage(buildHandoffReadyMessage(), unifiedOrigin);
    }

    return () => {
      window.removeEventListener("message", onMessage);
    };
  }, [initialHandoffUi.unifiedOrigin, login, navigate]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6">
      <div className="max-w-md w-full text-center space-y-3">
        <p className="text-sm uppercase tracking-wide text-slate-400">FirstBit</p>
        <h1 className="text-2xl font-semibold">Attendance</h1>
        <p role="status">{status}</p>
        {error ? (
          <p className="text-rose-300 text-sm" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </main>
  );
}
