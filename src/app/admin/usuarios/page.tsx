"use client";

import { AdminConfirmDialog } from "@/app/admin/_components/crud/admin-confirm-dialog";
import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/app/admin/_components/crud/admin-data-table";
import {
  AdminInput as Input,
  AdminLabel,
} from "@/app/admin/_components/crud/admin-input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import {
  getGetApiAuthMeQueryKey,
  getGetApiUsersQueryKey,
  useGetApiUsers,
  getGetApiUsersInvitationsQueryKey,
  useGetApiUsersInvitations,
  postApiUsersInvitations,
  deleteApiUsersInvitationsId,
  postApiUsersIdPasswordReset,
  patchApiUsersId,
} from "@/api/stetsom";
import type {
  AdminUser,
  CreateCmsInvitationInput,
  PatchApiUsersIdBody,
  UserRole,
  CmsInvitation,
} from "@/api/stetsom/model";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal, Plus, UserRoundPlus } from "lucide-react";
import { useState } from "react";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { UserInvitationsSection } from "./_components/user-invitations-section";

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  EDITOR: "Editor",
};

const BRAZIL_TIME_ZONE_LABELS: Record<string, string> = {
  "America/Sao_Paulo": "Brasília (America/Sao_Paulo)",
  "America/Manaus": "Manaus (America/Manaus)",
  "America/Rio_Branco": "Rio Branco (America/Rio_Branco)",
  "America/Noronha": "Fernando de Noronha (America/Noronha)",
};

const ADMIN_TIME_ZONES = (() => {
  const intl = Intl as typeof Intl & {
    supportedValuesOf?: (key: "timeZone") => string[];
  };
  const zones = intl.supportedValuesOf?.("timeZone") ?? [];
  return [
    ...new Set([...Object.keys(BRAZIL_TIME_ZONE_LABELS), ...zones, "UTC"]),
  ].sort((a, b) => a.localeCompare(b));
})();

function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-foreground">
      {ROLE_LABELS[role]}
    </span>
  );
}

interface UserFormProps {
  user?: AdminUser;
  onClose: () => void;
  onSave: (data: CreateCmsInvitationInput | PatchApiUsersIdBody) => void;
  isPending: boolean;
  errors: Record<string, string>;
  formMessage?: string;
  onClearError: (path: string) => void;
}

