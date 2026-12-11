import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { ProductEditorLayout } from "@/app/admin/_components/product-wizard/product-editor-layout";

/** Loading placeholder for route transitions inside the CMS shell. */
export function AdminRouteSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando página"
      className="flex min-h-0 flex-1 flex-col"
    >
      <span className="sr-only">Carregando página…</span>
      <div className="flex shrink-0 flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <Skeleton className="h-10 w-full sm:w-72" />
          <Skeleton className="h-9 w-full sm:w-28" />
          <Skeleton className="h-9 w-full sm:w-28" />
        </div>
        <Skeleton className="h-10 w-full sm:w-36" />
      </div>
      <div className="min-h-0 flex-1 overflow-auto rounded-card border border-border bg-card shadow-cms-card">
        <table aria-hidden="true" className="w-full text-sm">
          <thead className="sticky top-0 bg-muted shadow-sm">
            <tr>
              {Array.from({ length: 4 }, (_, index) => (
                <th key={index} className="px-4 py-3 text-left">
                  <Skeleton className="h-3 w-24 max-w-full" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }, (_, rowIndex) => (
              <tr key={rowIndex} className="border-t border-border">
                {Array.from({ length: 4 }, (_, columnIndex) => (
                  <td key={columnIndex} className="px-4 py-3">
                    <Skeleton
                      className={cn(
                        "h-4 max-w-full",
                        columnIndex === 0 ? "w-40" : "w-24",
                        rowIndex % 2 === 1 && columnIndex > 0 && "w-16",
                      )}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminLibraryRouteSkeleton({
  showFilters = true,
}: {
  showFilters?: boolean;
}) {
  return (
    <AdminPageLayout
      header={
        <div
          aria-hidden="true"
          className="flex shrink-0 flex-wrap items-center gap-3 border-b bg-card px-5 py-3"
        >
          <Skeleton className="h-10 w-full sm:w-72" />
          <Skeleton className="h-4 w-20" />
          <div className="ml-auto flex w-full items-center justify-end gap-2 sm:w-auto">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
      }
      contentClassName="px-5 py-5"
    >
      <div role="status" aria-label="Carregando biblioteca">
        <span className="sr-only">Carregando biblioteca…</span>
        {showFilters && (
          <section
            aria-hidden="true"
            className="mb-5 space-y-3 rounded-lg border border-border bg-card p-3"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Skeleton className="h-9 w-full sm:w-48" />
              <Skeleton className="h-9 w-full sm:w-40" />
              <Skeleton className="h-9 w-24" />
            </div>
            <Skeleton className="h-3 w-80 max-w-full" />
          </section>
        )}
        <AdminAssetGridSkeleton announce={false} />
      </div>
    </AdminPageLayout>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div role="status" aria-label="Carregando painel" className="space-y-4">
      <span className="sr-only">Carregando painel…</span>
      <div
        aria-hidden="true"
        className="mx-auto w-full max-w-[1440px] space-y-4"
      >
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-2">
            <Skeleton className="h-9 w-56 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-10 w-full sm:w-64" />
        </header>

        <section className="grid items-stretch gap-4 lg:grid-cols-[minmax(190px,0.8fr)_minmax(280px,1.5fr)_minmax(270px,310px)]">
          <HomeStatCardSkeleton />
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-9 w-32" />
            </div>
            <Skeleton className="h-28 w-full rounded-lg" />
          </div>
          <HomeStatCardSkeleton />
        </section>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(270px,310px)]">
          <div className="min-w-0 space-y-4">
            <section className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-6 w-44" />
                  <Skeleton className="h-4 w-72 max-w-full" />
                </div>
                <Skeleton className="h-8 w-24" />
              </div>
              <div className="grid h-36 grid-cols-12 items-end gap-1 border-b border-border px-1 sm:h-40 sm:gap-2">
                {Array.from({ length: 12 }, (_, index) => (
                  <div key={index} className="flex h-full items-end gap-0.5">
                    <Skeleton
                      className="min-h-1 flex-1 rounded-t-sm"
                      style={{
                        height: `${[35, 60, 42, 72, 48, 88, 55, 76, 46, 68, 52, 82][index]}%`,
                      }}
                    />
                    <Skeleton
                      className="min-h-1 flex-1 rounded-t-sm"
                      style={{
                        height: `${[20, 42, 30, 50, 32, 60, 42, 55, 35, 48, 36, 58][index]}%`,
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-12 gap-1">
                {Array.from({ length: 12 }, (_, index) => (
                  <Skeleton
                    key={index}
                    className="mx-auto h-3 w-6 max-w-full"
                  />
                ))}
              </div>
            </section>

            <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-6 w-28" />
                <Skeleton className="h-4 w-20" />
              </div>
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-11 w-full" />
              ))}
            </section>
          </div>

          <aside className="min-w-0 space-y-4">
            <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
              <Skeleton className="h-6 w-32" />
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-11 w-full rounded-lg" />
              ))}
            </section>
            <section className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-3 w-16" />
              </div>
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-2 border-t border-border/70 py-2 first:border-0"
                >
                  <div className="space-y-1">
                    <Skeleton className="mx-auto h-3 w-7" />
                    <Skeleton className="mx-auto h-6 w-8" />
                  </div>
                  <div className="space-y-1">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function HomeStatCardSkeleton() {
  return (
    <section className="flex min-h-[132px] flex-col rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-9 w-20" />
      </div>
      <div className="mt-2 flex flex-1 flex-col justify-center gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-20" />
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-9 w-16" />
      </div>
    </section>
  );
}

export function AdminProductWizardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando editor do produto"
      className="h-full min-h-0"
    >
      <span className="sr-only">Carregando editor do produto…</span>
      <div
        aria-hidden="true"
        className="flex min-h-[60vh] flex-col gap-4 lg:min-h-0 lg:flex-row"
      >
        <div className="flex min-h-80 flex-1 flex-col gap-3 rounded-card border border-border bg-card p-4 lg:min-h-0">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-64 max-w-full" />
          <Skeleton className="min-h-52 flex-1 rounded-lg" />
        </div>
        <div className="flex min-h-72 flex-1 flex-col gap-4 rounded-card border border-border bg-card p-4 lg:min-h-0 lg:max-w-xl">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
    </div>
  );
}

export function AdminProductWizardFooterSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex justify-end gap-2 border-t border-border bg-card px-4 py-3"
    >
      <Skeleton className="h-10 w-24" />
      <Skeleton className="h-10 w-32" />
    </div>
  );
}

export function AdminPageEditorSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando editor da página"
      className="h-full min-h-0"
    >
      <span className="sr-only">Carregando editor da página…</span>
      <ProductEditorLayout
        preview={
          <Skeleton aria-hidden="true" className="h-full min-h-48 w-full" />
        }
        panel={
          <div aria-hidden="true" className="flex h-full flex-col gap-3 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        }
      />
    </div>
  );
}

/** Loading placeholder that follows the shared CMS editor section pattern. */
export function AdminFormSkeleton({ sections = 3 }: { sections?: number }) {
  return (
    <div role="status" aria-label="Carregando formulário" className="space-y-4">
      <span className="sr-only">Carregando formulário…</span>
      {Array.from({ length: sections }, (_, sectionIndex) => (
        <section
          key={sectionIndex}
          aria-hidden="true"
          className="overflow-hidden rounded-card border border-border bg-card"
        >
          <div className="border-b border-border px-4 py-3 sm:px-6">
            <Skeleton className="h-4 w-36 max-w-full" />
            <Skeleton className="mt-2 h-3 w-64 max-w-full" />
          </div>
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            {sectionIndex === 0 && (
              <Skeleton className="h-28 w-full sm:col-span-2" />
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

export function AdminEditorFooterSkeleton({
  back = true,
  secondary = false,
}: {
  back?: boolean;
  secondary?: boolean;
} = {}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center gap-3 border-t border-border bg-card px-4 py-3 sm:px-6",
        back ? "justify-between" : "justify-end",
      )}
    >
      {back && <Skeleton className="h-10 w-24" />}
      <div className="flex items-center gap-2">
        {secondary && <Skeleton className="h-10 w-24" />}
        <Skeleton className="h-10 w-32" />
      </div>
    </div>
  );
}

/** Compact placeholder for data loaded within an already-rendered screen. */
export function AdminInlineSkeleton({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Carregando conteúdo"
      className={cn("space-y-3", className)}
    >
      <span className="sr-only">Carregando conteúdo…</span>
      <Skeleton aria-hidden="true" className="h-5 w-40 max-w-full" />
      <Skeleton aria-hidden="true" className="h-20 w-full" />
    </div>
  );
}

export function AdminAssetGridSkeleton({
  announce = true,
}: {
  announce?: boolean;
}) {
  return (
    <div
      role={announce ? "status" : undefined}
      aria-label={announce ? "Carregando arquivos" : undefined}
    >
      {announce && <span className="sr-only">Carregando arquivos…</span>}
      <div
        aria-hidden="true"
        className="grid grid-cols-[repeat(auto-fill,minmax(180px,240px))] justify-center gap-4"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <article
            key={index}
            className="group relative flex w-full flex-col overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-muted">
              <Skeleton className="size-full rounded-none" />
            </div>
            <div className="min-w-0 space-y-2 border-t border-border px-3 py-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function AdminAssetTableSkeleton() {
  return (
    <div role="status" aria-label="Carregando tabela de arquivos">
      <span className="sr-only">Carregando arquivos…</span>
      <div className="min-h-0 overflow-x-auto rounded-card border border-border bg-card">
        <table aria-hidden="true" className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              {Array.from({ length: 5 }, (_, index) => (
                <th key={index} className="px-4 py-3 text-left">
                  <Skeleton className="h-3 w-20 max-w-full" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }, (_, rowIndex) => (
              <tr key={rowIndex} className="border-t border-border">
                {Array.from({ length: 5 }, (_, columnIndex) => (
                  <td key={columnIndex} className="px-4 py-3">
                    <Skeleton
                      className={cn(
                        "h-4 max-w-full",
                        columnIndex === 0 ? "w-40" : "w-24",
                        rowIndex % 2 === 1 && columnIndex > 0 && "w-16",
                      )}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminLoginSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando acesso"
      className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-4 py-8"
    >
      <span className="sr-only">Carregando acesso…</span>
      <div
        aria-hidden="true"
        className="flex w-full max-w-224.5 overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
      >
        <div className="flex w-full flex-col justify-center gap-4 p-7 sm:p-12 md:w-1/2 lg:p-14">
          <Skeleton className="h-8 w-52 max-w-full" />
          <Skeleton className="h-4 w-64 max-w-full" />
          <Skeleton className="mt-3 h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="mt-2 h-11 w-full" />
        </div>
        <Skeleton className="hidden min-h-[32rem] flex-1 rounded-none md:block" />
      </div>
    </div>
  );
}

export function AdminAnalyticsSkeleton({
  context = "overview",
  hasSelectedContent = false,
}: {
  context?: "overview" | "page" | "product" | "material";
  hasSelectedContent?: boolean;
} = {}) {
  return (
    <div
      role="status"
      aria-label="Carregando relatório"
      className="mx-auto w-full max-w-7xl space-y-6"
    >
      <span className="sr-only">Carregando relatório…</span>
      <div
        aria-hidden="true"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {Array.from({ length: context === "overview" ? 4 : 1 }, (_, index) => (
          <Skeleton
            key={index}
            className={cn(
              "h-28 rounded-card",
              context !== "overview" && "sm:col-span-2",
            )}
          />
        ))}
        {context !== "overview" && hasSelectedContent && (
          <Skeleton className="h-28 rounded-card" />
        )}
      </div>
      {context === "overview" && (
        <div
          aria-hidden="true"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-card" />
          ))}
        </div>
      )}
      <Skeleton aria-hidden="true" className="h-64 w-full rounded-card" />
      <Skeleton aria-hidden="true" className="h-44 w-full rounded-card" />
    </div>
  );
}

export function AdminHealthSkeleton() {
  return (
    <div
      role="status"
      aria-label="Verificando serviços"
      className="mx-auto w-full max-w-4xl space-y-5"
    >
      <span className="sr-only">Verificando serviços…</span>
      <div aria-hidden="true" className="space-y-2">
        <Skeleton className="h-4 w-full max-w-2xl" />
        <Skeleton className="h-4 w-3/4 max-w-xl" />
      </div>
      <div aria-hidden="true" className="space-y-3">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-20 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function AdminStyleguideSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando guia visual"
      className="space-y-8"
    >
      <span className="sr-only">Carregando guia visual…</span>
      <section aria-hidden="true" className="space-y-3">
        <Skeleton className="h-4 w-40" />
        <div className="rounded-card border border-border bg-card p-5">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="mt-3 h-4 w-48" />
          <Skeleton className="mt-2 h-4 w-32" />
        </div>
      </section>
      <section aria-hidden="true" className="space-y-3">
        <Skeleton className="h-4 w-24" />
        <div className="grid gap-3 rounded-card border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-8 lg:grid-cols-2">
        {Array.from({ length: 3 }, (_, index) => (
          <section key={index} aria-hidden="true" className="space-y-3">
            <Skeleton className="h-4 w-32" />
            <div className="space-y-4 rounded-card border border-border bg-card p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
