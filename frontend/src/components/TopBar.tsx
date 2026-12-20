"use client";

import { useState } from "react";
import { useRole } from "@/context/RoleContext";
import type { Role } from "@/lib/types";

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "Volunteer", label: "Volunteer" },
  { value: "CollectionHub", label: "Hub" },
  { value: "ShelterCoordinator", label: "Shelter" },
];
const VOLUNTEERS = ["vol-1", "vol-2"];
const CITIES = ["Delhi"];

export interface FeedNotification {
  id: string;
  tone: "surge" | "info" | "ok";
  title: string;
  detail: string;
}

interface TopBarProps {
  city: string;
  onCityChange: (city: string) => void;
  updatedAt?: string;
  onRefresh: () => void;
  onOpenIntake: () => void;
  onQuickSurge: () => void;
  onGoHome: () => void;
  onRoleSwitched: (role: Role) => void;
  onNotificationSelect: (notification: FeedNotification) => void;
  loading: boolean;
  boardError?: string;
  notifications: FeedNotification[];
}

export function TopBar({
  city,
  onCityChange,
  onRefresh,
  onOpenIntake,
  onQuickSurge,
  onGoHome,
  onRoleSwitched,
  onNotificationSelect,
  loading,
  boardError,
  notifications,
}: TopBarProps) {
  const { role, setRole, volunteerId, setVolunteerId } = useRole();
  const [bellOpen, setBellOpen] = useState(false);

  const unreadCount = notifications.filter((n) => n.tone === "surge").length || notifications.length;

  return (
    <header className="app-header">
      <div
        className="app-container"
        style={{
          minHeight: 64,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          paddingTop: 10,
          paddingBottom: 10,
        }}
      >
        {/* Left: Brand + Location */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button
            type="button"
            onClick={onGoHome}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              border: "none",
              background: "transparent",
              padding: 0,
              cursor: "pointer",
            }}
            aria-label="Go to primary board"
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: boardError ? "var(--brand-red)" : "var(--brand-orange)",
                display: "inline-block",
              }}
            />
            <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.03em", color: "var(--text)" }}>
              BlanketRun
            </span>
          </button>

          <div style={{ width: 1, height: 20, background: "var(--border)" }} />

          <select
            aria-label="Select city"
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            style={{
              border: "none",
              background: "transparent",
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text)",
              padding: "4px 2px",
              cursor: "pointer",
            }}
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Center: Segmented Role Switcher */}
        <div
          role="group"
          aria-label="Switch active role"
          style={{
            display: "inline-flex",
            padding: 3,
            borderRadius: 999,
            background: "#f2f4f7",
            border: "1px solid var(--border)",
            gap: 2,
          }}
        >
          {ROLE_OPTIONS.map((opt) => {
            const active = role === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => {
                  setRole(opt.value);
                  onRoleSwitched(opt.value);
                }}
                style={{
                  padding: "6px 14px",
                  borderRadius: 999,
                  border: "none",
                  background: active ? "#ffffff" : "transparent",
                  color: active ? "var(--text)" : "var(--text-muted)",
                  fontSize: 12,
                  fontWeight: active ? 700 : 600,
                  boxShadow: active ? "0 1px 3px rgba(16, 24, 40, 0.1)" : "none",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Right: Volunteer ID (only Volunteer), Notification Bell, Role-specific CTA */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, position: "relative" }}>
          {role === "Volunteer" && (
            <select
              aria-label="Select volunteer ID"
              value={volunteerId}
              onChange={(e) => setVolunteerId(e.target.value)}
              className="btn-glass"
              style={{ fontWeight: 600, padding: "6px 10px", fontSize: 12 }}
            >
              {VOLUNTEERS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setBellOpen((o) => !o)}
            aria-label="Alerts feed"
            className="btn-glass"
            style={{ position: "relative", padding: "6px 12px", fontSize: 12 }}
          >
            Alerts
            {unreadCount > 0 && (
              <span
                className="tabular"
                style={{
                  marginLeft: 6,
                  padding: "1px 6px",
                  borderRadius: 999,
                  background: notifications.some((n) => n.tone === "surge") ? "var(--brand-red)" : "var(--text)",
                  color: "#ffffff",
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div
              className="glass-panel"
              style={{
                position: "absolute",
                top: 42,
                right: 0,
                width: 300,
                padding: 12,
                zIndex: 50,
                boxShadow: "0 12px 28px rgba(16, 24, 40, 0.14)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <strong style={{ fontSize: 12 }}>Event Feed</strong>
                <button
                  onClick={() => setBellOpen(false)}
                  style={{ border: "none", background: "transparent", cursor: "pointer", fontSize: 12, color: "var(--text-muted)" }}
                >
                  Close
                </button>
              </div>
              {notifications.length === 0 ? (
                <div style={{ fontSize: 12, color: "var(--text-muted)", padding: "8px 0" }}>No active alerts.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {notifications.map((n) => (
                    <button
                      type="button"
                      key={n.id}
                      onClick={() => {
                        onNotificationSelect(n);
                        setBellOpen(false);
                      }}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 10px",
                        borderRadius: 8,
                        fontSize: 12,
                        background: n.tone === "surge" ? "var(--brand-red-soft)" : n.tone === "ok" ? "var(--brand-green-soft)" : "#f8fafc",
                        border: n.tone === "surge" ? "1px solid #fecaca" : "1px solid var(--border)",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ fontWeight: 700, color: n.tone === "surge" ? "#991b1b" : "var(--text)" }}>
                        {n.title}
                      </div>
                      <div style={{ color: "var(--text-muted)", marginTop: 2 }}>{n.detail}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button onClick={onRefresh} disabled={loading} className="btn-glass" style={{ padding: "6px 12px", fontSize: 12 }}>
            {loading ? "..." : "Refresh"}
          </button>

          {role === "CollectionHub" && (
            <button onClick={onOpenIntake} className="btn-glass btn-primary" style={{ padding: "6px 14px", fontSize: 12 }}>
              + Report Stock
            </button>
          )}

          {role === "ShelterCoordinator" && (
            <button onClick={onQuickSurge} className="btn-glass btn-surge" style={{ padding: "6px 14px", fontSize: 12 }}>
              Trigger Surge
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
