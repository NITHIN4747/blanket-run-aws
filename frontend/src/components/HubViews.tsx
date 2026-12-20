"use client";

import { useEffect, useState } from "react";
import type { ActiveClaim } from "@/components/DispatchView";
import { formatTime12hIST } from "@/lib/time";
import type { Bundle, Hub } from "@/lib/types";

interface HubInventoryViewProps {
  hubs: Hub[];
  bundles: Bundle[];
  claims: ActiveClaim[];
  onOpenIntake: () => void;
}

export function HubInventoryView({ hubs, bundles, claims, onOpenIntake }: HubInventoryViewProps) {
  const hubMap = new Map(hubs.map((h) => [h.hubId, h]));
  const totalOnHand = bundles.reduce((s, b) => s + b.qtyAvailable, 0);
  const totalHeld = bundles.reduce((s, b) => s + Math.max(0, b.qtyTotal - b.qtyAvailable), 0);
  const lowStockCount = bundles.filter((b) => b.qtyAvailable > 0 && b.qtyAvailable <= 3).length;
  const activeClaimed = claims.filter((c) => c.status === "CLAIMED").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div className="stats-row">
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Units on-hand</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 2 }}>{totalOnHand}</div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Reserved / Claimed</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--brand-orange)", marginTop: 2 }}>
            {totalHeld}
          </div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Pending pickups</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--brand-green)", marginTop: 2 }}>
            {activeClaimed}
          </div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Low stock alerts</div>
          <div
            className="tabular"
            style={{ fontSize: 24, fontWeight: 800, color: lowStockCount > 0 ? "var(--brand-red)" : "var(--text)", marginTop: 2 }}
          >
            {lowStockCount}
          </div>
        </div>
      </div>

      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
              Hub Stock Pools ({bundles.length})
            </h2>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Live inventory locked by Cedar &amp; DynamoDB transactions
            </span>
          </div>
          <button onClick={onOpenIntake} className="btn-glass btn-primary">
            + Add Stock
          </button>
        </div>

        <div className="hub-list">
          {bundles.map((b) => {
            const hub = hubMap.get(b.hubId);
            const held = Math.max(0, b.qtyTotal - b.qtyAvailable);
            const pct = b.qtyTotal > 0 ? Math.min(100, Math.round((b.qtyAvailable / b.qtyTotal) * 100)) : 0;
            const isBlanket = b.itemType === "blanket";

            return (
              <div key={b.bundleId} className="app-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{hub?.name || b.hubId}</div>
                    <div className="tabular" style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                      {isBlanket ? "Blankets" : "Winter Jackets"} · {b.qtyAvailable}/{b.qtyTotal} available · v{b.version}
                      {hub ? ` · Open till ${formatTime12hIST(hub.openUntil)}` : ""}
                    </div>
                  </div>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: 6,
                      background: held > 0 ? "var(--brand-orange-soft)" : "var(--brand-green-soft)",
                      color: held > 0 ? "#c2410c" : "#047857",
                    }}
                  >
                    {held > 0 ? `${held} held` : "Full pool"}
                  </span>
                </div>

                <div style={{ height: 5, borderRadius: 999, background: "#f2f4f7", marginTop: 12, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      background: isBlanket ? "var(--brand-orange)" : "var(--brand-green)",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

interface PendingPickupsViewProps {
  claims: ActiveClaim[];
  onHandOver: (claimId: string) => void;
  updatingClaimId?: string | null;
}

export function PendingPickupsView({ claims, onHandOver, updatingClaimId }: PendingPickupsViewProps) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [pins, setPins] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const pending = claims.filter((c) => c.status === "CLAIMED");
  const completed = claims.filter((c) => c.status !== "CLAIMED");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
          Pending Pickups (Incoming Volunteers)
        </h2>
        <span className="tabular" style={{ fontSize: 13, color: "var(--text-muted)" }}>
          {pending.length} awaiting handover
        </span>
      </div>

      {pending.length === 0 ? (
        <div className="app-card" style={{ padding: 32, textAlign: "center" }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>No volunteers are currently headed to this hub for pickup.</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 6 }}>
            When a volunteer claims a bundle, their pickup hold and handshake PIN appear here.
          </div>
        </div>
      ) : (
        <div className="hub-list">
          {pending.map((c) => {
            const rem = Math.max(0, c.leaseExpiresAt - nowSec);
            const mins = Math.floor(rem / 60);
            const secs = rem % 60;
            const isUpdating = updatingClaimId === c.claimId;
            return (
              <div key={c.claimId} className="app-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>
                      {c.qty} unit{c.qty > 1 ? "s" : ""} · Bundle {c.bundleId}
                    </div>
                    <div className="tabular" style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                      Claim {c.claimId} · Destination {c.shelterId}
                    </div>
                  </div>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: "var(--brand-orange-soft)",
                      color: "#c2410c",
                    }}
                  >
                    CLAIMED_HOLD · {mins}:{String(secs).padStart(2, "0")}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="4-digit PIN (optional)"
                    value={pins[c.claimId] || ""}
                    onChange={(e) => setPins((prev) => ({ ...prev, [c.claimId]: e.target.value }))}
                    style={{ padding: "7px 10px", fontSize: 12, width: 150 }}
                  />
                  <button
                    onClick={() => onHandOver(c.claimId)}
                    disabled={isUpdating}
                    className="btn-claim"
                    style={{ marginLeft: "auto" }}
                  >
                    {isUpdating ? "Verifying..." : "Verify & Hand Over"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {completed.length > 0 && (
        <div className="app-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 8 }}>
            HANDED OVER TODAY ({completed.length})
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
            {completed.map((c) => (
              <div key={c.claimId} className="tabular" style={{ color: "var(--text-muted)" }}>
                {c.qty} unit{c.qty > 1 ? "s" : ""} ({c.bundleId}) → {c.shelterId} · <strong>{c.status}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
