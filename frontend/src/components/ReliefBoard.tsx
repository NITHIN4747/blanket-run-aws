"use client";

import type { Bundle, Hub, Shelter } from "@/lib/types";

interface ReliefBoardProps {
  hubs: Hub[];
  bundles: Bundle[];
  shelters: Shelter[];
  onQuickClaim: (bundle: Bundle) => void;
}

const URGENCY_STYLE: Record<Shelter["urgency"], { bg: string; border: string; color: string }> = {
  NORMAL: { bg: "rgba(59, 130, 246, 0.14)", border: "rgba(59, 130, 246, 0.4)", color: "#93c5fd" },
  SURGE: { bg: "rgba(244, 63, 94, 0.18)", border: "rgba(244, 63, 94, 0.5)", color: "#fda4af" },
  FULFILLED: { bg: "rgba(16, 185, 129, 0.16)", border: "rgba(16, 185, 129, 0.45)", color: "#6ee7b7" },
};

export function ReliefBoard({ hubs, bundles, shelters, onQuickClaim }: ReliefBoardProps) {
  const hubMap = new Map(hubs.map((h) => [h.hubId, h]));

  return (
    <section className="glass-panel gs-reveal" style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>1. Live Relief Board</h2>
        <span className="tabular" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
          {bundles.length} bundles · {shelters.length} shelters
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <h3 style={{ margin: "0 0 10px", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-secondary)" }}>
            Collection Hubs & Bundles
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {bundles.length === 0 && (
              <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: 0 }}>No bundles in this city yet.</p>
            )}
            {bundles.map((b) => {
              const hub = hubMap.get(b.hubId);
              const pct = b.qtyTotal > 0 ? Math.round((b.qtyAvailable / b.qtyTotal) * 100) : 0;
              return (
                <div
                  key={b.bundleId}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{hub?.name || b.hubId}</div>
                      <div className="tabular" style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                        {b.itemType} · {b.qtyAvailable}/{b.qtyTotal} available · v{b.version}
                      </div>
                    </div>
                    <button
                      onClick={() => onQuickClaim(b)}
                      disabled={b.qtyAvailable <= 0}
                      className="btn-glass btn-primary"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                    >
                      {b.qtyAvailable > 0 ? "Claim 1" : "Empty"}
                    </button>
                  </div>
                  <div style={{ height: 4, borderRadius: 999, background: "rgba(255,255,255,0.08)", marginTop: 10, overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: "var(--accent-blue)", transition: "width 0.3s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 10px", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-secondary)" }}>
            Night Shelters & Demand
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {shelters.length === 0 && (
              <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: 0 }}>No shelters in this city yet.</p>
            )}
            {shelters.map((s) => {
              const badge = URGENCY_STYLE[s.urgency];
              return (
                <div
                  key={s.shelterId}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</div>
                    <span
                      style={{
                        fontSize: 11,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: badge.bg,
                        border: `1px solid ${badge.border}`,
                        color: badge.color,
                        fontWeight: 600,
                      }}
                    >
                      {s.urgency}
                    </span>
                  </div>
                  <div className="tabular" style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>
                    Needed: {s.neededQty} · In Transit: {s.inTransitQty} · Delivered: {s.deliveredQty}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
