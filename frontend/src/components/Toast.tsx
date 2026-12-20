"use client";

import { useEffect } from "react";

export interface ToastMessage {
  id: number;
  tone: "success" | "warn" | "error";
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, 5500);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const palette =
    toast.tone === "success"
      ? { bg: "#064e3b", border: "#10b981", text: "#ecfdf5" }
      : toast.tone === "warn"
      ? { bg: "#78350f", border: "#f59e0b", text: "#fffbeb" }
      : { bg: "#7f1d1d", border: "#ef4444", text: "#fef2f2" };

  return (
    <div
      role="status"
      style={{
        position: "fixed",
        bottom: 24,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 18px",
        borderRadius: 12,
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        color: palette.text,
        boxShadow: "0 12px 32px rgba(15, 23, 42, 0.28)",
        fontSize: 13,
        fontWeight: 500,
        maxWidth: "calc(100vw - 32px)",
      }}
    >
      <span>{toast.text}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          onClick={() => {
            toast.onAction?.();
            onDismiss();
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
        onClick={onDismiss}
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
