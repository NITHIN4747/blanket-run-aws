"use client";

import { useEffect, useState } from "react";
import type { Shelter } from "@/lib/types";

export interface ActiveClaim {
  claimId: string;
  bundleId: string;
  shelterId: string;
  qty: number;
  status: "CLAIMED" | "PICKED_UP" | "DELIVERED";
  leaseExpiresAt: number;
}

interface DispatchViewProps {
  claims: ActiveClaim[];
  shelters: Shelter[];
  onUpdateStatus: (claimId: string, status: "PICKED_UP" | "DELIVERED") => void;
  updatingClaimId?: string | null;
  dispatchError?: string;
}

function formatTimer(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function derivePin(claimId: string): string {
  let hash = 0;
  for (let i = 0; i < claimId.length; i++) {
    hash = (hash * 31 + claimId.charCodeAt(i)) % 9000;
  }
  return String(1000 + hash);
}

export function DispatchView({
  claims,
  shelters,
  onUpdateStatus,
  updatingClaimId,
  dispatchError,
}: DispatchViewProps) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [graceOffsets, setGraceOffsets] = useState<Record<string, number>>({});
  const [showPast, setShowPast] = useState(false);

  const surgeShelters = shelters.filter((s) => s.urgency === "SURGE");
  const shelterMap = new Map(shelters.map((s) => [s.shelterId, s]));

  useEffect(() => {
    const timer = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const activeClaims = claims.filter((c) => c.status !== "DELIVERED");
  const pastClaims = claims.filter((c) => c.status === "DELIVERED");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
          My Deliveries
        </h2>
        <span className="tabular" style={{ fontSize: 13, color: "var(--text-muted)" }}>
          {activeClaims.length} active · {pastClaims.length} completed
        </span>
      </div>

      {surgeShelters.length > 0 && activeClaims.length > 0 && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 12,
            background: "var(--brand-red-soft)",
            border: "1px solid #fecaca",
            fontSize: 13,
            color: "#991b1b",
            fontWeight: 500,
          }}
        >
          <strong>Priority redirect:</strong> {surgeShelters.map((s) => s.name).join(", ")} marked urgent.
        </div>
      )}

      {dispatchError && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 12,
            background: "var(--brand-red-soft)",
            border: "1px solid #fecaca",
            fontSize: 13,
            color: "#991b1b",
          }}
        >
          {dispatchError}
        </div>
      )}

      {activeClaims.length === 0 ? (
        <div className="app-card" style={{ padding: 32, textAlign: "center" }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>No active deliveries right now</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 6 }}>
            Go to <strong>Relief Stock</strong> and tap <strong>CLAIM</strong> on any bundle to start a pickup.
          </div>
        </div>
      ) : (
        <div className="hub-list">
          {activeClaims.map((c) => {
            const extra = graceOffsets[c.claimId] || 0;
            const remaining = Math.max(0, c.leaseExpiresAt + extra - nowSec);
            const isUpdating = updatingClaimId === c.claimId;
            const shelter = shelterMap.get(c.shelterId);
            const shelterName = shelter?.name || c.shelterId;
            const step = c.status === "PICKED_UP" ? 2 : 1;
            const pin = derivePin(c.claimId);

            return (
              <div key={c.claimId} className="app-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>
                      Delivering to {shelterName}
                    </div>
                    <div className="tabular" style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
                      {c.qty} unit{c.qty > 1 ? "s" : ""} · Bundle {c.bundleId} · PIN <strong>{pin}</strong>
                    </div>
                  </div>
                  <span
                    className="tabular"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: extra > 0 ? "#fffbeb" : "var(--brand-orange-soft)",
                      color: extra > 0 ? "#b45309" : "#c2410c",
                    }}
                  >
                    {c.status === "PICKED_UP" ? "IN_TRANSIT" : "CLAIMED_HOLD"} · {formatTimer(remaining)}
                  </span>
                </div>

                <div className="step-tracker">
                  <div className={`step-node ${step > 1 ? "step-node-done" : "step-node-active"}`}>
                    <div className="step-bar" />
                    <span>1. Claimed</span>
                  </div>
                  <div className={`step-node ${step === 2 ? "step-node-active" : ""}`}>
                    <div className="step-bar" />
                    <span>2. Picked Up</span>
                  </div>
                  <div className="step-node">
                    <div className="step-bar" />
                    <span>3. Delivered</span>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <button
                      type="button"
                      onClick={() => setGraceOffsets((prev) => ({ ...prev, [c.claimId]: (prev[c.claimId] || 0) + 900 }))}
                      className="btn-glass"
                      style={{ fontSize: 12, padding: "6px 10px" }}
                    >
                      Stuck in Traffic (+15m)
                    </button>
                    {shelter && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${shelter.lat},${shelter.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: 12, fontWeight: 600, color: "var(--brand-blue)", textDecoration: "none" }}
                      >
                        Open in Maps ↗
                      </a>
                    )}
                  </div>

                  <div>
                    {c.status === "CLAIMED" && (
                      <button
                        onClick={() => onUpdateStatus(c.claimId, "PICKED_UP")}
                        disabled={isUpdating}
                        className="btn-glass btn-primary"
                      >
                        {isUpdating ? "Updating..." : "Confirm Pickup"}
                      </button>
                    )}
                    {c.status === "PICKED_UP" && (
                      <button
                        onClick={() => onUpdateStatus(c.claimId, "DELIVERED")}
                        disabled={isUpdating}
                        className="btn-claim"
                      >
                        {isUpdating ? "Updating..." : "Confirm Delivery"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pastClaims.length > 0 && (
        <div className="app-card" style={{ padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 12, color: "var(--text-muted)" }}>
              PAST DELIVERIES ({pastClaims.length})
            </strong>
            <button onClick={() => setShowPast((v) => !v)} className="btn-glass" style={{ padding: "4px 10px", fontSize: 11 }}>
              {showPast ? "Hide" : "Show"}
            </button>
          </div>
          {showPast && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10, fontSize: 12 }}>
              {pastClaims.map((c) => (
                <div key={c.claimId} className="tabular" style={{ color: "#047857" }}>
                  Delivered {c.qty} unit{c.qty > 1 ? "s" : ""} ({c.bundleId}) → {shelterMap.get(c.shelterId)?.name || c.shelterId}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
