"use client";

import { useRole } from "@/context/RoleContext";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["Volunteer", "CollectionHub", "ShelterCoordinator"];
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
  onRefresh,
  onOpenIntake,
  loading,
  boardError,
}: TopBarProps) {
  const { role, setRole, volunteerId, setVolunteerId } = useRole();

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
        {/* Left: Brand + Location selector (Swiggy/Zomato style) */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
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
          </div>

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

        {/* Right: Role switcher + Report Stock CTA */}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <select
            aria-label="Select role"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            className="btn-glass"
            style={{ fontWeight: 600, padding: "7px 10px" }}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r === "CollectionHub" ? "Hub" : r === "ShelterCoordinator" ? "Shelter" : "Volunteer"}
              </option>
            ))}
          </select>

          {role === "Volunteer" && (
            <select
              aria-label="Select volunteer ID"
              value={volunteerId}
              onChange={(e) => setVolunteerId(e.target.value)}
              className="btn-glass"
              style={{ fontWeight: 600, padding: "7px 10px" }}
            >
              {VOLUNTEERS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          )}

          <button onClick={onRefresh} disabled={loading} className="btn-glass">
            {loading ? "..." : "Refresh"}
          </button>

          <button onClick={onOpenIntake} className="btn-glass btn-primary">
            + Report Stock
          </button>
        </div>
      </div>
    </header>
  );
}
