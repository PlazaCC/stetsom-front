"use client";

import {
  getGetApiConfigQueryKey,
  getGetApiContactDepartmentsQueryKey,
  patchApiConfig,
} from "@/api/stetsom";
import type { DepartmentConfigItem } from "@/api/stetsom/model";
import { AdminEmptyState } from "@/app/admin/_components/crud/admin-empty-state";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AdminInput as Input,
  AdminLabel,
} from "@/app/admin/_components/crud/admin-input";
import { Field, FieldDescription } from "@/components/ui/field";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

interface DepartmentRoutingModalProps {
  onClose: () => void;
  initialDepartments: DepartmentConfigItem[];
}

function slugify(label: string): string {
  let slug = "";
  let separatorPending = false;
  for (const character of label.toLowerCase().normalize("NFD")) {
    const code = character.charCodeAt(0);
    if (code >= 0x0300 && code <= 0x036f) continue;
    if ((code >= 97 && code <= 122) || (code >= 48 && code <= 57)) {
      if (separatorPending && slug) slug += "_";
      slug += character;
      separatorPending = false;
    } else {
      separatorPending = true;
    }
  }
  return slug;
}

type DraftRow = DepartmentConfigItem & { key: string; saved?: boolean };

export function DepartmentRoutingModal({
  onClose,
  initialDepartments,
}: DepartmentRoutingModalProps) {
  const queryClient = useQueryClient();
  const toast = useAdminToast();
  const formErrors = useApiFormErrors();
  const [rows, setRows] = useState<DraftRow[]>(() =>
    initialDepartments.map((department) => ({
      ...department,
      key: department.slug,
      saved: true,
    })),
  );
  const [error, setError] = useState("");
  const focusRow = useRef<string | null>(null);
  const hasChanges =
    rows.length !== initialDepartments.length ||
    rows.some(({ slug, email, label }, index) => {
      const initial = initialDepartments[index];
      return (
        slug !== initial.slug ||
        email !== initial.email ||
        label.pt !== initial.label.pt ||
        label.en !== initial.label.en ||
        label.es !== initial.label.es
      );
    });
  const save = useMutation({
    mutationFn: (contact_departments: DepartmentConfigItem[]) =>
      patchApiConfig({ contact_departments }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetApiConfigQueryKey() }),
        queryClient.invalidateQueries({
          queryKey: getGetApiContactDepartmentsQueryKey(),
        }),
      ]);
      onClose();
    },
    onError: (issue) => {
      formErrors.capture(issue);
      toast.apiError(issue, "Não foi possível salvar os encaminhamentos.");
    },
  });

  function change(key: string, update: (row: DraftRow) => DraftRow) {
    setError("");
    setRows((current) =>
      current.map((row) => (row.key === key ? update(row) : row)),
    );
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasChanges || save.isPending) return;
    const departments = rows.map(({ slug, label, email }) => ({
      slug: slug.trim(),
      label: {
        pt: label.pt.trim(),
        en: label.en?.trim() || undefined,
        es: label.es?.trim() || undefined,
      },
      email: email.trim(),
    }));
    if (
      departments.some(({ slug, label, email }) => !slug || !label.pt || !email)
    ) {
      setError("Preencha o identificador, o nome em português e o e-mail.");
      return;
    }
    if (
      new Set(departments.map(({ slug }) => slug)).size !== departments.length
    ) {
      setError("Use um identificador único por departamento.");
      return;
    }
    save.mutate(departments);
  }

  const addDepartment = (
    <Button
      type="button"
      variant={rows.length ? "outline" : "default"}
      disabled={save.isPending}
      onClick={() => {
        const key = crypto.randomUUID();
        focusRow.current = key;
        setError("");
        setRows((current) => [
          ...current,
          { key, slug: "", label: { pt: "" }, email: "" },
        ]);
      }}
    >
      <Plus /> Adicionar departamento
    </Button>
  );

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) onClose();
      }}
    >
      <DialogContent className="cms sm:max-w-2xl" showCloseButton={false}>
        <form onSubmit={submit} className="flex min-h-0 flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Configurar encaminhamento</DialogTitle>
            <DialogDescription>
              Defina quem recebe as mensagens do formulário de contato.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="-mx-4 space-y-4 px-4 py-1">
            <AdminFieldError message={formErrors.formMessage} />
            {rows.map((row, index) => {
              const labelPath = `contact_departments.${index}.label`;
              const emailPath = `contact_departments.${index}.email`;
              const slugPath = `contact_departments.${index}.slug`;
              const emailErrorId = `department-email-error-${row.key}`;
              const slugErrorId = `department-slug-error-${row.key}`;
              const emailError = formErrors.get(emailPath);
              const slugError = formErrors.get(slugPath);
              return (
                <fieldset
                  key={row.key}
                  disabled={save.isPending}
                  className="min-w-0 rounded-card border bg-card p-4"
                >
                  <legend className="sr-only">Departamento {index + 1}</legend>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate font-medium">
                      {row.label.pt.trim() || "Novo departamento"}
                    </p>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive"
                      aria-label={`Remover departamento ${index + 1}`}
                      onClick={() => {
                        setError("");
                        formErrors.clear();
                        setRows((current) =>
                          current.filter(({ key }) => key !== row.key),
                        );
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <I18nInput
                      label="Nome no formulário"
                      className="min-w-0 sm:col-span-2"
                      fieldPath={labelPath}
                      errors={{
                        pt: formErrors.get(`${labelPath}.pt`),
                        en: formErrors.get(`${labelPath}.en`),
                        es: formErrors.get(`${labelPath}.es`),
                      }}
                      onClearError={(locale) =>
                        formErrors.clear(`${labelPath}.${locale}`)
                      }
                      required
                      value={row.label}
                      editorControlRef={(input) => {
                        if (input && focusRow.current === row.key) {
                          focusRow.current = null;
                          input.focus();
                        }
                      }}
                      onChange={(label) =>
                        change(row.key, (current) => ({
                          ...current,
                          label,
                          slug:
                            !current.saved &&
                            (!current.slug ||
                              current.slug === slugify(current.label.pt))
                              ? slugify(label.pt)
                              : current.slug,
                        }))
                      }
                    />
                    <Field>
                      <AdminLabel htmlFor={`email-${row.key}`}>
                        E-mail de destino
                      </AdminLabel>
                      <Input
                        id={`email-${row.key}`}
                        name={emailPath}
                        type="email"
                        value={row.email}
                        required
                        aria-invalid={emailError ? true : undefined}
                        aria-describedby={emailError ? emailErrorId : undefined}
                        onChange={(event) => {
                          formErrors.clear(emailPath);
                          change(row.key, (current) => ({
                            ...current,
                            email: event.target.value,
                          }));
                        }}
                      />
                      <AdminFieldError id={emailErrorId} message={emailError} />
                    </Field>
                    <Field>
                      <AdminLabel htmlFor={`slug-${row.key}`}>
                        Identificador
                      </AdminLabel>
                      <Input
                        id={`slug-${row.key}`}
                        name={slugPath}
                        value={row.slug}
                        readOnly={row.saved}
                        pattern={row.saved ? undefined : "[a-z0-9_]+"}
                        required
                        aria-invalid={slugError ? true : undefined}
                        aria-describedby={
                          slugError
                            ? `slug-help-${row.key} ${slugErrorId}`
                            : `slug-help-${row.key}`
                        }
                        onChange={(event) => {
                          formErrors.clear(slugPath);
                          change(row.key, (current) => ({
                            ...current,
                            slug: event.target.value,
                          }));
                        }}
                      />
                      <FieldDescription id={`slug-help-${row.key}`}>
                        {row.saved
                          ? "Não pode ser alterado após salvar."
                          : "Gerado pelo nome em português."}
                      </FieldDescription>
                      <AdminFieldError id={slugErrorId} message={slugError} />
                    </Field>
                  </div>
                </fieldset>
              );
            })}
            {rows.length ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Quando faltar uma tradução, o site exibe o nome em português.
                </p>
                {addDepartment}
              </>
            ) : (
              <AdminEmptyState
                icon={Mail}
                title="Nenhum departamento configurado"
                description="Adicione um departamento e seu e-mail de destino."
                action={addDepartment}
                className="rounded-card border border-dashed px-4 py-10"
              />
            )}
          </DialogBody>
          {error && (
            <p role="alert" className="shrink-0 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={save.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={!hasChanges || save.isPending}>
              {save.isPending ? "Salvando…" : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
