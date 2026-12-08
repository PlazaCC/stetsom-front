"use client";

import {
  useGetApiAuthMe,
  useGetApiCategoriesAdmin,
  useGetApiConfig,
  useGetApiProductsAdmin,
} from "@/api/stetsom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  CircleHelp,
  HeartPulse,
  Layers3,
  PackagePlus,
  Share2,
  type LucideIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CheckStatus =
  | "checking"
  | "ready"
  | "attention"
  | "recommended"
  | "unavailable";
type HealthDetails = {
  checks: Array<{
    status: string;
    suggestion?: string;
  }>;
};

type GuideItem = {
  id: string;
  title: string;
  description: string;
  action: string;
  href: string;
  status: CheckStatus;
  statusLabel: string;
  icon: LucideIcon;
  guidance?: string;
};

const STATUS_STYLE: Record<CheckStatus, string> = {
  checking: "border-border bg-muted/50 text-muted-foreground",
  ready:
    "border-emerald-300/70 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-200",
  attention:
    "border-amber-300/70 bg-amber-50/70 text-amber-950 dark:bg-amber-950/25 dark:text-amber-100",
  recommended:
    "border-blue-300/70 bg-blue-50/70 text-blue-950 dark:bg-blue-950/25 dark:text-blue-100",
  unavailable: "border-border bg-muted/50 text-muted-foreground",
};

function StatusIndicatorIcon({
  status,
  className,
}: {
  status: CheckStatus;
  className: string;
}) {
  if (status === "ready")
    return <CheckCircle2 aria-hidden="true" className={className} />;
  if (status === "attention")
    return <AlertTriangle aria-hidden="true" className={className} />;
  if (status === "recommended" || status === "unavailable")
    return <CircleHelp aria-hidden="true" className={className} />;
  return <HeartPulse aria-hidden="true" className={className} />;
}

