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
}

export function DispatchView({ claims, shelters, onUpdateStatus }: DispatchViewProps) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const surgeShelters = shelters.filter((s) => s.urgency === "SURGE");

  useEffect(() => {
    const timer = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="glass-panel gs-reveal" style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>2. Volunteer Dispatch View</h2>
        <span className="tabular" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
          {claims.length} active claims
        </span>
      </div>

      {surgeShelters.length > 0 && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            background: "rgba(244, 63, 94, 0.14)",
            border: "1px solid rgba(244, 63, 94, 0.45)",
            marginBottom: 14,
            fontSize: 13,
            color: "#fecdd3",
          }}
        >
          <strong>Mid-Route Reroute Alert:</strong> {surgeShelters.map((s) => s.name).join(", ")} in SURGE status.
        </div>
      )}

      {claims.length === 0 ? (
        <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: 0 }}>
          Click <strong>Claim 1</strong> on any available bundle to start a lease timer.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {claims.map((c) => {
            const remaining = Math.max(0, c.leaseExpiresAt - nowSec);
            return (
              <div
                key={c.claimId}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div>
                  <div className="tabular" style={{ fontSize: 13, fontWeight: 600 }}>
                    {c.claimId} · {c.status}
                  </div>
                  <div className="tabular" style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                    Bundle {c.bundleId} → {c.shelterId} · Lease: {remaining}s
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {c.status === "CLAIMED" && (
                    <button onClick={() => onUpdateStatus(c.claimId, "PICKED_UP")} className="btn-glass btn-primary">
                      Mark Picked Up
                    </button>
                  )}
                  {c.status === "PICKED_UP" && (
                    <button onClick={() => onUpdateStatus(c.claimId, "DELIVERED")} className="btn-glass btn-primary">
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
