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
import {
  AdminRowAction,
  AdminRowActions,
} from "@/app/admin/_components/crud/admin-row-actions";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import {
  getGetApiAuthMeQueryKey,
  getGetApiUsersQueryKey,
  useGetApiUsers,
  postApiUsers,
  patchApiUsersId,
} from "@/api/stetsom";
import type {
  AdminUser,
  PostApiUsersBody,
  PatchApiUsersIdBody,
  UserRole,
} from "@/api/stetsom/model";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, UserRoundPlus } from "lucide-react";
import { useState } from "react";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";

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
  onSave: (data: PostApiUsersBody | PatchApiUsersIdBody) => void;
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
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(user?.role ?? "EDITOR");
  const [timeZone, setTimeZone] = useState(
    user?.time_zone ?? "America/Sao_Paulo",
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (user) {
      onSave({ name, role, time_zone: timeZone } satisfies PatchApiUsersIdBody);
    } else {
      onSave({
        name,
        email,
        password,
        role,
        time_zone: timeZone,
      } satisfies PostApiUsersBody);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{user ? "Editar Usuário" : "Novo Usuário"}</DialogTitle>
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
                <div>
                  <AdminLabel htmlFor="user-password">Senha</AdminLabel>
                  <Input
                    id="user-password"
                    type="password"
                    required
                    value={password}
                    name="password"
                    data-field-path="password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password ? "user-password-error" : undefined
                    }
                    onChange={(e) => {
                      setPassword(e.target.value);
                      onClearError("password");
                    }}
                  />
                  <AdminFieldError
                    id="user-password-error"
                    message={errors.password}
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
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : "Salvar"}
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
  const formErrors = useApiFormErrors();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetApiUsersQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetApiAuthMeQueryKey() });
  }

  const createMutation = useMutation({
    mutationFn: (body: PostApiUsersBody) => postApiUsers(body),
    onSuccess: invalidate,
    onError: formErrors.capture,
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

  function openCreate() {
    formErrors.clear();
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

  function handleSave(data: PostApiUsersBody | PatchApiUsersIdBody) {
    if (editingUser) {
      updateMutation.mutate(
        { id: editingUser.id, body: data as PatchApiUsersIdBody },
        { onSuccess: closeForm },
      );
    } else {
      createMutation.mutate(data as PostApiUsersBody, { onSuccess: closeForm });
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
        <AdminRowActions>
          <AdminRowAction onClick={() => openEdit(u)}>Editar</AdminRowAction>
          <AdminRowAction onClick={() => setToggleTarget(u)}>
            {u.is_active ? "Desativar" : "Ativar"}
          </AdminRowAction>
        </AdminRowActions>
      ),
    },
  ];

  const createUserAction = (
    <Button type="button" onClick={openCreate} size="md">
      <Plus className="size-4" />
      Novo usuário
    </Button>
  );

  return (
    <>
      <AdminPageLayout>
        <AdminDataTable
          columns={columns}
          data={users.data?.items ?? []}
          isLoading={users.isLoading}
          keyExtractor={(u) => u.id}
          emptyTitle="Nenhum usuário cadastrado"
          emptyDescription="Convide a equipe para colaborar na gestão do site."
          emptyIcon={UserRoundPlus}
          emptyAction={createUserAction}
          action={createUserAction}
        />
      </AdminPageLayout>

      {formOpen && (
        <UserForm
          user={editingUser}
          onClose={closeForm}
          onSave={handleSave}
          isPending={createMutation.isPending || updateMutation.isPending}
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
    </>
  );
}
