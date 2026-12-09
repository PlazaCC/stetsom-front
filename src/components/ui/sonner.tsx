"use client";

import { Toaster as Sonner } from "sonner";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

/**
 * Wrapper do Toaster do Sonner com configurações do projeto.
 * Adicionar em layouts que precisam de toast feedback (ex: admin layout).
 */
export function Toaster() {
  const host = useSyncExternalStore(
    () => () => undefined,
    () => document.body,
    () => null,
  );

  if (!host) return null;

  return createPortal(
    <Sonner
      className="cms-toast-host"
      position="bottom-right"
      richColors
      closeButton
      style={{ zIndex: 1000 }}
      toastOptions={{
        classNames: {
          toast: "font-sans text-sm",
        },
      }}
    />,
    host,
  );
}
