"use client";

import { useRole } from "@/context/RoleContext";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["CollectionHub", "Volunteer", "ShelterCoordinator"];
const VOLUNTEERS = ["vol-1", "vol-2"];
const CITIES = ["Delhi", "Jaipur", "Chennai"];

interface TopBarProps {
  city: string;
  onCityChange: (city: string) => void;
  updatedAt?: string;
  onRefresh: () => void;
  onOpenIntake: () => void;
  loading: boolean;
  boardError?: string;
}

export function TopBar({
  city,
  onCityChange,
  updatedAt,
  onRefresh,
  onOpenIntake,
  loading,
  boardError,
}: TopBarProps) {
  const { role, setRole, volunteerId, setVolunteerId } = useRole();

  return (
    <header
      className="glass-panel gs-reveal"
      style={{
        padding: "16px 20px",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 16,
      }}
    >
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em" }}>
            Blanket Run
          </h1>
          <span
            style={{
              fontSize: 11,
              padding: "2px 8px",
              borderRadius: 999,
              background: boardError ? "rgba(244, 63, 94, 0.16)" : "rgba(16, 185, 129, 0.16)",
              border: boardError ? "1px solid rgba(244, 63, 94, 0.45)" : "1px solid rgba(16, 185, 129, 0.4)",
              color: boardError ? "#fda4af" : "#6ee7b7",
              fontWeight: 500,
            }}
          >
            {boardError ? "SYNC ERROR" : "LIVE · us-east-1 · 5s poll"}
          </span>
        </div>
        <p className="tabular" style={{ margin: "4px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
          Role: <strong style={{ color: "var(--text-primary)" }}>{role}</strong>
          {role === "Volunteer" ? ` (${volunteerId})` : ""}
          {updatedAt ? ` · Synced ${updatedAt}` : " · Waiting for initial sync"}
          {boardError ? ` · ${boardError}` : ""}
        </p>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <select
          aria-label="Select city"
          value={city}
          onChange={(e) => onCityChange(e.target.value)}
          className="btn-glass"
          style={{ background: "rgba(15, 23, 42, 0.85)" }}
        >
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {ROLES.map((r) => (
          <button
            key={r}
            onClick={() => setRole(r)}
            className={`btn-glass ${role === r ? "btn-primary" : ""}`}
          >
            {r}
          </button>
        ))}

        {role === "Volunteer" && (
          <select
            aria-label="Select volunteer ID"
            value={volunteerId}
            onChange={(e) => setVolunteerId(e.target.value)}
            className="btn-glass tabular"
            style={{ background: "rgba(15, 23, 42, 0.85)" }}
          >
            {VOLUNTEERS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        )}

        <button onClick={onOpenIntake} className="btn-glass btn-primary">
          Paste WhatsApp Update
        </button>

        <button onClick={onRefresh} disabled={loading} className="btn-glass">
          {loading ? "Syncing..." : "Refresh"}
        </button>
      </div>
    </header>
  );
}
