"use client";

import { AdminEmptyState } from "@/app/admin/_components/crud/admin-empty-state";
import { AdminInlineSkeleton } from "@/app/admin/_components/crud/admin-skeletons";
import {
  AdminRowAction,
  AdminRowActions,
} from "@/app/admin/_components/crud/admin-row-actions";
import type {
  CmsInvitation,
  CreateCmsInvitationInput,
} from "@/api/stetsom/model";
import { formatAdminInstant } from "@/lib/admin-datetime";
import { Button } from "@/components/ui/button";

const ROLE_LABELS = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  EDITOR: "Editor",
} as const;

type UserInvitationsSectionProps = {
  items?: CmsInvitation[];
  isLoading: boolean;
  isError: boolean;
  timeZone: string;
  onRetry: () => void;
  onReissue: (input: CreateCmsInvitationInput) => void;
  isReissuing: boolean;
  onCancel: (invitation: CmsInvitation) => void;
};

export function UserInvitationsSection({
  items,
  isLoading,
  isError,
  timeZone,
  onRetry,
  onReissue,
  isReissuing,
  onCancel,
}: UserInvitationsSectionProps) {
  function renderContent() {
    if (isLoading) return <AdminInlineSkeleton />;
    if (isError) return <InvitationLoadError onRetry={onRetry} />;
    if (!items?.length) return <InvitationEmptyState />;

    return items.map((invitation) => (
      <InvitationRow
        key={invitation.id}
        invitation={invitation}
        timeZone={timeZone}
        onReissue={onReissue}
        isReissuing={isReissuing}
        onCancel={() => onCancel(invitation)}
      />
    ));
  }

  const content = renderContent();
  const hasPendingInvitation = items?.some((item) => item.status === "PENDING");

  return (
    <section className="mt-8 space-y-3" aria-labelledby="invitations-title">
      <header>
        <h2 id="invitations-title" className="text-lg font-semibold">
          Convites
        </h2>
        <p className="text-sm text-muted-foreground">
          Convites pendentes e expirados.
        </p>
      </header>
      {content}
      {hasPendingInvitation ? (
        <p className="text-xs text-muted-foreground">
          Gerar outro link invalida o anterior.
        </p>
      ) : null}
    </section>
  );
}

function InvitationLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-lg border p-4 text-sm"
    >
      <span>Não foi possível carregar os convites.</span>
      <Button type="button" variant="outline" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}

function InvitationEmptyState() {
  return (
    <div className="rounded-xl border bg-card">
      <AdminEmptyState
        title="Nenhum convite registrado"
        description="Os convites gerados para a equipe aparecem aqui."
      />
    </div>
  );
}

function InvitationRow({
  invitation,
  timeZone,
  onReissue,
  isReissuing,
  onCancel,
}: {
  invitation: CmsInvitation;
  timeZone: string;
  onReissue: (input: CreateCmsInvitationInput) => void;
  isReissuing: boolean;
  onCancel: () => void;
}) {
  return (
    <article className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
      <div>
        <p className="font-medium">
          {invitation.name}{" "}
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-foreground">
            {ROLE_LABELS[invitation.role]}
          </span>
        </p>
        <p className="text-sm text-muted-foreground">{invitation.email}</p>
        <p className="text-xs text-muted-foreground">
          {invitation.status === "PENDING" ? "Pendente" : "Expirado"} · expira{" "}
          {formatAdminInstant(invitation.expiresAt, timeZone, {
            dateStyle: "short",
            timeStyle: "short",
          })}
        </p>
      </div>
      <AdminRowActions>
        <AdminRowAction
          onClick={() =>
            onReissue({
              name: invitation.name,
              email: invitation.email,
              role: invitation.role,
            })
          }
          disabled={isReissuing}
        >
          Gerar novo link
        </AdminRowAction>
        <AdminRowAction onClick={onCancel}>Cancelar</AdminRowAction>
      </AdminRowActions>
    </article>
  );
}
