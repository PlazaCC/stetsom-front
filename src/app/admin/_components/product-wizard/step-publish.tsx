"use client";

import { Switch } from "@/components/ui/switch";
import { AdminLabel } from "@/app/admin/_components/crud/admin-input";
import {
  DateTimePicker,
  dateTimeToLocalParts,
} from "@/components/ui/date-time-picker";
import { combineLaunchDate } from "./wizard-store";
import { cn } from "@/lib/utils";
import {
  CalendarDays,
  Layers,
  PackageCheck,
  Tag,
  type LucideIcon,
} from "lucide-react";
import type { WizardAction, WizardState } from "./wizard-store";

const LINE_OPTIONS = [
  { label: "Em linha", discontinued: false },
  { label: "Descontinuado", discontinued: true },
];

interface StepPublishProps {
  state: WizardState;
  dispatch: React.Dispatch<WizardAction>;
  compact?: boolean;
  timeZone?: string;
}

/** One publishing setting: title and hint on top, its control beneath. */
function PublishSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-md border border-border bg-card px-4 py-3.5">
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {description}
            </p>
          )}
          <div className="mt-3">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function StepPublish({
  state,
  dispatch,
  compact = false,
  timeZone = "America/Sao_Paulo",
}: StepPublishProps) {
  const launchISO = state.launch_date
    ? state.launch_instant ||
      combineLaunchDate(state.launch_date, state.launch_time, timeZone)
    : null;

  function setLaunchDateTime(value: string) {
    const parts = value
      ? dateTimeToLocalParts(value, timeZone)
      : { date: "", time: "" };
    dispatch({
      type: "patch_info",
      patch: {
        launch_date: parts.date,
        launch_time: parts.time,
        launch_instant: value,
      },
    });
  }

  return (
    <div className={cn("flex flex-col gap-3", !compact && "max-w-2xl")}>
      <PublishSection
        icon={CalendarDays}
        title="Data de lançamento"
        description="Deixe em branco para publicar imediatamente."
      >
        <DateTimePicker
          label="Data de lançamento"
          value={launchISO ?? ""}
          onChange={setLaunchDateTime}
          timeZone={timeZone}
          clearable
        />
      </PublishSection>

      <PublishSection
        icon={Tag}
        title="Situação"
        description="Marca o produto como fora de linha no site."
      >
        <div
          role="radiogroup"
          aria-label="Situação do produto"
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          {LINE_OPTIONS.map((opt) => {
            const checked = state.is_discontinued === opt.discontinued;
            return (
              <AdminLabel
                key={opt.label}
                variant="control"
                className="cursor-pointer"
              >
                <span
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full border",
                    checked ? "border-primary" : "border-border",
                  )}
                >
                  {checked && (
                    <span className="size-2 rounded-full bg-primary" />
                  )}
                </span>
                <input
                  type="radio"
                  name="publish-discontinued"
                  className="sr-only"
                  checked={checked}
                  onChange={() =>
                    dispatch({
                      type: "patch_info",
                      patch: { is_discontinued: opt.discontinued },
                    })
                  }
                />
                {opt.label}
              </AdminLabel>
            );
          })}
        </div>
      </PublishSection>

      <PublishSection
        icon={PackageCheck}
        title="Produto de exportação"
        description="Aparece na listagem de produtos de exportação."
      >
        <AdminLabel variant="control" className="cursor-pointer gap-2.5">
          <Switch
            size="sm"
            checked={state.is_export}
            onCheckedChange={(checked) =>
              dispatch({ type: "patch_info", patch: { is_export: checked } })
            }
          />
          Disponível para exportação
        </AdminLabel>
      </PublishSection>

      <PublishSection
        icon={Layers}
        title="Variações do produto"
        description="Edite as variações no passo Specs."
      >
        {state.variations.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {state.variations.map((variation) => (
              <span
                key={variation.id}
                className="rounded-md border border-border bg-muted/50 px-2 py-0.5 text-xs font-medium text-foreground"
              >
                {variation.label || "Sem nome"}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">—</p>
        )}
      </PublishSection>
    </div>
  );
}
