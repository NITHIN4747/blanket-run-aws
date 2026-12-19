"use client";

import type { Bundle, Hub, Shelter } from "@/lib/types";
import type { ActiveClaim } from "@/components/DispatchView";

interface SystemSidebarProps {
  hubs: Hub[];
  bundles: Bundle[];
  shelters: Shelter[];
  claims: ActiveClaim[];
  activeStep: number;
}

export function SystemSidebar({ hubs, bundles, shelters, claims, activeStep }: SystemSidebarProps) {
  const availableUnits = bundles.reduce((sum, b) => sum + b.qtyAvailable, 0);
  const shelterInTransit = shelters.reduce((sum, s) => sum + s.inTransitQty, 0);
  const localClaimsInTransit = claims.filter((c) => c.status === "CLAIMED" || c.status === "PICKED_UP").length;
  const inTransitCount = Math.max(shelterInTransit, localClaimsInTransit);
  const deliveredCount = shelters.reduce((sum, s) => sum + s.deliveredQty, 0);
  const surgeShelters = shelters.filter((s) => s.urgency === "SURGE");

  const mapTitle =
    activeStep === 1
      ? "SYSTEM MAP & OVERVIEW"
      : activeStep === 2
      ? "LIVE DISPATCH MAP & ROUTES"
      : "LIVE DELIVERY & DROP-OFF TRACKING";

  return (
    <aside style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="glass-panel" style={{ padding: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.04em", color: "var(--text-primary)", marginBottom: 10 }}>
          {mapTitle}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", alignItems: "center", gap: 8 }}>
          <svg viewBox="0 0 220 220" width="100%" style={{ height: "auto" }} aria-label="3-layer dispatch topology">
            {/* Layer 1: Blue (Active Dispatch / Cedar) */}
            <g transform="translate(15, 132)">
              <polygon points="95,0 185,30 95,60 5,30" fill="#dbeafe" stroke="#3b82f6" strokeWidth="1.5" />
              <polygon points="5,30 95,60 95,72 5,42" fill="#93c5fd" />
              <polygon points="95,60 185,30 185,42 95,72" fill="#60a5fa" />
              <path d="M55 30 L95 18 L135 30 L95 44 Z" fill="none" stroke="#2563eb" strokeWidth="1.2" strokeDasharray="3 2" />
              <circle cx="55" cy="30" r="3.5" fill="#1d4ed8" />
              <circle cx="135" cy="30" r="3.5" fill="#1d4ed8" />
            </g>
            {/* Layer 2: Amber (Collection Hubs) */}
            <g transform="translate(15, 72)">
              <polygon points="95,0 185,30 95,60 5,30" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.5" />
              <polygon points="5,30 95,60 95,72 5,42" fill="#fde68a" />
              <polygon points="95,60 185,30 185,42 95,72" fill="#fbbf24" />
              <path d="M62 28 L95 36 L128 24" fill="none" stroke="#d97706" strokeWidth="1.3" />
              <circle cx="62" cy="28" r="3.5" fill="#b45309" />
              <circle cx="128" cy="24" r="3.5" fill="#b45309" />
            </g>
            {/* Layer 3: Coral (Surge Shelters) */}
            <g transform="translate(15, 12)">
              <polygon points="95,0 185,30 95,60 5,30" fill="#fee2e2" stroke="#ef4444" strokeWidth="1.5" />
              <polygon points="5,30 95,60 95,72 5,42" fill="#fecaca" />
              <polygon points="95,60 185,30 185,42 95,72" fill="#f87171" />
              <circle cx="95" cy="22" r="4" fill="#dc2626" />
              <circle cx="120" cy="32" r="3.5" fill="#dc2626" />
            </g>
          </svg>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, fontSize: 11 }}>
            <div>
              <div style={{ fontWeight: 700, color: "#b91c1c" }}>SURGE SHELTERS</div>
              <div style={{ color: "var(--text-secondary)", marginTop: 2 }}>
                {surgeShelters.length > 0 ? surgeShelters.map((s) => s.name.split(" ")[0]).join(", ") : "None active"}
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: "#b45309" }}>COLLECTION HUBS</div>
              <div style={{ color: "var(--text-secondary)", marginTop: 2 }}>
                {hubs.length > 0 ? `${hubs.length} hubs live` : "No hubs"}
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: "#1d4ed8" }}>ACTIVE DISPATCH</div>
              <div style={{ color: "var(--text-secondary)", marginTop: 2 }}>
                Cedar + Atomic Lock
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.04em", color: "var(--text-primary)", marginBottom: 10 }}>
          ACTIVE DISPATCH MONITOR
        </div>

        <div className="kpi-3col">
          <div style={{ padding: 12, borderRadius: 12, background: "#eff6ff", border: "1px solid #bfdbfe" }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: "#1d4ed8" }}>Available</div>
            <div className="tabular" style={{ fontSize: 20, fontWeight: 700, color: "#1e3a8a", marginTop: 2 }}>{availableUnits}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 12, background: "#fffbeb", border: "1px solid #fde68a" }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: "#b45309" }}>In Transit</div>
            <div className="tabular" style={{ fontSize: 20, fontWeight: 700, color: "#78350f", marginTop: 2 }}>{inTransitCount}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 12, background: "#ecfdf5", border: "1px solid #a7f3d0" }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: "#047857" }}>Delivered</div>
            <div className="tabular" style={{ fontSize: 20, fontWeight: 700, color: "#064e3b", marginTop: 2 }}>{deliveredCount}</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 12, fontSize: 12 }}>
          {shelters.slice(0, 3).map((s) => (
            <div
              key={s.shelterId}
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingTop: 6,
                borderTop: "1px solid var(--border-default)",
              }}
            >
              <span style={{ fontWeight: 500 }}>{s.name}</span>
              <span
                className="tabular"
                style={{
                  fontWeight: 600,
                  color: s.urgency === "SURGE" ? "#b91c1c" : "#047857",
                }}
              >
                {s.urgency} · {s.neededQty} need
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