function UserForm({
  user,
  onClose,
  onSave,
  isPending,
  errors,
  formMessage,
  onClearError,
}: UserFormProps) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<UserRole>(user?.role ?? "EDITOR");
  const [timeZone, setTimeZone] = useState(
    user?.time_zone ?? "America/Sao_Paulo",
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (user) {
      onSave({ name, role, time_zone: timeZone } satisfies PatchApiUsersIdBody);
    } else {
      onSave({ name, email, role } satisfies CreateCmsInvitationInput);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {user ? "Editar Usuário" : "Convidar Usuário"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4 py-1">
            {formMessage ? <AdminFieldError message={formMessage} /> : null}
            <div>
              <AdminLabel htmlFor="user-name">Nome</AdminLabel>
              <Input
                id="user-name"
                required
                value={name}
                name="name"
                data-field-path="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "user-name-error" : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  onClearError("name");
                }}
              />
              <AdminFieldError id="user-name-error" message={errors.name} />
            </div>
            {!user && (
              <>
                <div>
                  <AdminLabel htmlFor="user-email">E-mail</AdminLabel>
                  <Input
                    id="user-email"
                    type="email"
                    required
                    value={email}
                    name="email"
                    data-field-path="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email ? "user-email-error" : undefined
                    }
                    onChange={(e) => {
                      setEmail(e.target.value);
                      onClearError("email");
                    }}
                  />
                  <AdminFieldError
                    id="user-email-error"
                    message={errors.email}
                  />
                </div>
              </>
            )}
            <div>
              <AdminLabel htmlFor="user-role">Perfil</AdminLabel>
              <Select
                value={role}
                onValueChange={(value) => value && setRole(value as UserRole)}
              >
                <SelectTrigger id="user-role" className="w-full">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="EDITOR">Editor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {user && (
              <div>
                <AdminLabel htmlFor="user-timezone">Fuso horário</AdminLabel>
                <Select
                  value={timeZone}
                  onValueChange={(value) => value && setTimeZone(value)}
                >
                  <SelectTrigger id="user-timezone" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Fusos do Brasil</SelectLabel>
                      {Object.entries(BRAZIL_TIME_ZONE_LABELS).map(
                        ([timeZone, label]) => (
                          <SelectItem key={timeZone} value={timeZone}>
                            {label}
                          </SelectItem>
                        ),
                      )}
                      <SelectItem value="UTC">UTC</SelectItem>
                    </SelectGroup>
                    <SelectGroup>
                      <SelectLabel>Todos os fusos IANA</SelectLabel>
                      {ADMIN_TIME_ZONES.filter(
                        (timeZone) =>
                          timeZone !== "UTC" &&
                          !(timeZone in BRAZIL_TIME_ZONE_LABELS),
                      ).map((timeZone) => (
                        <SelectItem key={timeZone} value={timeZone}>
                          {timeZone}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Salvando..."
                : user
                  ? "Salvar"
                  : "Gerar link de convite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminUsuariosPage() {
  const timeZone = useAdminTimeZone();
  const queryClient = useQueryClient();
  const users = useGetApiUsers();
  const invitations = useGetApiUsersInvitations();
  const formErrors = useApiFormErrors();
  const toast = useAdminToast();
  const [invitation, setInvitation] =
    useState<Awaited<ReturnType<typeof postApiUsersInvitations>>>();
  const [copyMessage, setCopyMessage] = useState("");

  async function copyInvitation() {
    if (!invitation) return;
    try {
      await navigator.clipboard.writeText(invitation.activationUrl);
      setCopyMessage("Link copiado.");
    } catch {
      setCopyMessage("Selecione e copie o link acima.");
    }
  }
  const [cancelTarget, setCancelTarget] = useState<CmsInvitation | undefined>();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetApiUsersQueryKey() });
    queryClient.invalidateQueries({
      queryKey: getGetApiUsersInvitationsQueryKey(),
    });
    queryClient.invalidateQueries({ queryKey: getGetApiAuthMeQueryKey() });
  }

  const inviteMutation = useMutation({
    mutationFn: async (body: CreateCmsInvitationInput) => {
      setCopyMessage("");
      setInvitation(await postApiUsersInvitations(body));
    },
    onSuccess: () => {
      invalidate();
    },
    onError: (error) => {
      formErrors.capture(error);
      toast.apiError(error, "Não foi possível gerar o link");
    },
  });
  const cancelInvitationMutation = useMutation({
    mutationFn: (id: string) => deleteApiUsersInvitationsId(id),
    onSuccess: () => {
      invalidate();
      setCancelTarget(undefined);
      toast.success("Convite cancelado");
    },
    onError: (error) =>
      toast.apiError(error, "Não foi possível cancelar o convite"),
  });
  const passwordResetMutation = useMutation({
    mutationFn: (id: string) => postApiUsersIdPasswordReset(id),
    onSuccess: () => {
      setResetTarget(undefined);
      toast.success("Solicitação enfileirada para o e-mail cadastrado");
    },
    onError: (error) =>
      toast.apiError(
        error,
        "Não foi possível enfileirar o link de redefinição",
      ),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: PatchApiUsersIdBody }) =>
      patchApiUsersId(id, body),
    onSuccess: invalidate,
    onError: formErrors.capture,
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | undefined>();
  const [toggleTarget, setToggleTarget] = useState<AdminUser | undefined>();
  const [resetTarget, setResetTarget] = useState<AdminUser | undefined>();

  function openCreate() {
    formErrors.clear();
    setInvitation(undefined);
    setEditingUser(undefined);
    setFormOpen(true);
  }

  function openEdit(user: AdminUser) {
    formErrors.clear();
    setEditingUser(user);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingUser(undefined);
  }

  function handleSave(data: CreateCmsInvitationInput | PatchApiUsersIdBody) {
    if (editingUser) {
      updateMutation.mutate(
        { id: editingUser.id, body: data as PatchApiUsersIdBody },
        { onSuccess: closeForm },
      );
    } else {
      inviteMutation.mutate(data as CreateCmsInvitationInput, {
        onSuccess: closeForm,
      });
    }
  }

  const columns: AdminTableColumn<AdminUser>[] = [
    {
      key: "name",
      header: "Nome",
      render: (u) => (
        <span className="font-medium text-foreground">{u.name}</span>
      ),
    },
    {
      key: "email",
      header: "E-mail",
      render: (u) => <span className="text-muted-foreground">{u.email}</span>,
    },
    {
      key: "role",
      header: "Perfil",
      render: (u) => <RoleBadge role={u.role} />,
    },
    {
      key: "is_active",
      header: "Status",
      render: (u) => (
        <StatusBadge status={u.is_active ? "ACTIVE" : "INACTIVE"} />
      ),
    },
    {
      key: "last_login",
      header: "Último acesso",
      render: (u) => (
        <span className="text-muted-foreground">
          {formatAdminInstant(u.last_login, timeZone, { dateStyle: "short" })}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (u) => (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Mais ações para ${u.name}`}
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="min-w-56">
              <DropdownMenuItem onClick={() => openEdit(u)}>
                Editar
              </DropdownMenuItem>
              {u.is_active && (
                <DropdownMenuItem onClick={() => setResetTarget(u)}>
                  Enviar link para redefinição de senha
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant={u.is_active ? "destructive" : "default"}
                onClick={() => setToggleTarget(u)}
              >
                {u.is_active ? "Desativar" : "Ativar"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const inviteUserAction = (
    <Button type="button" onClick={openCreate} size="md">
      <Plus className="size-4" />
      Gerar link de convite
    </Button>
  );

  return (
    <>
      <AdminPageLayout>
        {invitation && (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open) setInvitation(undefined);
            }}
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Link de convite</DialogTitle>
              </DialogHeader>
              <DialogBody className="space-y-3">
                <p>
                  Expira em{" "}
                  {formatAdminInstant(invitation.expiresAt, timeZone, {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                  . Compartilhe apenas com a pessoa convidada.
                </p>
                <Input
                  aria-label="Link de convite"
                  readOnly
                  value={invitation.activationUrl}
                  onFocus={(event) => event.currentTarget.select()}
                />
                {copyMessage && <p role="status">{copyMessage}</p>}
              </DialogBody>
              <DialogFooter>
                <Button onClick={copyInvitation}>Copiar link</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
        <AdminDataTable
          columns={columns}
          data={users.data?.items ?? []}
          isLoading={users.isLoading}
          keyExtractor={(u) => u.id}
          emptyTitle="Nenhum usuário cadastrado"
          emptyDescription="Convide a equipe para colaborar na gestão do site."
          emptyIcon={UserRoundPlus}
          emptyAction={inviteUserAction}
          action={inviteUserAction}
        />
        <UserInvitationsSection
          items={invitations.data?.items}
          isLoading={invitations.isLoading}
          isError={invitations.isError}
          timeZone={timeZone}
          onRetry={() => void invitations.refetch()}
          onReissue={(input) => {
            setInvitation(undefined);
            inviteMutation.mutate(input);
          }}
          isReissuing={inviteMutation.isPending}
          onCancel={setCancelTarget}
        />
      </AdminPageLayout>

      {formOpen && (
        <UserForm
          user={editingUser}
          onClose={closeForm}
          onSave={handleSave}
          isPending={inviteMutation.isPending || updateMutation.isPending}
          errors={formErrors.errors}
          formMessage={formErrors.formMessage}
          onClearError={formErrors.clear}
        />
      )}

      <AdminConfirmDialog
        open={!!toggleTarget}
        title={
          toggleTarget?.is_active ? "Desativar usuário?" : "Ativar usuário?"
        }
        description={`${toggleTarget?.name} ${toggleTarget?.is_active ? "não terá mais acesso ao painel" : "poderá acessar o painel novamente"}.`}
        confirmLabel={toggleTarget?.is_active ? "Desativar" : "Ativar"}
        destructive={toggleTarget?.is_active}
        isPending={updateMutation.isPending}
        onConfirm={() => {
          if (!toggleTarget) return;
          updateMutation.mutate(
            {
              id: toggleTarget.id,
              body: { is_active: !toggleTarget.is_active },
            },
            { onSuccess: () => setToggleTarget(undefined) },
          );
        }}
        onCancel={() => setToggleTarget(undefined)}
      />
      <AdminConfirmDialog
        open={!!resetTarget}
        title="Enviar link para redefinição?"
        description={`Um link será enviado para ${resetTarget?.email ?? "o e-mail cadastrado"} para que o usuário defina uma nova senha. O link anterior será invalidado quando o novo for processado.`}
        confirmLabel="Enviar link"
        isPending={passwordResetMutation.isPending}
        onConfirm={() =>
          resetTarget && passwordResetMutation.mutate(resetTarget.id)
        }
        onCancel={() => setResetTarget(undefined)}
      />
      <AdminConfirmDialog
        open={!!cancelTarget}
        title="Cancelar convite?"
        description={`O link de convite de ${cancelTarget?.email ?? "este endereço"} deixará de funcionar.`}
        confirmLabel="Cancelar convite"
        destructive
        isPending={cancelInvitationMutation.isPending}
        onConfirm={() =>
          cancelTarget && cancelInvitationMutation.mutate(cancelTarget.id)
        }
        onCancel={() => setCancelTarget(undefined)}
      />
    </>
  );
}
