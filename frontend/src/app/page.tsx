"use client";

import { useRole } from "@/context/RoleContext";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["CollectionHub", "Volunteer", "ShelterCoordinator"];

export default function HomePage() {
  const { role, setRole, volunteerId } = useRole();

  return (
    <main style={{ maxWidth: 1120, margin: "0 auto", padding: "24px 16px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #1e293b", paddingBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>Blanket Run</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#94a3b8" }}>
            Atomic Winter Relief Dispatch | Active Role: <strong>{role}</strong> ({volunteerId})
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {ROLES.map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              style={{
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #334155",
                background: role === r ? "#2563eb" : "#111827",
                color: "#f8fafc",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 24 }}>
        <div style={{ border: "1px solid #1e293b", borderRadius: 8, padding: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 16 }}>1. Live Relief Board</h2>
          <p style={{ color: "#94a3b8", fontSize: 13 }}>Hub stock, shelter demand bars, and freshness timestamps.</p>
        </div>
        <div style={{ border: "1px solid #1e293b", borderRadius: 8, padding: 16 }}>
          <h2 style={{ marginTop: 0, fontSize: 16 }}>2. Volunteer Dispatch View</h2>
          <p style={{ color: "#94a3b8", fontSize: 13 }}>1-tap claim, lease countdown timer, and mid-route reroute banner.</p>
        </div>
      </section>

      <section style={{ border: "1px solid #1e293b", borderRadius: 8, padding: 16, marginTop: 16 }}>
        <h2 style={{ marginTop: 0, fontSize: 16 }}>3. Judge Demo Controls</h2>
        <p style={{ color: "#94a3b8", fontSize: 13 }}>
          Split-Pane 2-Volunteer Race Condition Simulator + 1-Click Cold-Wave Surge trigger.
        </p>
      </section>
    </main>
  );
}
