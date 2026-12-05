"use client";

import { toast as sonner, type ExternalToast } from "sonner";

type Message = Parameters<typeof sonner.success>[0];
type Kind = "success" | "error" | "info" | "warning" | "message";

/**
 * The app's single toast API (wraps sonner). Repeating the same message while it
 * is still visible updates that toast instead of stacking a duplicate.
 */
function deduped(kind: Kind) {
  return (message: Message, opts?: ExternalToast) =>
    sonner[kind](message, { ...opts, id: opts?.id ?? (typeof message === "string" ? `${kind}:${message}` : undefined) });
}

export const toast = Object.assign(deduped("message"), {
  success: deduped("success"),
  error: deduped("error"),
  info: deduped("info"),
  warning: deduped("warning"),
  message: deduped("message"),
  loading: sonner.loading,
  promise: sonner.promise,
  dismiss: sonner.dismiss,
  custom: sonner.custom,
});
