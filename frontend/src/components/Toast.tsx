"use client";

import { useEffect } from "react";

export interface ToastMessage {
  id: number;
  tone: "success" | "warn" | "error" | "info";
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface SnackbarItemProps {
  toast: ToastMessage;
  onDismiss: (id: number) => void;
}

function SnackbarItem({ toast, onDismiss }: SnackbarItemProps) {
  useEffect(() => {
    const t = setTimeout(() => onDismiss(toast.id), 5000);
    return () => clearTimeout(t);
  }, [toast.id, onDismiss]);

  const palette =
    toast.tone === "success"
      ? { bg: "#064e3b", border: "#10b981", text: "#ecfdf5" }
      : toast.tone === "warn"
      ? { bg: "#78350f", border: "#f59e0b", text: "#fffbeb" }
      : toast.tone === "info"
      ? { bg: "#0f172a", border: "#38bdf8", text: "#f0f9ff" }
      : { bg: "#7f1d1d", border: "#ef4444", text: "#fef2f2" };

  return (
    <div
      role="status"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "12px 16px",
        borderRadius: 12,
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        color: palette.text,
        boxShadow: "0 12px 32px rgba(15, 23, 42, 0.28)",
        fontSize: 13,
        fontWeight: 500,
        width: "100%",
        pointerEvents: "auto",
      }}
    >
      <span style={{ flex: 1 }}>{toast.text}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={() => {
            toast.onAction?.();
            onDismiss(toast.id);
          }}
          style={{
            padding: "4px 10px",
            borderRadius: 6,
            border: "1px solid rgba(255,255,255,0.4)",
            background: "rgba(255,255,255,0.14)",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {toast.actionLabel}
        </button>
      )}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        style={{
          border: "none",
          background: "transparent",
          color: "rgba(255,255,255,0.75)",
          fontSize: 16,
          lineHeight: 1,
          cursor: "pointer",
          padding: 0,
        }}
      >
        ×
      </button>
    </div>
  );
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function Toast({ toasts, onDismiss }: ToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      style={{
        position: "fixed",
        bottom: 24,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 60,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        width: "min(480px, calc(100vw - 32px))",
        pointerEvents: "none",
      }}
    >
      {toasts.slice(-3).map((t) => (
        <SnackbarItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
