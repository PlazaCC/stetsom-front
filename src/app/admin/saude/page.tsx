"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useGetApiAuthMe } from "@/api/stetsom";
import { postHealthTestEmail } from "@/api/stetsom/endpoints/system/system";
import type {
  GetHealthDetails200,
  GetHealthDetails200ChecksItemSmtpDestination,
  GetHealthDetails200ChecksItemSmtpDestinationProvider,
} from "@/api/stetsom/model";
import { toApiError } from "@/api/stetsom/orval-client";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminInlineSkeleton } from "@/app/admin/_components/crud/admin-skeletons";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Settings2,
} from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";

function subscribeToClientStateChange() {
  return () => {};
}

function isLocalHost() {
  return ["localhost", "127.0.0.1"].includes(window.location.hostname);
}

function isServerHost() {
  return false;
}

function isClientHydrated() {
  return true;
}

type CheckStatus =
  | "configured"
  | "verified"
  | "failed"
  | "stale"
  | "not_configured";
type Health = GetHealthDetails200 & { _mock?: boolean };
type SmtpDestination = GetHealthDetails200ChecksItemSmtpDestination;
type SmtpTestState = {
  status: "sending" | "accepted" | "failed";
  attemptedAt: string;
  durationMs?: number;
  message?: string;
};

const smtpProviderLabels: Record<
  GetHealthDetails200ChecksItemSmtpDestinationProvider,
  string
> = {
  mailpit: "Mailpit local",
  mailtrap: "Mailtrap",
  smtp: "Servidor SMTP",
};

const mailpitBrowserHosts = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "host.docker.internal",
]);

function formatSmtpDestination(destination?: SmtpDestination) {
  if (!destination) return "SMTP não configurado ou inválido.";
  return `${smtpProviderLabels[destination.provider]} (${destination.host}:${destination.port})`;
}

function canOpenMailpitInbox(
  browserIsLocal: boolean,
  destination?: SmtpDestination,
) {
  return (
    browserIsLocal &&
    destination?.provider === "mailpit" &&
    destination.port === 1025 &&
    mailpitBrowserHosts.has(destination.host.toLowerCase())
  );
}

const statusLabels: Record<CheckStatus, string> = {
  configured: "Configurado",
  verified: "Verificado",
  failed: "Falhou",
  stale: "Sem verificação recente",
  not_configured: "Não configurado",
};

function StatusIcon({ status }: { status: CheckStatus }) {
  if (status === "verified") {
    return (
      <CheckCircle2 aria-hidden="true" className="size-5 text-green-700" />
    );
  }
  if (status === "failed" || status === "stale") {
    return (
      <AlertTriangle aria-hidden="true" className="size-5 text-amber-700" />
    );
  }
  if (status === "configured") {
    return <Settings2 aria-hidden="true" className="size-5 text-blue-700" />;
  }
  return (
    <CircleHelp aria-hidden="true" className="size-5 text-muted-foreground" />
  );
}

