"use client";

// Admin CMS is PT-BR only (internal tool). Strings are intentionally not i18n'd.
import { Eye, EyeOff } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useEffect } from "react";
import { getAdminPath } from "@/lib/admin-url";
import {
  AdminInput,
  AdminLabel,
} from "@/app/admin/_components/crud/admin-input";

function subscribeToLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getActivationMessage() {
  return new URLSearchParams(window.location.search).get("activated") === "1";
}

function getServerActivationMessage() {
  return false;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activationMessage = useSyncExternalStore(
    subscribeToLocation,
    getActivationMessage,
    getServerActivationMessage,
  );

  useEffect(() => {
    void fetch("/api/auth/setup", { cache: "no-store" })
      .then((response) => response.json())
      .then((state: { available?: boolean }) => {
        if (state.available) router.replace(`${getAdminPath()}/setup`);
      })
      .catch(() => undefined);
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsPending(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error?.message ?? "Credenciais inválidas.");
      }

      // Back to the page the proxy bounced us from; only same-site admin paths.
      const redirect = new URLSearchParams(window.location.search).get(
        "redirect",
      );
      const activeAdminPath = getAdminPath();
      router.push(
        redirect?.startsWith(`${activeAdminPath}/`) &&
          !redirect.startsWith(`${activeAdminPath}/login`)
          ? redirect
          : activeAdminPath,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao autenticar.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-4 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_0%,rgba(232,19,42,0.08),transparent_34%)]"
      />
      <div className="relative z-10 flex w-full max-w-224.5 overflow-hidden rounded-2xl border border-black/5 bg-card shadow-[0_28px_80px_-32px_rgba(0,0,0,0.32)]">
        {/* Form panel - full width on mobile, half width on desktop */}
        <div className="flex w-full flex-col justify-center bg-card p-7 sm:p-12 md:w-1/2 lg:p-14">
          <h1 className="mb-1 text-2xl font-bold text-foreground">
            Bem-vindo de volta!
          </h1>
          <p className="mb-8 text-sm text-muted-foreground">
            Insira suas credenciais para acessar o painel.
          </p>
          {activationMessage ? (
            <p role="status" className="mb-4 text-sm text-foreground">
              Conta ativada. Entre com sua nova senha.
            </p>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <AdminLabel htmlFor="email">E-mail</AdminLabel>
              <AdminInput
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <AdminLabel htmlFor="password">Senha</AdminLabel>
              <div className="relative">
                <AdminInput
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <a
                href={`${getAdminPath()}/esqueci-senha`}
                className="text-xs text-primary hover:underline"
              >
                Esqueci minha senha
              </a>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <button
              type="submit"
              disabled={isPending}
              className="mt-2 w-full rounded-md bg-foreground py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? "Verificando..." : "Avançar"}
            </button>
          </form>
        </div>

        {/* Brand panel - hidden on mobile */}
        <div className="relative hidden flex-1 flex-col items-center justify-center overflow-hidden bg-[#101010] px-10 md:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_18%,rgba(232,19,42,0.2),transparent_42%),linear-gradient(145deg,#181818,#090909)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 -bottom-24 h-80 w-80 rounded-full border border-white/5"
          />
          <div className="relative z-10 flex max-w-sm flex-col items-center gap-5 text-center">
            <Image
              src="/logo-pt-br-white.svg"
              alt="Stetsom"
              width={239}
              height={48}
              className="h-auto w-52 object-contain"
            />
            <p className="text-xl font-semibold tracking-tight text-white">
              CMS Stetsom
            </p>
            <p className="max-w-xs text-sm leading-6 text-white/65">
              Gerencie produtos, banners e conteúdo do site institucional.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
