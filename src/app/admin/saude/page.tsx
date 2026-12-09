"use client";

import { useQuery } from "@tanstack/react-query";
import { useGetApiAuthMe } from "@/api/stetsom";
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
import { useState } from "react";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";

type CheckStatus =
  | "configured"
  | "verified"
  | "failed"
  | "stale"
  | "not_configured";
type Health = {
  _mock?: boolean;
  checkedAt: string;
  durationMs: number;
  checks: {
    name: string;
    status: CheckStatus;
    message: string;
    details: string;
    suggestion?: string;
    environmentVariables?: string[];
    documentationUrl?: string;
    checkedAt: string | null;
    durationMs: number | null;
  }[];
};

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
  const timeZone = useAdminTimeZone();
  const profile = useGetApiAuthMe();
  const canViewDetails =
    profile.data?.role === "ADMIN" || profile.data?.role === "SUPER_ADMIN";
  const [refreshVersion, setRefreshVersion] = useState(0);
  const query = useQuery({
    queryKey: ["admin-health", refreshVersion],
    queryFn: async () => {
      const response = await fetch("/api/bff/health/details?refresh=true");
      if (!response.ok) throw new Error("Falha na verificação");
      return response.json() as Promise<Health>;
    },
    enabled: canViewDetails,
    staleTime: 30_000,
  });
  const summary = useQuery({
    queryKey: ["admin-health-summary", refreshVersion],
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
    enabled: canViewDetails ? Boolean(query.data) : true,
    staleTime: 30_000,
  });
  const attentionCount =
    summary.data?.attentionCount ??
    query.data?.checks.filter(
      (item) => item.status === "failed" || item.status === "stale",
    ).length ??
    0;

  const isLoading = canViewDetails ? query.isLoading : summary.isLoading;
  const isError = canViewDetails ? query.isError : summary.isError;
  const checkedAt = summary.data?.checkedAt ?? query.data?.checkedAt;

  return (
    <AdminPageLayout
      footer={
        <EditorFooter
          onPrimary={() => setRefreshVersion((version) => version + 1)}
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
          disponíveis.
          {canViewDetails
            ? " Os detalhes técnicos ficam dentro de cada item."
            : " Os detalhes técnicos estão disponíveis para administradores."}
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
                  {query.data.checks.map((check) => (
                    <li
                      key={check.name}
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
