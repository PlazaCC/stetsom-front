"use client";

import { useEffect, useState } from "react";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { useGetApiAuthMe } from "@/api/stetsom";
import {
  AdminInput,
  AdminLabel,
} from "@/app/admin/_components/crud/admin-input";
import { AdminFormField } from "@/app/admin/_components/crud/admin-form-field";
import { AdminFormSkeleton } from "@/app/admin/_components/crud/admin-skeletons";
import {
  AdminFormSection,
  AdminFormSectionContent,
} from "@/app/admin/_components/crud/admin-form-section";

type Settings = {
  ga4_enabled: boolean;
  ga4_measurement_id: string;
  plausible_enabled: boolean;
  plausible_domain: string;
};
type ProviderCheck = {
  provider: "ga4" | "plausible";
  status: "verified" | "failed" | "not_configured";
  message: string;
  checked_at: string;
  http_status?: number;
};
const empty: Settings = {
  ga4_enabled: false,
  ga4_measurement_id: "",
  plausible_enabled: false,
  plausible_domain: "",
};

export default function AnalyticsIntegrationsPage() {
  const [settings, setSettings] = useState(empty);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [state, setState] = useState("Carregando configurações…");
  const [checks, setChecks] = useState<ProviderCheck[] | null>(null);
  const [testing, setTesting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const currentUser = useGetApiAuthMe();
  const canManage =
    currentUser.data?.role === "ADMIN" ||
    currentUser.data?.role === "SUPER_ADMIN";
  useEffect(() => {
    void fetch("/api/bff/analytics/integrations")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        setSettings((await response.json()) as Settings);
        setHasLoaded(true);
        setState("");
      })
      .catch(() =>
        setState(
          "Não foi possível carregar as configurações. Verifique sua sessão e tente novamente.",
        ),
      );
  }, []);
  const canEdit = canManage && hasLoaded;
  const isSaving = state === "Salvando…";

  async function save() {
    if (!canEdit || isSaving) return;
    setState("Salvando…");
    let response: Response;
    try {
      response = await fetch("/api/bff/analytics/integrations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
    } catch {
      setState("Não foi possível salvar as configurações. Tente novamente.");
      return;
    }
    if (!response.ok) {
      const result = (await response.json().catch(() => null)) as {
        error?: { message?: string; fields?: Record<string, string> };
      } | null;
      setFieldErrors(result?.error?.fields ?? {});
      setState(
        result?.error?.message ?? "Não foi possível salvar as configurações.",
      );
      return;
    }
    setFieldErrors({});
    setState(
      "Configurações salvas. Os provedores só recebem eventos após o consentimento do visitante.",
    );
  }
  async function testProviders() {
    if (!canEdit) return;
    setTesting(true);
    setChecks(null);
    try {
      const response = await fetch("/api/bff/analytics/integrations/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as {
          error?: { message?: string; fields?: Record<string, string> };
        } | null;
        setFieldErrors(result?.error?.fields ?? {});
        setState(
          result?.error?.message ?? "Não foi possível testar as configurações.",
        );
        return;
      }
      setFieldErrors({});
      setChecks((await response.json()) as ProviderCheck[]);
    } catch {
      setState(
        "Não foi possível testar os provedores. Verifique sua sessão e tente novamente.",
      );
    } finally {
      setTesting(false);
    }
  }
  if (state.startsWith("Carregando")) {
    return (
      <AdminPageLayout
        footer={
          <EditorFooter
            onPrimary={() => void save()}
            primaryLabel="Salvar integrações"
            isPrimaryDisabled={!canEdit || isSaving}
          />
        }
      >
        <AdminFormSkeleton sections={3} />
      </AdminPageLayout>
    );
  }
  return (
    <AdminPageLayout
      footer={
        <EditorFooter
          onPrimary={() => void save()}
          primaryLabel="Salvar integrações"
          isPrimaryDisabled={!canEdit || isSaving}
        />
      }
    >
      <main className="space-y-5">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          className="space-y-4 pb-4"
        >
          <fieldset
            disabled={!canEdit}
            className="grid min-w-0 grid-cols-1 gap-4 border-0 p-0 lg:grid-cols-2"
          >
            <AdminFormSection title="Google Analytics 4" className="w-full">
              <AdminFormSectionContent className="gap-3">
                <AdminLabel variant="control" className="cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.ga4_enabled}
                    onChange={(e) => {
                      setFieldErrors((current) => ({
                        ...current,
                        ga4_measurement_id: "",
                      }));
                      setSettings({
                        ...settings,
                        ga4_enabled: e.target.checked,
                      });
                    }}
                  />
                  Ativar após consentimento do visitante
                </AdminLabel>
                <AdminFormField
                  label="ID de medição"
                  htmlFor="ga4-measurement-id"
                  error={fieldErrors.ga4_measurement_id}
                  errorId="ga4-measurement-id-error"
                >
                  <AdminInput
                    id="ga4-measurement-id"
                    placeholder="G-XXXXXXXXXX"
                    pattern="\s*[Gg]-[A-Za-z0-9]{5,20}\s*"
                    name="ga4_measurement_id"
                    data-field-path="ga4_measurement_id"
                    aria-describedby={
                      fieldErrors.ga4_measurement_id
                        ? "ga4-id-help ga4-measurement-id-error"
                        : "ga4-id-help"
                    }
                    aria-invalid={
                      Boolean(fieldErrors.ga4_measurement_id) || undefined
                    }
                    value={settings.ga4_measurement_id}
                    onChange={(e) => {
                      setChecks(null);
                      setFieldErrors((current) => ({
                        ...current,
                        ga4_measurement_id: "",
                      }));
                      setSettings({
                        ...settings,
                        ga4_measurement_id: e.target.value,
                      });
                    }}
                  />
                  <span
                    id="ga4-id-help"
                    className="text-xs text-muted-foreground"
                  >
                    ID do fluxo da Web.{" "}
                    <a
                      className="underline underline-offset-2"
                      href="https://support.google.com/analytics/answer/9539598?hl=pt-BR"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Encontrar no GA4
                    </a>
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Para registrar navegações, habilite visualizações de página
                    e mudanças no histórico em Medição otimizada.{" "}
                    <a
                      className="underline underline-offset-2"
                      href="https://support.google.com/analytics/answer/9216061?hl=pt-BR"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Ver documentação
                    </a>
                  </p>
                </AdminFormField>
              </AdminFormSectionContent>
            </AdminFormSection>
            <AdminFormSection title="Plausible" className="w-full">
              <AdminFormSectionContent className="gap-3">
                <AdminLabel variant="control" className="cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.plausible_enabled}
                    onChange={(e) => {
                      setFieldErrors((current) => ({
                        ...current,
                        plausible_domain: "",
                      }));
                      setSettings({
                        ...settings,
                        plausible_enabled: e.target.checked,
                      });
                    }}
                  />
                  Ativar após consentimento do visitante
                </AdminLabel>
                <AdminFormField
                  label="Domínio cadastrado"
                  htmlFor="plausible-domain"
                  error={fieldErrors.plausible_domain}
                  errorId="plausible-domain-error"
                >
                  <AdminInput
                    id="plausible-domain"
                    placeholder="stetsom.com.br"
                    pattern="\s*(?:[a-zA-Z0-9](?:[a-zA-Z0-9\x2d]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}\s*"
                    name="plausible_domain"
                    data-field-path="plausible_domain"
                    aria-describedby={
                      fieldErrors.plausible_domain
                        ? "plausible-domain-help plausible-domain-error"
                        : "plausible-domain-help"
                    }
                    aria-invalid={
                      Boolean(fieldErrors.plausible_domain) || undefined
                    }
                    value={settings.plausible_domain}
                    onChange={(e) => {
                      setChecks(null);
                      setFieldErrors((current) => ({
                        ...current,
                        plausible_domain: "",
                      }));
                      setSettings({
                        ...settings,
                        plausible_domain: e.target.value,
                      });
                    }}
                  />
                  <span
                    id="plausible-domain-help"
                    className="text-xs text-muted-foreground"
                  >
                    Domínio como cadastrado no Plausible, sem protocolo ou
                    caminho.{" "}
                    <a
                      className="underline underline-offset-2"
                      href="https://plausible.io/docs/add-website"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Ver documentação
                    </a>
                  </span>
                </AdminFormField>
              </AdminFormSectionContent>
            </AdminFormSection>
            <AdminFormSection
              title="Disponibilidade dos scripts"
              className="w-full lg:col-span-2"
            >
              <AdminFormSectionContent className="gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Verificado confirma resposta do script, não a coleta de
                      eventos. O teste não envia dados de visitantes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void testProviders()}
                    disabled={!canEdit || testing}
                    className="rounded-md border px-3 py-2 text-sm font-medium disabled:opacity-50"
                  >
                    {testing ? "Testando…" : "Testar configuração"}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Falhou indica formato inválido ou script indisponível; Não
                  configurado indica campo vazio. Para confirmar a coleta,
                  consulte{" "}
                  <a
                    className="underline underline-offset-2"
                    href="https://support.google.com/analytics/answer/9333790?hl=pt-BR"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Tempo real no GA4
                  </a>{" "}
                  e o guia de{" "}
                  <a
                    className="underline underline-offset-2"
                    href="https://plausible.io/docs/troubleshoot-integration"
                    target="_blank"
                    rel="noreferrer"
                  >
                    diagnóstico do Plausible
                  </a>
                  .
                </p>
                {checks?.map((check) => (
                  <div
                    key={check.provider}
                    className="rounded-md border p-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong>
                        {check.provider === "ga4"
                          ? "Google Analytics 4"
                          : "Plausible"}
                      </strong>
                      <span className="font-medium">
                        {check.status === "verified"
                          ? "Verificado"
                          : check.status === "failed"
                            ? "Falhou"
                            : "Não configurado"}
                      </span>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {check.message}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Verificado em{" "}
                      {new Date(check.checked_at).toLocaleString("pt-BR")}
                      {check.http_status ? ` · HTTP ${check.http_status}` : ""}
                    </p>
                  </div>
                ))}
              </AdminFormSectionContent>
            </AdminFormSection>
            {state && (
              <p role="status" className="text-sm text-muted-foreground">
                {state}
              </p>
            )}
          </fieldset>
        </form>
      </main>
    </AdminPageLayout>
  );
}
