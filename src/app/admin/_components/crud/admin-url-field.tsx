"use client";

import { AdminFormField } from "@/app/admin/_components/crud/admin-form-field";
import { AdminInput as Input } from "@/app/admin/_components/crud/admin-input";
import { getUrlValidationError } from "@/lib/forms/url-validation";
import { useId, useState } from "react";

interface AdminUrlFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  description?: string;
  error?: string;
  onClearError?: () => void;
  onValidationChange?: (error: string | undefined) => void;
  required?: boolean;
  allowRelative?: boolean;
  showValidationError?: boolean;
  name?: string;
  fieldPath?: string;
  className?: string;
}

export function AdminUrlField({
  label,
  value,
  onChange,
  placeholder,
  description = "Use um link seguro começando com https://.",
  error,
  onClearError,
  onValidationChange,
  required = false,
  allowRelative = false,
  showValidationError = false,
  name,
  fieldPath,
  className,
}: Readonly<AdminUrlFieldProps>) {
  const id = useId();
  const errorId = `${id}-error`;
  const [touched, setTouched] = useState(false);
  const validationError = getUrlValidationError(value, {
    allowRelative,
    required,
  });
  const fieldError =
    error ?? (touched || showValidationError ? validationError : undefined);

  return (
    <AdminFormField
      label={label}
      htmlFor={id}
      required={required}
      description={
        allowRelative
          ? "Aceita também caminhos internos, como /sobre."
          : description
      }
      error={fieldError}
      errorId={fieldError ? errorId : undefined}
      className={className}
    >
      <Input
        id={id}
        name={name}
        data-field-path={fieldPath}
        type="url"
        value={value}
        placeholder={placeholder}
        required={required}
        aria-invalid={fieldError ? true : undefined}
        aria-describedby={fieldError ? errorId : undefined}
        onChange={(event) => {
          const nextValue = event.currentTarget.value;
          onClearError?.();
          onChange(nextValue);
          if (touched) {
            onValidationChange?.(
              getUrlValidationError(nextValue, { allowRelative, required }),
            );
          }
        }}
        onBlur={() => {
          setTouched(true);
          onValidationChange?.(validationError);
        }}
      />
    </AdminFormField>
  );
}