export function AdminHomeAlerts() {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const profile = useGetApiAuthMe();
  const canInspectHealth =
    profile.data?.role === "ADMIN" || profile.data?.role === "SUPER_ADMIN";
  const config = useGetApiConfig();
  const categories = useGetApiCategoriesAdmin({ query: { staleTime: 60_000 } });
  const products = useGetApiProductsAdmin(
    { page: 1, pageSize: 1 },
    { query: { staleTime: 60_000 } },
  );
  const health = useQuery({
    queryKey: ["admin-health-summary"],
    queryFn: async () => {
      const response = await fetch("/api/bff/health/summary");
      if (!response.ok) throw new Error("Falha no resumo do sistema");
      return response.json() as Promise<{
        status: "ok" | "attention";
        attentionCount: number;
      }>;
    },
    staleTime: 30_000,
  });
  const healthDetails = useQuery({
    queryKey: ["admin-health-details", "home-guide"],
    queryFn: async () => {
      const response = await fetch("/api/bff/health/details");
      if (!response.ok) throw new Error("Falha nos detalhes de saúde");
      return response.json() as Promise<HealthDetails>;
    },
    enabled: canInspectHealth && open && (health.data?.attentionCount ?? 0) > 0,
    staleTime: 30_000,
  });

  const totalProducts = products.data?.total ?? 0;
  const hasCompanyBasics = Boolean(
    config.data?.company_name.trim() && config.data?.company_email.trim(),
  );
  const hasSocialLink = Boolean(
    config.data?.social_instagram?.trim() ||
    config.data?.social_facebook?.trim() ||
    config.data?.social_youtube?.trim() ||
    config.data?.social_linkedin?.trim(),
  );
  const categoryCount = categories.data?.length ?? 0;
  const firstHealthSuggestion = healthDetails.data?.checks.find(
    (check) =>
      check.suggestion &&
      check.status !== "verified" &&
      check.status !== "configured",
  )?.suggestion;

  const items = useMemo<GuideItem[]>(() => {
    const healthStatus: CheckStatus = health.isLoading
      ? "checking"
      : health.isError
        ? "unavailable"
        : (health.data?.attentionCount ?? 0) > 0
          ? "attention"
          : "ready";
    const companyStatus: CheckStatus = config.isLoading
      ? "checking"
      : config.isError
        ? "unavailable"
        : hasCompanyBasics
          ? "ready"
          : "attention";
    const categoryStatus: CheckStatus = categories.isLoading
      ? "checking"
      : categories.isError
        ? "unavailable"
        : categoryCount > 0
          ? "ready"
          : "attention";
    const productStatus: CheckStatus = products.isLoading
      ? "checking"
      : products.isError
        ? "unavailable"
        : totalProducts > 0
          ? "ready"
          : "attention";
    const socialStatus: CheckStatus = config.isLoading
      ? "checking"
      : config.isError
        ? "unavailable"
        : hasSocialLink
          ? "ready"
          : "recommended";

    return [
      {
        id: "health",
        title: "Saúde do sistema",
        description:
          healthStatus === "attention"
            ? `${health.data?.attentionCount ?? 0} verificações precisam de atenção para manter os serviços essenciais disponíveis.`
            : "Acompanhe a disponibilidade dos serviços e as configurações essenciais da aplicação.",
        action: "Ver saúde do sistema",
        href: "/admin/saude",
        status: healthStatus,
        statusLabel:
          healthStatus === "ready"
            ? "Tudo em ordem"
            : healthStatus === "attention"
              ? "Requer atenção"
              : healthStatus === "unavailable"
                ? "Não foi possível verificar"
                : "Verificando",
        icon: HeartPulse,
        guidance: firstHealthSuggestion,
      },
      {
        id: "company",
        title: "Dados da empresa",
        description:
          "Nome e e-mail de contato identificam sua empresa no site e nos canais de atendimento.",
        action: "Configurar empresa",
        href: "/admin/configuracoes/empresa",
        status: companyStatus,
        statusLabel:
          companyStatus === "ready"
            ? "Configurado"
            : companyStatus === "attention"
              ? "Falta configurar"
              : companyStatus === "unavailable"
                ? "Não foi possível verificar"
                : "Verificando",
        icon: Building2,
      },
      {
        id: "categories",
        title: "Categorias do catálogo",
        description:
          categoryCount > 0
            ? `${categoryCount} ${categoryCount === 1 ? "categoria está" : "categorias estão"} disponível(is) para organizar os produtos.`
            : "As categorias ajudam clientes a encontrar os produtos no catálogo.",
        action: "Gerenciar categorias",
        href: "/admin/categorias",
        status: categoryStatus,
        statusLabel:
          categoryStatus === "ready"
            ? "Configurado"
            : categoryStatus === "attention"
              ? "Adicione uma categoria"
              : categoryStatus === "unavailable"
                ? "Não foi possível verificar"
                : "Verificando",
        icon: Layers3,
      },
      {
        id: "product",
        title: "Primeiro produto",
        description: products.isError
          ? "Não foi possível verificar os produtos cadastrados. Consulte a listagem para continuar."
          : totalProducts > 0
            ? `${totalProducts.toLocaleString("pt-BR")} ${totalProducts === 1 ? "produto cadastrado" : "produtos cadastrados"} no catálogo.`
            : "Cadastre um produto para começar a montar o catálogo do site.",
        action:
          totalProducts > 0 || products.isError
            ? "Abrir produtos"
            : "Cadastrar produto",
        href:
          totalProducts > 0 || products.isError
            ? "/admin/produtos"
            : "/admin/produtos/novo",
        status: productStatus,
        statusLabel:
          productStatus === "ready"
            ? "Configurado"
            : productStatus === "attention"
              ? "Cadastre o primeiro"
              : productStatus === "unavailable"
                ? "Não foi possível verificar"
                : "Verificando",
        icon: PackagePlus,
      },
      {
        id: "social",
        title: "Redes sociais",
        description:
          "Adicione os canais oficiais para aproximar visitantes da sua marca.",
        action: "Adicionar redes sociais",
        href: "/admin/configuracoes/redes-sociais",
        status: socialStatus,
        statusLabel:
          socialStatus === "ready"
            ? "Configurado"
            : socialStatus === "recommended"
              ? "Recomendado"
              : socialStatus === "unavailable"
                ? "Não foi possível verificar"
                : "Verificando",
        icon: Share2,
      },
    ];
  }, [
    categories.isError,
    categories.isLoading,
    categoryCount,
    config.isError,
    config.isLoading,
    firstHealthSuggestion,
    hasCompanyBasics,
    hasSocialLink,
    health.data,
    health.isError,
    health.isLoading,
    products.isError,
    products.isLoading,
    totalProducts,
  ]);

  const orderedItems = [...items].sort((a, b) => {
    const priority: Record<CheckStatus, number> = {
      attention: 0,
      unavailable: 1,
      recommended: 2,
      checking: 3,
      ready: 4,
    };
    return priority[a.status] - priority[b.status];
  });
  const item = orderedItems[Math.min(activeIndex, orderedItems.length - 1)];
  const actionCount = items.filter(
    (entry) => entry.status === "attention" || entry.status === "unavailable",
  ).length;
  const recommendationCount = items.filter(
    (entry) => entry.status === "recommended",
  ).length;
  const essentials = items.filter((entry) => entry.id !== "social");
  const completed = essentials.filter(
    (entry) => entry.status === "ready",
  ).length;
  const checking =
    health.isLoading ||
    config.isLoading ||
    categories.isLoading ||
    products.isLoading;
  const GuideIcon = item.icon;

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${actionCount > 0 ? STATUS_STYLE.attention : recommendationCount > 0 ? STATUS_STYLE.recommended : checking ? STATUS_STYLE.checking : STATUS_STYLE.ready}`}
      >
        {actionCount > 0 ? (
          <AlertTriangle aria-hidden="true" className="size-4" />
        ) : checking ? (
          <HeartPulse aria-hidden="true" className="size-4" />
        ) : (
          <CheckCircle2 aria-hidden="true" className="size-4" />
        )}
        {checking
          ? "Verificando"
          : actionCount > 0
            ? `${actionCount} ${actionCount === 1 ? "alerta" : "alertas"}`
            : recommendationCount > 0
              ? `${recommendationCount} ${recommendationCount === 1 ? "sugestão" : "sugestões"}`
              : "Tudo certo"}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[min(94vw,760px)] gap-0 p-0">
          <DialogHeader className="border-b border-border px-5 py-4 pr-12 sm:px-6">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <HeartPulse
                aria-hidden="true"
                className="size-5 text-cms-primary"
              />
              Primeiros passos da aplicação
            </DialogTitle>
            <DialogDescription>
              Confira os itens essenciais e abra cada área para concluir a
              configuração.
            </DialogDescription>
            <p className="text-xs font-medium text-muted-foreground">
              {completed} de {essentials.length} etapas básicas prontas
              {recommendationCount > 0
                ? ` · ${recommendationCount} recomendação opcional`
                : ""}
            </p>
          </DialogHeader>

          <DialogBody className="space-y-4 p-5 sm:p-6">
            <section
              aria-live="polite"
              className={`rounded-xl border p-4 sm:p-5 ${STATUS_STYLE[item.status]}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background/75">
                    <GuideIcon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm leading-6 opacity-90">
                      {item.description}
                    </p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-background/75 px-2.5 py-1 text-xs font-medium">
                  <StatusIndicatorIcon
                    status={item.status}
                    className="size-3.5"
                  />
                  {item.statusLabel}
                </span>
              </div>
              {item.guidance && item.status === "attention" && (
                <p className="mt-3 rounded-lg bg-background/70 px-3 py-2 text-sm leading-6">
                  <span className="font-semibold">Próximo passo:</span>{" "}
                  {item.guidance}
                </p>
              )}
              <Link
                href={item.href}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md bg-cms-primary px-3.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                onClick={() => setOpen(false)}
              >
                {item.action}{" "}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </section>

            <div className="flex items-center justify-between gap-3">
              <div
                className="flex items-center gap-1.5"
                aria-label="Etapas de configuração"
              >
                {orderedItems.map((entry, index) => (
                  <button
                    key={entry.id}
                    type="button"
                    aria-label={`Ver etapa ${index + 1}: ${entry.title}`}
                    aria-current={index === activeIndex ? "step" : undefined}
                    onClick={() => setActiveIndex(index)}
                    className="flex min-h-10 items-center px-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all ${index === activeIndex ? "w-7 bg-cms-primary" : entry.status === "ready" ? "w-2 bg-emerald-500" : "w-2 bg-muted-foreground/35"}`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {activeIndex + 1} de {orderedItems.length}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-label="Etapa anterior"
                  onClick={() =>
                    setActiveIndex(
                      (index) =>
                        (index - 1 + orderedItems.length) % orderedItems.length,
                    )
                  }
                  className="inline-flex size-10 items-center justify-center rounded-md border border-border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Próxima etapa"
                  onClick={() =>
                    setActiveIndex((index) => (index + 1) % orderedItems.length)
                  }
                  className="inline-flex size-10 items-center justify-center rounded-md border border-border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <ArrowRight aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
