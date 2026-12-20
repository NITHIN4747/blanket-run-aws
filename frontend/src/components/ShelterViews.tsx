"use client";

import { useEffect, useState } from "react";
import type { ActiveClaim } from "@/components/DispatchView";
import type { Shelter } from "@/lib/types";

interface ShelterRequestsViewProps {
  shelters: Shelter[];
  onToggleUrgency: (shelter: Shelter, nextUrgency: "SURGE" | "NORMAL") => void;
  updatingShelterId?: string | null;
}

export function ShelterRequestsView({
  shelters,
  onToggleUrgency,
  updatingShelterId,
}: ShelterRequestsViewProps) {
  const totalNeed = shelters.reduce((s, x) => s + x.neededQty, 0);
  const totalInTransit = shelters.reduce((s, x) => s + x.inTransitQty, 0);
  const totalDelivered = shelters.reduce((s, x) => s + x.deliveredQty, 0);
  const surgeCount = shelters.filter((s) => s.urgency === "SURGE").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div className="stats-row">
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Unmet need</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 2 }}>{totalNeed}</div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>On the way</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--brand-orange)", marginTop: 2 }}>
            {totalInTransit}
          </div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Delivered today</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--brand-green)", marginTop: 2 }}>
            {totalDelivered}
          </div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Active surges</div>
          <div
            className="tabular"
            style={{ fontSize: 24, fontWeight: 800, color: surgeCount > 0 ? "var(--brand-red)" : "var(--text)", marginTop: 2 }}
          >
            {surgeCount}
          </div>
        </div>
      </div>

      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Shelter Demand &amp; Surge Controls
          </h2>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            Updates trigger EventBridge + SNS mid-route alerts
          </span>
        </div>

        <div className="hub-list">
          {shelters.map((s) => {
            const isSurge = s.urgency === "SURGE";
            const isBusy = updatingShelterId === s.shelterId;
            const pct = s.neededQty > 0 ? Math.min(100, Math.round((s.deliveredQty / s.neededQty) * 100)) : 100;

            return (
              <div
                key={s.shelterId}
                className="app-card"
                style={{
                  borderColor: isSurge ? "#fecaca" : "var(--border)",
                  background: isSurge ? "#fff5f5" : "#ffffff",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{s.name}</div>
                    <div className="tabular" style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                      {s.neededQty} needed · {s.inTransitQty} in transit · {s.deliveredQty} delivered
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: "3px 8px",
                      borderRadius: 6,
                      background: isSurge ? "var(--brand-red)" : "#f2f4f7",
                      color: isSurge ? "#ffffff" : "#475467",
                    }}
                  >
                    {isSurge ? "URGENT" : s.urgency}
                  </span>
                </div>

                <div style={{ height: 5, borderRadius: 999, background: "#e2e8f0", marginTop: 12, overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: "var(--brand-green)" }} />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
                  <button
                    onClick={() => onToggleUrgency(s, isSurge ? "NORMAL" : "SURGE")}
                    disabled={isBusy}
                    className={`btn-glass ${isSurge ? "" : "btn-surge"}`}
                  >
                    {isBusy ? "Updating..." : isSurge ? "Mark Normal" : "Trigger Cold-Wave Surge (+20)"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

interface IncomingRunsViewProps {
  claims: ActiveClaim[];
  shelters: Shelter[];
  onConfirmReceipt: (claimId: string) => void;
  updatingClaimId?: string | null;
}

export function IncomingRunsView({
  claims,
  shelters,
  onConfirmReceipt,
  updatingClaimId,
}: IncomingRunsViewProps) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const shelterMap = new Map(shelters.map((s) => [s.shelterId, s]));

  useEffect(() => {
    const t = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const incoming = claims.filter((c) => c.status !== "DELIVERED");
  const receipts = claims.filter((c) => c.status === "DELIVERED");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
          Incoming Runs (Volunteers En Route)
        </h2>
        <span className="tabular" style={{ fontSize: 13, color: "var(--text-muted)" }}>
          {incoming.length} en route
        </span>
      </div>

      {incoming.length === 0 ? (
        <div className="app-card" style={{ padding: 32, textAlign: "center" }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>No volunteer deliveries are currently headed to this shelter.</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 6 }}>
            Active volunteer dispatches and delivery confirmation controls appear here automatically.
          </div>
        </div>
      ) : (
        <div className="hub-list">
          {incoming.map((c) => {
            const shelter = shelterMap.get(c.shelterId);
            const rem = Math.max(0, c.leaseExpiresAt - nowSec);
            const isUpdating = updatingClaimId === c.claimId;
            return (
              <div key={c.claimId} className="app-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>
                      {c.qty} unit{c.qty > 1 ? "s" : ""} → {shelter?.name || c.shelterId}
                    </div>
                    <div className="tabular" style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                      Bundle {c.bundleId} · Order {c.claimId} · {Math.floor(rem / 60)}:{String(rem % 60).padStart(2, "0")} ETA
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: c.status === "PICKED_UP" ? "var(--brand-green-soft)" : "var(--brand-orange-soft)",
                      color: c.status === "PICKED_UP" ? "#047857" : "#c2410c",
                    }}
                  >
                    {c.status === "PICKED_UP" ? "IN_TRANSIT" : "CLAIMED_HOLD"}
                  </span>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                  <button
                    onClick={() => onConfirmReceipt(c.claimId)}
                    disabled={isUpdating || c.status !== "PICKED_UP"}
                    className="btn-claim"
                  >
                    {isUpdating ? "Confirming..." : c.status === "PICKED_UP" ? "Confirm Receipt" : "Awaiting Pickup"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {receipts.length > 0 && (
        <div className="app-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 8 }}>
            DELIVERED RECEIPTS ({receipts.length})
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
            {receipts.map((c) => (
              <div key={c.claimId} className="tabular" style={{ color: "#047857" }}>
                Delivered {c.qty} unit{c.qty > 1 ? "s" : ""} ({c.bundleId}) → {shelterMap.get(c.shelterId)?.name || c.shelterId}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
