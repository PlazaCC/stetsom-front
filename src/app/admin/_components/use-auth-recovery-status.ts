import { useCallback, useEffect, useRef, useState } from "react";
import type { AuthRecoveryMode } from "./use-auth-recovery-flow";

type SetupStatus = {
  available?: boolean;
  codeReady?: boolean;
};

function readLinkToken(): string {
  return new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
}

export function useAuthRecoveryStatus(mode: AuthRecoveryMode) {
  const [invitationValid, setInvitationValid] = useState<boolean | null>(null);
  const [invitationCheckFailed, setInvitationCheckFailed] = useState(false);
  const [setupAvailable, setSetupAvailable] = useState<boolean | null>(null);
  const [setupCheckFailed, setSetupCheckFailed] = useState(false);
  const [setupChecking, setSetupChecking] = useState(false);
  const [setupCodeReady, setSetupCodeReady] = useState(false);
  const linkToken = useRef("");
  const validatedToken = useRef("");

  const refreshSetupStatus = useCallback(async () => {
    setSetupChecking(true);
    setSetupCheckFailed(false);
    try {
      const response = await fetch("/api/auth/setup", { cache: "no-store" });
      if (!response.ok) throw new Error("Setup status unavailable");
      const status = (await response.json()) as SetupStatus;
      setSetupAvailable(status.available === true);
      setSetupCodeReady(status.available === true && status.codeReady === true);
    } catch {
      setSetupCheckFailed(true);
    } finally {
      setSetupChecking(false);
    }
  }, []);

  const validateInvitation = useCallback(async (token: string) => {
    setInvitationCheckFailed(false);
    try {
      const response = await fetch("/api/auth/validate-invitation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        cache: "no-store",
      });
      if (response.status === 404 || response.status === 422) {
        setInvitationValid(false);
        return;
      }
      if (response.ok) {
        setInvitationValid(true);
        return;
      }
      setInvitationCheckFailed(true);
    } catch {
      setInvitationCheckFailed(true);
    }
  }, []);

  useEffect(() => {
    if (mode === "setup") {
      void Promise.resolve().then(refreshSetupStatus);
      return;
    }
    if (mode === "reset") {
      linkToken.current = readLinkToken();
      return;
    }
    if (mode !== "activate") return;

    linkToken.current = readLinkToken();
    if (!linkToken.current) {
      setInvitationValid(false);
      return;
    }
    if (validatedToken.current === linkToken.current) return;
    validatedToken.current = linkToken.current;
    void validateInvitation(linkToken.current);
  }, [mode, refreshSetupStatus, validateInvitation]);

  const retryInvitationValidation = useCallback(
    () => validateInvitation(linkToken.current),
    [validateInvitation],
  );

  return {
    linkToken,
    invitationValid,
    invitationCheckFailed,
    setupAvailable,
    setupCheckFailed,
    setupChecking,
    setupCodeReady,
    refreshSetupStatus,
    retryInvitationValidation,
  };
}
