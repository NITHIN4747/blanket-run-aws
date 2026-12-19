"use client";

import { useState } from "react";
import type { AlternateBundle, Bundle, Hub, Shelter } from "@/lib/types";

interface ReliefBoardProps {
  hubs: Hub[];
  bundles: Bundle[];
  shelters: Shelter[];
  selectedShelterId: string;
  onSelectShelter: (shelterId: string) => void;
  onQuickClaim: (bundle: Bundle) => void;
  claimingBundleId: string | null;
  claimFeedback?: {
    kind: "success" | "conflict" | "error";
    message: string;
    alternateBundle?: AlternateBundle;
  } | null;
  onClearFeedback: () => void;
}

const URGENCY_STYLE: Record<Shelter["urgency"], { bg: string; border: string; color: string }> = {
  NORMAL: { bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" },
  SURGE: { bg: "#fef2f2", border: "#fecaca", color: "#b91c1c" },
  FULFILLED: { bg: "#ecfdf5", border: "#a7f3d0", color: "#047857" },
};

export function ReliefBoard({
  hubs,
  bundles,
  shelters,
  selectedShelterId,
  onSelectShelter,
  onQuickClaim,
  claimingBundleId,
  claimFeedback,
  onClearFeedback,
}: ReliefBoardProps) {
  const hubMap = new Map(hubs.map((h) => [h.hubId, h]));
  const [showClaimed, setShowClaimed] = useState(false);
  const activeBundles = bundles.filter((b) => b.qtyAvailable > 0);
  const emptyBundles = bundles.filter((b) => b.qtyAvailable <= 0);

  return (
    <section className="glass-panel gs-reveal" style={{ padding: 20 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, letterSpacing: "0.02em" }}>
            STEP 1: LIVE RELIEF BOARD (Supply & Demand Hubs)
          </h2>
          <span className="tabular" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
            {hubs.length} hubs · {bundles.length} bundles · {shelters.length} shelters
          </span>
        </div>

        {shelters.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label htmlFor="target-shelter" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Destination Shelter:
            </label>
            <select
              id="target-shelter"
              value={selectedShelterId}
              onChange={(e) => onSelectShelter(e.target.value)}
              className="btn-glass"
              style={{ background: "#ffffff", fontSize: 12, padding: "6px 10px" }}
            >
              {shelters.map((s) => (
                <option key={s.shelterId} value={s.shelterId}>
                  {s.name} ({s.urgency})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {claimFeedback && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            marginBottom: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            fontSize: 12,
            background:
              claimFeedback.kind === "success"
                ? "rgba(16, 185, 129, 0.14)"
                : claimFeedback.kind === "conflict"
                ? "rgba(245, 158, 11, 0.14)"
                : "#fef2f2",
            border:
              claimFeedback.kind === "success"
                ? "1px solid #a7f3d0"
                : claimFeedback.kind === "conflict"
                ? "1px solid rgba(245, 158, 11, 0.45)"
                : "1px solid #fecaca",
            color:
              claimFeedback.kind === "success"
                ? "#047857"
                : claimFeedback.kind === "conflict"
                ? "#b45309"
                : "#b91c1c",
          }}
        >
          <div>
            <strong>
              {claimFeedback.kind === "success"
                ? "Claimed: "
                : claimFeedback.kind === "conflict"
                ? "409 Conflict: "
                : "Action Notice: "}
            </strong>
            {claimFeedback.message}
            {claimFeedback.alternateBundle && (
              <span className="tabular">
                {" "}
                — Alternate available: {claimFeedback.alternateBundle.bundleId} at{" "}
                {hubMap.get(claimFeedback.alternateBundle.hubId)?.name || claimFeedback.alternateBundle.hubId} (
                {claimFeedback.alternateBundle.qtyAvailable} avail, v{claimFeedback.alternateBundle.version})
              </span>
            )}
          </div>
          <button onClick={onClearFeedback} className="btn-glass" style={{ padding: "4px 8px", fontSize: 11 }}>
            Dismiss
          </button>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-secondary)" }}>
              Collection Hubs & Available Bundles ({activeBundles.length})
            </h3>
            {emptyBundles.length > 0 && (
              <button
                onClick={() => setShowClaimed((v) => !v)}
                className="btn-glass"
                style={{ padding: "4px 10px", fontSize: 11 }}
              >
                {showClaimed ? `Hide ${emptyBundles.length} Claimed` : `Show ${emptyBundles.length} Claimed`}
              </button>
            )}
          </div>
          <div className="cards-2col">
            {activeBundles.length === 0 && !showClaimed && (
              <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: 0 }}>No available bundles in this city right now.</p>
            )}
            {(showClaimed ? bundles : activeBundles).map((b) => {
              const hub = hubMap.get(b.hubId);
              const pct = b.qtyTotal > 0 ? Math.min(100, Math.round((b.qtyAvailable / b.qtyTotal) * 100)) : 0;
              const isClaiming = claimingBundleId === b.bundleId;
              return (
                <div key={b.bundleId} className="qc-card" style={{ opacity: b.qtyAvailable <= 0 ? 0.65 : 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        padding: "2px 7px",
                        borderRadius: 6,
                        background: "#eff6ff",
                        color: "#1d4ed8",
                        border: "1px solid #bfdbfe",
                      }}
                    >
                      {b.itemType}
                    </span>
                    <span className="tabular" style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                      v{b.version} · {b.status}
                    </span>
                  </div>

                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}>{hub?.name || b.hubId}</div>
                    {hub && (
                      <div className="tabular" style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 3 }}>
                        Open until {hub.openUntil}
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <span className="tabular" style={{ fontSize: 13, fontWeight: 700 }}>
                        {b.qtyAvailable} / {b.qtyTotal} left
                      </span>
                      <button
                        onClick={() => onQuickClaim(b)}
                        disabled={b.qtyAvailable <= 0 || isClaiming || !selectedShelterId}
                        className="btn-claim-qc"
                      >
                        {isClaiming ? "CLAIMING" : b.qtyAvailable > 0 ? "CLAIM" : "EMPTY"}
                      </button>
                    </div>
                    <div style={{ height: 4, borderRadius: 999, background: "#e2e8f0", marginTop: 8, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: "#10b981", transition: "width 0.3s ease" }} />
                    </div>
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
          <div className="cards-2col">
            {shelters.length === 0 && (
              <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: 0 }}>No shelters in this city yet.</p>
            )}
            {shelters.map((s) => {
              const badge = URGENCY_STYLE[s.urgency] || URGENCY_STYLE.NORMAL;
              const deliveredPct = s.neededQty > 0 ? Math.min(100, Math.round((s.deliveredQty / s.neededQty) * 100)) : 100;
              const inTransitPct =
                s.neededQty > 0
                  ? Math.min(100 - deliveredPct, Math.round((s.inTransitQty / s.neededQty) * 100))
                  : 0;
              return (
                <div
                  key={s.shelterId}
                  style={{
                    padding: 16,
                    borderRadius: 16,
                    background:
                      s.urgency === "SURGE"
                        ? "#fff1f2"
                        : s.urgency === "FULFILLED"
                        ? "#ecfdf5"
                        : "#f8fafc",
                    border:
                      s.urgency === "SURGE"
                        ? "1px solid #fecdd3"
                        : s.shelterId === selectedShelterId
                        ? "1px solid #93c5fd"
                        : "1px solid #e2e8f0",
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
                  <div
                    style={{
                      height: 4,
                      borderRadius: 999,
                      background: "#e2e8f0",
                      marginTop: 10,
                      overflow: "hidden",
                      display: "flex",
                    }}
                  >
                    <div style={{ width: `${deliveredPct}%`, height: "100%", background: "var(--accent-emerald)", transition: "width 0.3s ease" }} />
                    <div style={{ width: `${inTransitPct}%`, height: "100%", background: "var(--accent-amber)", transition: "width 0.3s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div
        className="tabular"
        style={{
          marginTop: 16,
          padding: "10px 14px",
          borderRadius: 10,
          background: "#f8fafc",
          border: "1px solid var(--border-default)",
          fontSize: 12,
          color: "var(--text-secondary)",
        }}
      >
        <strong style={{ color: "var(--text-primary)" }}>Live Updates:</strong>{" "}
        {shelters.reduce((s, x) => s + x.neededQty, 0)} items needed across shelters ·{" "}
        {shelters.reduce((s, x) => s + x.inTransitQty, 0)} in transit ·{" "}
        {shelters.reduce((s, x) => s + x.deliveredQty, 0)} delivered
      </div>
    </section>
  );
}
