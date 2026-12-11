import type { ReactNode } from "react";
import NotFound from "@/app/not-found";
import type { AuthRecoveryMode } from "./use-auth-recovery-flow";

type AuthRecoveryGateProps = {
  mode: AuthRecoveryMode;
  invitationValid: boolean | null;
  invitationCheckFailed: boolean;
  retryInvitationValidation: () => void;
  setupAvailable: boolean | null;
  setupCheckFailed: boolean;
  setupChecking: boolean;
  setupCodeReady: boolean;
  refreshSetupStatus: () => void;
};

export function getAuthRecoveryGate(props: AuthRecoveryGateProps): ReactNode {
  const { mode } = props;
  if (mode === "activate") return getActivationGate(props);
  if (mode === "setup") return getSetupGate(props);
  return null;
}

function getActivationGate({
  invitationValid,
  invitationCheckFailed,
  retryInvitationValidation,
}: AuthRecoveryGateProps): ReactNode {
  if (invitationCheckFailed) {
    return (
      <StatusMessage
        message="Não foi possível validar o convite. Tente novamente."
        actionLabel="Tentar novamente"
        onAction={retryInvitationValidation}
      />
    );
  }
  if (invitationValid === false) return <NotFound />;
  if (invitationValid !== true) return <LoadingState />;
  return null;
}

function getSetupGate({
  setupAvailable,
  setupCheckFailed,
  setupChecking,
  setupCodeReady,
  refreshSetupStatus,
}: AuthRecoveryGateProps): ReactNode {
  if (setupCheckFailed) {
    return (
      <StatusMessage
        message="Não foi possível verificar a configuração inicial."
        actionLabel={setupChecking ? "Verificando..." : "Tentar novamente"}
        onAction={refreshSetupStatus}
        disabled={setupChecking}
      />
    );
  }
  if (setupAvailable === null) return <LoadingState />;
  if (!setupAvailable) return <NotFound />;
  if (setupCodeReady) return null;
  return <SetupCodeInstructions onRetry={refreshSetupStatus} />;
}

function LoadingState() {
  return <main aria-busy="true" className="min-h-svh bg-background" />;
}

function StatusMessage({
  message,
  actionLabel,
  onAction,
  disabled = false,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
  disabled?: boolean;
}) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4">
      <section className="space-y-4 rounded-xl border bg-card p-6">
        <p role="alert">{message}</p>
        <button type="button" onClick={onAction} disabled={disabled}>
          {actionLabel}
        </button>
      </section>
    </main>
  );
}

function SetupCodeInstructions({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4">
      <section className="w-full max-w-lg rounded-2xl border bg-card p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-foreground">
          Configuração inicial
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          O banco está pronto para a configuração, mas ainda não há um código
          válido. Em desenvolvimento local, execute{" "}
          <code>pnpm cms:setup:code</code>. Em uma implantação, peça ao TI para
          gerar o código no contêiner da API. O código vale por 15 minutos.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 rounded-md bg-foreground px-4 py-2.5 text-sm font-semibold text-background"
        >
          Verificar novamente
        </button>
      </section>
    </main>
  );
}
