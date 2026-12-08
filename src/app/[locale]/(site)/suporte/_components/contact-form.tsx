"use client";

import type { PublicDepartmentItem } from "@/api/stetsom/model";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { submitContact } from "./actions";
import { recordSiteEvent } from "@/lib/analytics";

interface ContactFormProps {
  departments: PublicDepartmentItem[];
  privacyPolicySlug?: string;
}

export function ContactForm({
  departments,
  privacyPolicySlug,
}: ContactFormProps) {
  const t = useTranslations("Support.contact");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const hasStarted = useRef(false);

  function trackFormStart() {
    if (hasStarted.current) return;
    hasStarted.current = true;
    recordSiteEvent("form_start", { source: "contact" });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError(null);
    setFieldErrors({});

    const form = e.currentTarget;
    const data = new FormData(form);
    const name = (data.get("name") as string) || "";
    // When no departments are configured, submit with "geral" — backend routes
    // to company_email fallback since no department list is set.
    const department =
      departments.length > 0
        ? (data.get("department") as string) || departments[0].slug
        : "geral";

    trackFormStart();
    recordSiteEvent("form_attempt", { department, source: "contact" });

    const result = await submitContact({
      name,
      email: (data.get("email") as string) || "",
      phone: (data.get("phone") as string) || undefined,
      subject: `Contato via site - ${name}`,
      message: (data.get("message") as string) || "",
      department,
      privacy_accepted: data.get("privacy") === "on",
    });

    setSending(false);

    if (result.ok) {
      recordSiteEvent("form_submit", { department, source: "contact" });
      setSent(true);
    } else {
      recordSiteEvent("form_error", {
        department,
        errorCode: result.code,
        source: "contact",
      });
      const message =
        result.code === "NETWORK_ERROR"
          ? t("errors.network")
          : result.code === "NOT_CONFIGURED" ||
              result.code === "SERVICE_UNAVAILABLE"
            ? t("errors.unavailable")
            : result.code === "TOO_MANY_REQUESTS"
              ? t("errors.rateLimit")
              : result.code === "VALIDATION_ERROR"
                ? t("errors.validation")
                : t("errors.generic");
      setError(message);
      setFieldErrors(
        Object.fromEntries(
          Object.keys(result.fields).map((key) => [key, t("errors.field")]),
        ),
      );
    }
  }

  if (sent) {
    return (
      <div className="max-w-120 rounded border border-border bg-off-white p-8 text-center">
        <p className="font-sans-condensed text-section-title font-black text-brand-dark uppercase">
          {t("successTitle")}
        </p>
        <p className="mt-2 text-sm text-text-subtle">
          {t("successDescription")}
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-4 font-sans text-sm text-brand underline underline-offset-2"
        >
          {t("sendAnother")}
        </button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onFocusCapture={trackFormStart}
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
    >
      {departments.length > 0 && (
        <div>
          <label
            htmlFor="department"
            className="mb-1.5 block font-sans text-2xs font-bold tracking-widest text-muted-foreground uppercase"
          >
            {t("sectorLabel")}
          </label>
          <select
            id="department"
            name="department"
            required
            aria-invalid={Boolean(fieldErrors.department)}
            onChange={() =>
              setFieldErrors((current) => ({ ...current, department: "" }))
            }
            className="w-full border border-border bg-white px-4 py-3 font-sans text-sm text-brand-dark focus:ring-1 focus:ring-brand focus:outline-none"
          >
            <option value="">{t("sectorPlaceholder")}</option>
            {departments.map((dept) => (
              <option key={dept.slug} value={dept.slug}>
                {dept.label}
              </option>
            ))}
          </select>
          {fieldErrors.department && (
            <p className="mt-1 text-xs text-destructive" role="alert">
              {fieldErrors.department}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="name"
            className="mb-1.5 block font-sans text-2xs font-bold tracking-widest text-muted-foreground uppercase"
          >
            {t("nameLabel")}
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            aria-invalid={Boolean(fieldErrors.name)}
            onChange={() =>
              setFieldErrors((current) => ({ ...current, name: "" }))
            }
            placeholder={t("namePlaceholder")}
            className="w-full border border-border bg-white px-4 py-3 font-sans text-sm text-brand-dark placeholder:text-icon-muted focus:ring-1 focus:ring-brand focus:outline-none"
          />
          {fieldErrors.name && (
            <p className="mt-1 text-xs text-destructive" role="alert">
              {fieldErrors.name}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="phone"
            className="mb-1.5 block font-sans text-2xs font-bold tracking-widest text-muted-foreground uppercase"
          >
            {t("phoneLabel")}
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            placeholder={t("phonePlaceholder")}
            className="w-full border border-border bg-white px-4 py-3 font-sans text-sm text-brand-dark placeholder:text-icon-muted focus:ring-1 focus:ring-brand focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block font-sans text-2xs font-bold tracking-widest text-muted-foreground uppercase"
        >
          {t("emailLabel")}
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          aria-invalid={Boolean(fieldErrors.email)}
          onChange={() =>
            setFieldErrors((current) => ({ ...current, email: "" }))
          }
          placeholder={t("emailPlaceholder")}
          className="w-full border border-border bg-white px-4 py-3 font-sans text-sm text-brand-dark placeholder:text-icon-muted focus:ring-1 focus:ring-brand focus:outline-none"
        />
        {fieldErrors.email && (
          <p className="mt-1 text-xs text-destructive" role="alert">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="message"
          className="mb-1.5 block font-sans text-2xs font-bold tracking-widest text-muted-foreground uppercase"
        >
          {t("messageLabel")}
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          aria-invalid={Boolean(fieldErrors.message)}
          onChange={() =>
            setFieldErrors((current) => ({ ...current, message: "" }))
          }
          placeholder={t("messagePlaceholder")}
          className="w-full resize-none border border-border bg-white px-4 py-3 font-sans text-sm text-brand-dark placeholder:text-icon-muted focus:ring-1 focus:ring-brand focus:outline-none"
        />
        {fieldErrors.message && (
          <p className="mt-1 text-xs text-destructive" role="alert">
            {fieldErrors.message}
          </p>
        )}
      </div>

      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          name="privacy"
          required
          aria-invalid={Boolean(fieldErrors.privacy_accepted)}
          onChange={() =>
            setFieldErrors((current) => ({ ...current, privacy_accepted: "" }))
          }
          className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
        />
        <span className="font-sans text-xs leading-relaxed text-text-subtle">
          {t.rich("privacyText", {
            privacyLink: (chunks) =>
              privacyPolicySlug ? (
                <Link
                  href={{
                    pathname: "/legal/[slug]",
                    params: { slug: privacyPolicySlug },
                  }}
                  className="font-medium text-brand underline underline-offset-2 hover:text-brand/80"
                >
                  {chunks}
                </Link>
              ) : (
                chunks
              ),
          })}
        </span>
      </label>
      {fieldErrors.privacy_accepted && (
        <p className="text-xs text-destructive" role="alert">
          {fieldErrors.privacy_accepted}
        </p>
      )}

      {error && <p className="text-sm font-medium text-destructive">{error}</p>}

      <button
        type="submit"
        disabled={sending}
        className="flex w-full items-center justify-center gap-2 bg-brand px-6 py-3.5 font-sans text-button-md font-bold tracking-[0.8px] text-white uppercase transition-colors hover:bg-brand/90 disabled:opacity-50"
      >
        {sending ? t("sending") : t("submit")}
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </button>
    </form>
  );
}
