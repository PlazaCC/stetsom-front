"use client";

import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

type ToggleSwitchProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "disabled" | "onChange"
> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaDisabled?: boolean;
};

/** iOS-style switch. Black track when on, matching the DESTAQUE control in the specs table. */
export function ToggleSwitch({
  checked,
  onChange,
  disabled,
  ariaDisabled,
  className,
  onClick,
  ...buttonProps
}: ToggleSwitchProps) {
  return (
    <button
      {...buttonProps}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={ariaDisabled || undefined}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled && !ariaDisabled)
          onChange(!checked);
      }}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
        checked ? "bg-foreground" : "bg-zinc-200",
        (disabled || ariaDisabled) && "cursor-not-allowed opacity-40",
        className,
      )}
    >
      <span
        className={cn(
          "inline-block size-5 transform rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-5" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
