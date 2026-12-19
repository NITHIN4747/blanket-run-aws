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
  const sortedShelters = [...shelters].sort((a, b) =>
    a.urgency === "SURGE" && b.urgency !== "SURGE" ? -1 : b.urgency === "SURGE" && a.urgency !== "SURGE" ? 1 : 0
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Feedback Toast */}
      {claimFeedback && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 12,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            fontSize: 13,
            fontWeight: 500,
            background:
              claimFeedback.kind === "success"
                ? "var(--brand-green-soft)"
                : claimFeedback.kind === "conflict"
                ? "#fffbeb"
                : "var(--brand-red-soft)",
            border:
              claimFeedback.kind === "success"
                ? "1px solid #a7f3d0"
                : claimFeedback.kind === "conflict"
                ? "1px solid #fde68a"
                : "1px solid #fecaca",
            color:
              claimFeedback.kind === "success"
                ? "#065f46"
                : claimFeedback.kind === "conflict"
                ? "#92400e"
                : "#991b1b",
          }}
        >
          <span>
            <strong>
              {claimFeedback.kind === "success"
                ? "Claimed — "
                : claimFeedback.kind === "conflict"
                ? "Already claimed — "
                : "Notice — "}
            </strong>
            {claimFeedback.message}
          </span>
          <button onClick={onClearFeedback} className="btn-glass" style={{ padding: "4px 10px", fontSize: 12 }}>
            Dismiss
          </button>
        </div>
      )}

      {/* Section 1: Pick a Shelter (Urgent Near You — Swiggy/Zomato style) */}
      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Where are you delivering?
          </h2>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Tap a shelter to select destination</span>
        </div>

        <div className="shelter-strip">
          {sortedShelters.map((s) => {
            const selected = s.shelterId === selectedShelterId;
            const isSurge = s.urgency === "SURGE";
            return (
              <button
                key={s.shelterId}
                type="button"
                onClick={() => onSelectShelter(s.shelterId)}
                className="app-card"
                style={{
                  textAlign: "left",
                  cursor: "pointer",
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? "var(--brand-orange)" : isSurge ? "#fecaca" : "var(--border)",
                  background: selected ? "var(--brand-orange-soft)" : "#ffffff",
                  padding: "14px 16px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{s.name}</span>
                  {isSurge ? (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: "3px 8px",
                        borderRadius: 6,
                        background: "var(--brand-red)",
                        color: "#ffffff",
                        letterSpacing: "0.04em",
                      }}
                    >
                      URGENT
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 6,
                        background: "#f2f4f7",
                        color: "#475467",
                      }}
                    >
                      {s.urgency}
                    </span>
                  )}
                </div>
                <div className="tabular" style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
                  {s.neededQty} needed · {s.inTransitQty} on the way · {s.deliveredQty} delivered
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Available Stock Nearby (Clean Swiggy/Zomato Store List) */}
      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Available stock nearby ({activeBundles.length})
          </h2>
          {emptyBundles.length > 0 && (
            <button
              onClick={() => setShowClaimed((v) => !v)}
              className="btn-glass"
              style={{ padding: "5px 12px", fontSize: 12 }}
            >
              {showClaimed ? "Hide empty" : `Show ${emptyBundles.length} claimed`}
            </button>
          )}
        </div>

        <div className="hub-list">
          {activeBundles.length === 0 && !showClaimed && (
            <div className="app-card" style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
              All stock is currently claimed. Tap <strong>+ Report Stock</strong> to add a new donation bundle.
            </div>
          )}

          {(showClaimed ? bundles : activeBundles).map((b) => {
            const hub = hubMap.get(b.hubId);
            const isClaiming = claimingBundleId === b.bundleId;
            const isBlanket = b.itemType === "blanket";
            const pct = b.qtyTotal > 0 ? Math.min(100, Math.round((b.qtyAvailable / b.qtyTotal) * 100)) : 0;

            return (
              <div
                key={b.bundleId}
                className="app-card"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  opacity: b.qtyAvailable <= 0 ? 0.55 : 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flex: 1 }}>
                  {/* Clean typographic quantity thumbnail (Swiggy/Zomato item tile style) */}
                  <div
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: 12,
                      flexShrink: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      background: isBlanket ? "var(--brand-orange-soft)" : "var(--brand-green-soft)",
                      color: isBlanket ? "#c2410c" : "#047857",
                    }}
                  >
                    <span className="tabular" style={{ fontSize: 20, fontWeight: 800, lineHeight: 1 }}>
                      {b.qtyAvailable}
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", marginTop: 2 }}>
                      left
                    </span>
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>
                      {hub?.name || b.hubId}
                    </div>
                    <div className="tabular" style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
                      {isBlanket ? "Blankets" : "Winter Jackets"} · {b.qtyAvailable} of {b.qtyTotal} units
                      {hub ? ` · Open till ${hub.openUntil}` : ""}
                    </div>
                    <div
                      style={{
                        height: 4,
                        maxWidth: 220,
                        borderRadius: 999,
                        background: "#f2f4f7",
                        marginTop: 8,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: isBlanket ? "var(--brand-orange)" : "var(--brand-green)",
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onQuickClaim(b)}
                  disabled={b.qtyAvailable <= 0 || isClaiming || !selectedShelterId}
                  className="btn-claim"
                >
                  {isClaiming ? "..." : b.qtyAvailable > 0 ? "CLAIM" : "CLAIMED"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
