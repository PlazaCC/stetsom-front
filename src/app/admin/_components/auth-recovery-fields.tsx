import {
  AdminInput,
  AdminLabel,
} from "@/app/admin/_components/crud/admin-input";
import type { AuthRecoveryMode } from "./use-auth-recovery-flow";

export function AuthRecoveryFields({ mode }: { mode: AuthRecoveryMode }) {
  return (
    <>
      {mode === "setup" && (
        <>
          <div>
            <AdminLabel htmlFor="code">Código de instalação</AdminLabel>
            <AdminInput
              id="code"
              name="code"
              required
              autoComplete="one-time-code"
            />
          </div>
          <div>
            <AdminLabel htmlFor="name">Nome</AdminLabel>
            <AdminInput id="name" name="name" required autoComplete="name" />
          </div>
        </>
      )}
      {mode !== "reset" && (
        <div>
          <AdminLabel htmlFor="email">E-mail</AdminLabel>
          <AdminInput
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
          />
        </div>
      )}
      {mode !== "forgot" && (
        <>
          <div>
            <AdminLabel htmlFor="password">Nova senha</AdminLabel>
            <AdminInput
              id="password"
              name="password"
              type="password"
              minLength={12}
              maxLength={72}
              required
              autoComplete="new-password"
            />
          </div>
          <div>
            <AdminLabel htmlFor="confirm">Confirme a senha</AdminLabel>
            <AdminInput
              id="confirm"
              name="confirm"
              type="password"
              minLength={12}
              maxLength={72}
              required
              autoComplete="new-password"
            />
          </div>
        </>
      )}
    </>
  );
}
