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

export function DispatchView({
  claims,
  shelters,
  onUpdateStatus,
  updatingClaimId,
  dispatchError,
}: DispatchViewProps) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const surgeShelters = shelters.filter((s) => s.urgency === "SURGE");
  const shelterMap = new Map(shelters.map((s) => [s.shelterId, s.name]));

  useEffect(() => {
    const timer = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
          My Deliveries
        </h2>
        <span className="tabular" style={{ fontSize: 13, color: "var(--text-muted)" }}>
          {claims.length} active
        </span>
      </div>

      {surgeShelters.length > 0 && (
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

      {claims.length === 0 ? (
        <div className="app-card" style={{ padding: 32, textAlign: "center" }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>No active deliveries yet</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 6 }}>
            Go to <strong>Relief Stock</strong> and tap <strong>CLAIM</strong> on any bundle to start a pickup.
          </div>
        </div>
      ) : (
        <div className="hub-list">
          {claims.map((c) => {
            const remaining = Math.max(0, c.leaseExpiresAt - nowSec);
            const isUpdating = updatingClaimId === c.claimId;
            const shelterName = shelterMap.get(c.shelterId) || c.shelterId;
            const step = c.status === "DELIVERED" ? 3 : c.status === "PICKED_UP" ? 2 : 1;

            return (
              <div key={c.claimId} className="app-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>
                      Delivering to {shelterName}
                    </div>
                    <div className="tabular" style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
                      {c.qty} unit{c.qty > 1 ? "s" : ""} · Bundle {c.bundleId} · Order {c.claimId}
                    </div>
                  </div>
                  {c.status === "CLAIMED" && (
                    <span
                      className="tabular"
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: "var(--brand-orange-soft)",
                        color: "#c2410c",
                      }}
                    >
                      {formatTimer(remaining)} hold left
                    </span>
                  )}
                  {c.status === "DELIVERED" && (
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: "var(--brand-green-soft)",
                        color: "#047857",
                      }}
                    >
                      Completed
                    </span>
                  )}
                </div>

                {/* Swiggy/Zomato 3-step horizontal order tracker */}
                <div className="step-tracker">
                  <div className={`step-node ${step > 1 ? "step-node-done" : "step-node-active"}`}>
                    <div className="step-bar" />
                    <span>1. Claimed</span>
                  </div>
                  <div className={`step-node ${step > 2 ? "step-node-done" : step === 2 ? "step-node-active" : ""}`}>
                    <div className="step-bar" />
                    <span>2. Picked Up</span>
                  </div>
                  <div className={`step-node ${step === 3 ? "step-node-done" : ""}`}>
                    <div className="step-bar" />
                    <span>3. Delivered</span>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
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
            );
          })}
        </div>
      )}
    </div>
  );
}
