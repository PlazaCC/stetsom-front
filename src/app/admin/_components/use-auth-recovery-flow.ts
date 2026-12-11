import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { getAdminPath } from "@/lib/admin-url";
import { useAuthRecoveryStatus } from "./use-auth-recovery-status";

export type AuthRecoveryMode = "forgot" | "reset" | "setup" | "activate";

type FormValues = Record<string, FormDataEntryValue>;

function clearLinkTokenFromAddress(): void {
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.search}`,
  );
}

function buildRequest(
  mode: AuthRecoveryMode,
  values: FormValues,
  token: string,
) {
  switch (mode) {
    case "forgot":
      return {
        endpoint: "/api/auth/forgot-password",
        body: { email: values.email },
      };
    case "reset":
      return {
        endpoint: "/api/auth/reset-password",
        body: { token, password: values.password },
      };
    case "activate":
      return {
        endpoint: "/api/auth/activate-account",
        body: { email: values.email, token, password: values.password },
      };
    case "setup":
      return {
        endpoint: "/api/auth/setup",
        body: {
          code: values.code,
          name: values.name,
          email: values.email,
          password: values.password,
        },
      };
  }
}

function validateForm(
  mode: AuthRecoveryMode,
  values: FormValues,
  token: string,
): string | null {
  if (mode !== "forgot" && values.password !== values.confirm) {
    return "As senhas não coincidem.";
  }
  if (mode === "activate" && !token) {
    return "Abra o link de convite ou solicite outro ao administrador.";
  }
  if (mode === "reset" && !token) {
    return "O link de redefinição está ausente ou inválido. Solicite outro link.";
  }
  if (
    mode !== "forgot" &&
    new TextEncoder().encode(String(values.password)).length > 72
  ) {
    return "A senha deve ter no máximo 72 bytes em UTF-8.";
  }
  return null;
}

function getRequestError(mode: AuthRecoveryMode, response: Response): string {
  if (mode === "activate" && response.status === 429) {
    return "Muitas tentativas. Aguarde um minuto e tente novamente.";
  }
  if (mode === "activate" && response.status === 400) {
    return "Confira seu e-mail ou solicite outro link ao administrador.";
  }
  return "Não foi possível concluir. Confira os dados e tente novamente.";
}

function finishFlow(mode: AuthRecoveryMode): void {
  if (mode === "activate") {
    clearLinkTokenFromAddress();
    window.location.assign(`${getAdminPath()}/login?activated=1`);
    return;
  }
  if (mode === "reset") {
    clearLinkTokenFromAddress();
    window.location.assign(`${getAdminPath()}/login`);
    return;
  }
  if (mode === "setup") {
    window.location.assign(`${getAdminPath()}/login`);
  }
}

export function useAuthRecoveryFlow(mode: AuthRecoveryMode) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const status = useAuthRecoveryStatus(mode);

  const submit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setPending(true);
      setError("");
      setMessage("");

      const form = event.currentTarget;
      const values = Object.fromEntries(new FormData(form));
      const validationError = validateForm(
        mode,
        values,
        status.linkToken.current,
      );
      if (validationError) {
        setError(validationError);
        setPending(false);
        return;
      }

      const request = buildRequest(mode, values, status.linkToken.current);
      try {
        const response = await fetch(request.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request.body),
        });
        if (!response.ok) throw new Error(getRequestError(mode, response));
        if (mode === "forgot") {
          setMessage(
            "Se esse e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.",
          );
          form.reset();
          return;
        }
        finishFlow(mode);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Falha ao enviar.");
      } finally {
        setPending(false);
      }
    },
    [mode, status.linkToken],
  );

  return {
    pending,
    message,
    error,
    ...status,
    submit,
  };
}
