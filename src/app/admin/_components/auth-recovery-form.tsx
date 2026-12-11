"use client";

import { useSyncExternalStore } from "react";
import {
  type AuthRecoveryMode,
  useAuthRecoveryFlow,
} from "./use-auth-recovery-flow";
import { AuthRecoveryFields } from "./auth-recovery-fields";
import { getAdminPath } from "@/lib/admin-url";
import { getAuthRecoveryGate } from "./auth-recovery-gate";
import { AuthRecoveryBrandPanel } from "./auth-recovery-brand-panel";

const subscribeToHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;
const descriptionByMode: Record<AuthRecoveryMode, string> = {
  forgot: "Informe seu e-mail cadastrado.",
  reset: "Escolha uma senha com pelo menos 12 caracteres.",
  setup: "Use o código de instalação fornecido pelo TI.",
  activate: "Informe o e-mail associado ao convite.",
};

export function AuthRecoveryForm({ mode }: { mode: AuthRecoveryMode }) {
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydration,
    getServerHydration,
  );
  const {
    pending,
    message,
    error,
    invitationValid,
    invitationCheckFailed,
    setupAvailable,
    setupCheckFailed,
    setupChecking,
    setupCodeReady,
    refreshSetupStatus,
    retryInvitationValidation,
    submit,
  } = useAuthRecoveryFlow(mode);

  const statusGate = getAuthRecoveryGate({
    mode,
    invitationValid,
    invitationCheckFailed,
    retryInvitationValidation,
    setupAvailable,
    setupCheckFailed,
    setupChecking,
    setupCodeReady,
    refreshSetupStatus,
  });
  if (statusGate) return statusGate;

  const titleByMode: Record<AuthRecoveryMode, string> = {
    forgot: "Recuperar senha",
    reset: "Definir nova senha",
    setup: "Configurar administrador",
    activate: "Ativar conta",
  };
  const title = titleByMode[mode];
  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-4 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_0%,rgba(232,19,42,0.08),transparent_34%)]"
      />
      <div className="relative z-10 flex w-full max-w-224.5 overflow-hidden rounded-2xl border border-black/5 bg-card shadow-[0_28px_80px_-32px_rgba(0,0,0,0.32)]">
        <section
          aria-labelledby="auth-recovery-title"
          className="flex w-full flex-col justify-center bg-card p-7 sm:p-12 md:w-1/2 lg:p-14"
        >
          <h1
            id="auth-recovery-title"
            className="mb-1 text-2xl font-bold text-foreground"
          >
            {title}
          </h1>
          <p className="mb-8 text-sm text-muted-foreground">
            {descriptionByMode[mode]}
          </p>
          <form method="post" onSubmit={submit}>
            <fieldset disabled={!hydrated} className="space-y-4">
              <AuthRecoveryFields mode={mode} />
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              {message && (
                <p role="status" className="text-sm">
                  {message}
                </p>
              )}
              <button
                type="submit"
                disabled={pending}
                className="w-full rounded-md bg-foreground px-4 py-2.5 text-sm font-semibold text-background disabled:opacity-60"
              >
                {pending ? "Aguarde..." : "Continuar"}
              </button>
            </fieldset>
          </form>
          <a
            className="mt-5 inline-block text-sm underline"
            href={`${getAdminPath()}/login`}
          >
            Voltar ao login
          </a>
        </section>
        <AuthRecoveryBrandPanel />
      </div>
    </main>
  );
}
