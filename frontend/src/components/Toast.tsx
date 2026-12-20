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
    const t = setTimeout(() => onDismiss(toast.id), 2500);
    return () => clearTimeout(t);
  }, [toast.id, onDismiss]);

  const palette =
    toast.tone === "success"
      ? {
          bg: "#ecfdf5",
          border: "#6ee7b7",
          text: "#065f46",
          btnBg: "#d1fae5",
          btnBorder: "#34d399",
          btnText: "#065f46",
        }
      : toast.tone === "warn"
      ? {
          bg: "#fffbeb",
          border: "#fcd34d",
          text: "#92400e",
          btnBg: "#fef3c7",
          btnBorder: "#fbbf24",
          btnText: "#92400e",
        }
      : toast.tone === "info"
      ? {
          bg: "#ffffff",
          border: "#bae6fd",
          text: "#0f172a",
          btnBg: "#f0f9ff",
          btnBorder: "#7dd3fc",
          btnText: "#0369a1",
        }
      : {
          bg: "#fef2f2",
          border: "#fca5a5",
          text: "#991b1b",
          btnBg: "#fee2e2",
          btnBorder: "#f87171",
          btnText: "#991b1b",
        };

  return (
    <div
      role="status"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "10px 14px",
        borderRadius: 12,
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        color: palette.text,
        boxShadow: "0 10px 25px rgba(15, 23, 42, 0.12)",
        fontSize: 13,
        fontWeight: 600,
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
            border: `1px solid ${palette.btnBorder}`,
            background: palette.btnBg,
            color: palette.btnText,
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
          color: palette.text,
          opacity: 0.7,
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
        width: "min(440px, calc(100vw - 32px))",
        pointerEvents: "none",
      }}
    >
      {toasts.slice(-3).map((t) => (
        <SnackbarItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
