"use client";

import { useRole } from "@/context/RoleContext";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["CollectionHub", "Volunteer", "ShelterCoordinator"];
const CITIES = ["Delhi", "Jaipur", "Chennai"];

interface TopBarProps {
  city: string;
  onCityChange: (city: string) => void;
  updatedAt?: string;
  onRefresh: () => void;
  loading: boolean;
}

export function TopBar({ city, onCityChange, updatedAt, onRefresh, loading }: TopBarProps) {
  const { role, setRole, volunteerId } = useRole();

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
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em" }}>
            Blanket Run
          </h1>
          <span
            style={{
              fontSize: 11,
              padding: "2px 8px",
              borderRadius: 999,
              background: "rgba(16, 185, 129, 0.16)",
              border: "1px solid rgba(16, 185, 129, 0.4)",
              color: "#6ee7b7",
              fontWeight: 500,
            }}
          >
            LIVE · us-east-1
          </span>
        </div>
        <p className="tabular" style={{ margin: "4px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
          Role: <strong style={{ color: "var(--text-primary)" }}>{role}</strong> ({volunteerId})
          {updatedAt ? ` · Synced ${updatedAt}` : ""}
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

        <button onClick={onRefresh} disabled={loading} className="btn-glass">
          {loading ? "Syncing..." : "Refresh"}
        </button>
      </div>
    </header>
  );
}