export default function HealthPage() {
  const localHost = useSyncExternalStore(
    subscribeToClientStateChange,
    isLocalHost,
    isServerHost,
  );
  const clientHydrated = useSyncExternalStore(
    subscribeToClientStateChange,
    isClientHydrated,
    isServerHost,
  );
  const timeZone = useAdminTimeZone();
  const profile = useGetApiAuthMe();
  const [smtpTest, setSmtpTest] = useState<SmtpTestState | null>(null);
  const smtpTestMutation = useMutation({
    mutationFn: () => postHealthTestEmail(),
  });
  const canViewDetails =
    clientHydrated &&
    (profile.data?.role === "ADMIN" || profile.data?.role === "SUPER_ADMIN");
  const queryClient = useQueryClient();
  const forceRefresh = useRef(false);
  const query = useQuery({
    queryKey: ["admin-health"],
    queryFn: async () => {
      const refresh = forceRefresh.current;
      forceRefresh.current = false;
      const response = await fetch(
        `/api/bff/health/details?refresh=${refresh}`,
      );
      if (!response.ok) throw new Error("Falha na verificação");
      return response.json() as Promise<Health>;
    },
    enabled: canViewDetails,
    staleTime: 30_000,
  });
  const summary = useQuery({
    queryKey: ["admin-health-summary"],
    queryFn: async () => {
      const response = await fetch("/api/bff/health/summary");
      if (!response.ok) throw new Error("Falha no resumo do sistema");
      return response.json() as Promise<{
        checkedAt: string;
        status: "ok" | "attention";
        checksCount: number;
        attentionCount: number;
      }>;
    },
    enabled: !canViewDetails,
    staleTime: 30_000,
  });
  const attentionCount = canViewDetails
    ? (query.data?.attentionCount ??
      query.data?.checks.filter((item) => item.requiresAttention).length ??
      0)
    : (summary.data?.attentionCount ?? 0);

  const isLoading = canViewDetails ? query.isLoading : summary.isLoading;
  const isError = canViewDetails
    ? query.isError && !query.data
    : summary.isError && !summary.data;
  const checkedAt = canViewDetails
    ? query.data?.checkedAt
    : summary.data?.checkedAt;
  const refresh = () => {
    if (canViewDetails) {
      forceRefresh.current = true;
      void query
        .refetch()
        .then(() =>
          queryClient.invalidateQueries({ queryKey: ["admin-health-summary"] }),
        );
    } else {
      void summary.refetch();
    }
  };

  async function sendSmtpTestEmail() {
    const attemptedAt = new Date().toISOString();
    const startedAt = Date.now();
    setSmtpTest({ status: "sending", attemptedAt });
    try {
      await smtpTestMutation.mutateAsync();
      setSmtpTest({
        status: "accepted",
        attemptedAt: new Date().toISOString(),
        durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      setSmtpTest({
        status: "failed",
        attemptedAt,
        durationMs: Date.now() - startedAt,
        message: toApiError(error).message,
      });
    } finally {
      forceRefresh.current = true;
      await query.refetch();
      await queryClient.invalidateQueries({
        queryKey: ["admin-health-summary"],
      });
    }
  }

  return (
    <AdminPageLayout
      footer={
        <EditorFooter
          onPrimary={refresh}
          primaryLabel={
            canViewDetails ? "Verificar novamente" : "Atualizar resumo"
          }
          isPrimaryLoading={query.isFetching || summary.isFetching}
        />
      }
    >
      <main className="mx-auto max-w-4xl space-y-5">
        <p className="text-sm text-muted-foreground">
          Veja se os serviços e as configurações necessárias ao site estão
          disponíveis. Abra cada item para consultar os detalhes técnicos
          disponíveis para seu perfil.
        </p>
        {isLoading ? (
          <AdminInlineSkeleton />
        ) : isError ? (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-card p-4"
          >
            <h2 className="font-medium">
              Não foi possível verificar o sistema
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Confira sua conexão com a API e tente novamente.
            </p>
          </div>
        ) : (
          (summary.data || (canViewDetails && query.data)) && (
            <>
              {((canViewDetails && query.isError && query.data) ||
                (!canViewDetails && summary.isError && summary.data)) && (
                <p
                  role="alert"
                  className="rounded-md border border-amber-300 bg-card p-3 text-sm text-amber-900"
                >
                  A atualização falhou. Exibindo o último resultado válido de{" "}
                  {formatAdminInstant(
                    (canViewDetails
                      ? query.data?.checkedAt
                      : summary.data?.checkedAt) ?? "",
                    timeZone,
                  )}
                  .
                </p>
              )}
              <section
                aria-live="polite"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"
              >
                <div>
                  <h2 className="font-semibold">
                    {attentionCount === 0
                      ? "Nenhum item exige atenção"
                      : `${attentionCount} ${attentionCount === 1 ? "item precisa" : "itens precisam"} de atenção`}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Última verificação em{" "}
                    {formatAdminInstant(checkedAt, timeZone)}
                    {canViewDetails && query.data
                      ? ` · ${query.data.durationMs} ms`
                      : ` · ${summary.data?.checksCount ?? 0} verificações`}
                  </p>
                  {canViewDetails && query.data?._mock && (
                    <p className="mt-1 text-sm text-amber-700">
                      Dados demonstrativos: a disponibilidade real dos serviços
                      não é consultada neste modo.
                    </p>
                  )}
                </div>
                {attentionCount > 0 && (
                  <AlertTriangle
                    aria-label="Há itens que precisam de atenção"
                    className="size-5 text-amber-700"
                  />
                )}
              </section>
              {canViewDetails && query.data && (
                <ul className="space-y-3">
                  {query.data.checks
                    .slice()
                    .sort(
                      (a, b) =>
                        Number(b.requiresAttention) -
                        Number(a.requiresAttention),
                    )
                    .map((check) => (
                      <li
                        key={check.id}
                        className="rounded-lg border bg-card p-4"
                      >
                        <div className="flex items-start gap-3">
                          <StatusIcon status={check.status} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h2 className="font-medium">{check.name}</h2>
                              <span className="text-sm font-medium">
                                {statusLabels[check.status]}
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {check.message}
                            </p>
                            {check.suggestion && (
                              <p className="mt-2 text-sm">
                                Próxima ação: {check.suggestion}
                              </p>
                            )}
                            <details className="mt-3 border-t pt-3">
                              <summary className="cursor-pointer text-sm text-cms-primary">
                                Ver detalhes técnicos
                              </summary>
                              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                                <p>{check.details}</p>
                                {check.environmentVariables && (
                                  <p>
                                    Variáveis relacionadas:{" "}
                                    {check.environmentVariables.join(", ")}
                                  </p>
                                )}
                                {check.checkedAt && (
                                  <p>
                                    Horário:{" "}
                                    {formatAdminInstant(
                                      check.checkedAt,
                                      timeZone,
                                    )}
                                  </p>
                                )}
                                {check.durationMs !== null && (
                                  <p>Duração: {check.durationMs} ms</p>
                                )}
                                {check.documentationUrl && (
                                  <a
                                    className="inline-block text-cms-primary underline underline-offset-2"
                                    href={check.documentationUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    Consultar documentação técnica
                                  </a>
                                )}
                              </div>
                            </details>
                            {check.name === "Conexão SMTP" &&
                              canOpenMailpitInbox(
                                localHost,
                                check.smtpDestination,
                              ) && (
                                <a
                                  className="mt-3 inline-block text-sm text-cms-primary underline underline-offset-2"
                                  href="http://localhost:8025"
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Abrir caixa do Mailpit local
                                </a>
                              )}
                            {check.name === "Conexão SMTP" && (
                              <div className="mt-4 space-y-3 border-t pt-3">
                                <div>
                                  <h3 className="text-sm font-medium">
                                    SMTP e teste de envio
                                  </h3>
                                  <p className="mt-1 text-sm">
                                    Destino ativo na API:{" "}
                                    {formatSmtpDestination(
                                      check.smtpDestination,
                                    )}
                                  </p>
                                  <p className="mt-1 text-sm text-muted-foreground">
                                    O teste usa esse destino e envia uma
                                    mensagem simples para o e-mail da sua conta:{" "}
                                    {profile.data?.email ??
                                      "conta administrativa"}
                                    .
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void sendSmtpTestEmail()}
                                  disabled={
                                    smtpTestMutation.isPending ||
                                    !profile.data?.email ||
                                    !check.smtpDestination ||
                                    query.data?._mock
                                  }
                                  className="rounded-md border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {smtpTestMutation.isPending
                                    ? "Enviando teste..."
                                    : "Enviar e-mail de teste"}
                                </button>
                                {query.data?._mock && (
                                  <p className="text-sm text-amber-700">
                                    O envio real está desativado no modo de
                                    demonstração.
                                  </p>
                                )}
                                {smtpTest && (
                                  <div
                                    role={
                                      smtpTest.status === "failed"
                                        ? "alert"
                                        : "status"
                                    }
                                    aria-live="polite"
                                    className={`rounded-md border p-3 text-sm ${
                                      smtpTest.status === "failed"
                                        ? "border-amber-300 bg-amber-50 text-amber-950"
                                        : "bg-muted/40"
                                    }`}
                                  >
                                    <p className="font-medium">
                                      {smtpTest.status === "sending"
                                        ? "Aguardando resposta do servidor SMTP..."
                                        : smtpTest.status === "accepted"
                                          ? "O servidor SMTP aceitou a mensagem."
                                          : "Não foi possível enviar o e-mail de teste."}
                                    </p>
                                    {smtpTest.status === "accepted" && (
                                      <p className="mt-1">
                                        Confira a caixa de entrada ou o painel
                                        do provedor. A aceitação pelo SMTP não
                                        confirma a entrega final.
                                      </p>
                                    )}
                                    {smtpTest.message && (
                                      <p className="mt-1">{smtpTest.message}</p>
                                    )}
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      Última tentativa:{" "}
                                      {formatAdminInstant(
                                        smtpTest.attemptedAt,
                                        timeZone,
                                      )}
                                      {smtpTest.durationMs !== undefined
                                        ? ` · ${smtpTest.durationMs} ms`
                                        : ""}
                                    </p>
                                  </div>
                                )}
                                {check.emailDelivery && (
                                  <section className="space-y-2 rounded-md border p-3 text-sm">
                                    <h4 className="font-medium">
                                      Fila e histórico de envios
                                    </h4>
                                    <p>
                                      {check.emailDelivery.pendingCount} e-mails
                                      pendentes ·{" "}
                                      {check.emailDelivery.failedCount} falhas
                                      retidas (30 dias)
                                    </p>
                                    {check.emailDelivery.lastFailure && (
                                      <p className="text-muted-foreground">
                                        Último erro de envio:{" "}
                                        {formatAdminInstant(
                                          check.emailDelivery.lastFailure
                                            .lastErrorAt,
                                          timeZone,
                                        )}{" "}
                                        · tentativa{" "}
                                        {
                                          check.emailDelivery.lastFailure
                                            .attempts
                                        }
                                        {check.emailDelivery.lastFailure
                                          .responseCode
                                          ? ` · SMTP ${check.emailDelivery.lastFailure.responseCode}`
                                          : ""}
                                        {check.emailDelivery.lastFailure
                                          .errorCode
                                          ? ` · ${check.emailDelivery.lastFailure.errorCode}`
                                          : ""}
                                        {check.emailDelivery.lastFailure.command
                                          ? ` · ${check.emailDelivery.lastFailure.command}`
                                          : ""}
                                      </p>
                                    )}
                                    {check.emailDelivery.lastTest && (
                                      <p className="text-muted-foreground">
                                        Último teste SMTP:{" "}
                                        {check.emailDelivery.lastTest.status ===
                                        "accepted"
                                          ? "aceito pelo servidor"
                                          : "falhou"}{" "}
                                        ·{" "}
                                        {formatAdminInstant(
                                          check.emailDelivery.lastTest.testedAt,
                                          timeZone,
                                        )}{" "}
                                        ·{" "}
                                        {
                                          check.emailDelivery.lastTest
                                            .durationMs
                                        }{" "}
                                        ms
                                        {check.emailDelivery.lastTest
                                          .responseCode
                                          ? ` · SMTP ${check.emailDelivery.lastTest.responseCode}`
                                          : ""}
                                        {check.emailDelivery.lastTest.errorCode
                                          ? ` · ${check.emailDelivery.lastTest.errorCode}`
                                          : ""}
                                        {check.emailDelivery.lastTest.command
                                          ? ` · ${check.emailDelivery.lastTest.command}`
                                          : ""}
                                      </p>
                                    )}
                                  </section>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                </ul>
              )}
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                As verificações mostram a comunicação e a configuração no
                momento do teste. Elas não representam um percentual de uptime
                externo.
              </p>
            </>
          )
        )}
      </main>
    </AdminPageLayout>
  );
}
