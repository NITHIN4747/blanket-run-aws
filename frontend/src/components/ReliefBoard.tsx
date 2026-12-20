"use client";

import { useMemo, useState } from "react";
import { formatTime12hIST } from "@/lib/time";
import type { AlternateBundle, Bundle, Hub, Shelter } from "@/lib/types";

interface ReliefBoardProps {
  hubs: Hub[];
  bundles: Bundle[];
  shelters: Shelter[];
  selectedShelterId: string;
  onSelectShelter: (shelterId: string) => void;
  onQuickClaim: (bundle: Bundle, qty: number) => void;
  claimingBundleId: string | null;
  claimFeedback?: {
    kind: "success" | "conflict" | "error";
    message: string;
    alternateBundle?: AlternateBundle;
  } | null;
  onClearFeedback: () => void;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
  const hubMap = useMemo(() => new Map(hubs.map((h) => [h.hubId, h])), [hubs]);
  const selectedShelter = useMemo(
    () => shelters.find((s) => s.shelterId === selectedShelterId) || shelters[0],
    [shelters, selectedShelterId]
  );

  const [query, setQuery] = useState("");
  const [itemFilter, setItemFilter] = useState<"all" | "blanket" | "jacket">("all");
  const [hideEmpty, setHideEmpty] = useState(true);
  const [sortBy, setSortBy] = useState<"nearest" | "stock">("nearest");
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});

  const availableUnits = bundles.reduce((s, b) => s + b.qtyAvailable, 0);
  const totalNeed = shelters.reduce((s, x) => s + x.neededQty, 0);
  const totalInTransit = shelters.reduce((s, x) => s + x.inTransitQty, 0);
  const urgentCount = shelters.filter((s) => s.urgency === "SURGE").length;

  const sortedShelters = useMemo(
    () =>
      [...shelters].sort((a, b) =>
        a.urgency === "SURGE" && b.urgency !== "SURGE"
          ? -1
          : b.urgency === "SURGE" && a.urgency !== "SURGE"
          ? 1
          : 0
      ),
    [shelters]
  );

  const distanceMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!selectedShelter) return map;
    const sLat = Number(selectedShelter.lat);
    const sLng = Number(selectedShelter.lng);
    if (Number.isNaN(sLat) || Number.isNaN(sLng)) return map;
    for (const h of hubs) {
      const hLat = Number(h.lat);
      const hLng = Number(h.lng);
      if (!Number.isNaN(hLat) && !Number.isNaN(hLng)) {
        map.set(h.hubId, haversineKm(hLat, hLng, sLat, sLng));
      }
    }
    return map;
  }, [hubs, selectedShelter]);

  const filteredBundles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bundles
      .filter((b) => {
        if (hideEmpty && b.qtyAvailable <= 0) return false;
        if (itemFilter !== "all" && b.itemType !== itemFilter) return false;
        if (q) {
          const hubName = (hubMap.get(b.hubId)?.name || b.hubId).toLowerCase();
          if (!hubName.includes(q) && !b.itemType.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "stock") return b.qtyAvailable - a.qtyAvailable;
        const da = distanceMap.get(a.hubId) ?? 999;
        const db = distanceMap.get(b.hubId) ?? 999;
        return da - db;
      });
  }, [bundles, hideEmpty, itemFilter, query, hubMap, sortBy, distanceMap]);

  const nearestDist = useMemo(() => {
    let best = Infinity;
    for (const b of filteredBundles) {
      if (b.qtyAvailable <= 0) continue;
      const d = distanceMap.get(b.hubId);
      if (d !== undefined && d < best) best = d;
    }
    return best;
  }, [filteredBundles, distanceMap]);

  const emptyCount = bundles.filter((b) => b.qtyAvailable <= 0).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      {/* Live Quick-Stats Strip */}
      <div className="stats-row">
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Units available</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 2 }}>{availableUnits}</div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Shelter demand</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, marginTop: 2 }}>{totalNeed}</div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>On the way</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--brand-green)", marginTop: 2 }}>
            {totalInTransit}
          </div>
        </div>
        <div className="app-card" style={{ padding: "14px 16px" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Urgent shelters</div>
          <div
            className="tabular"
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: urgentCount > 0 ? "var(--brand-red)" : "var(--text)",
              marginTop: 2,
            }}
          >
            {urgentCount}
          </div>
        </div>
      </div>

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

      {/* Shelter Destination Picker */}
      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Where are you delivering?
          </h2>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            Distances update automatically
          </span>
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
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, fontSize: 11 }}>
                  <span style={{ fontWeight: 700, color: selected ? "#c2410c" : "var(--text-muted)" }}>
                    {selected ? "Selected Destination ✓" : "Tap to select"}
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{ color: "var(--brand-blue)", textDecoration: "none", fontWeight: 600 }}
                  >
                    Maps ↗
                  </a>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Discovery Bar: Search + Filter Chips + Sort */}
      <section>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Available stock nearby ({filteredBundles.length})
          </h2>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <input
              type="search"
              placeholder="Search hubs or items..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ padding: "7px 12px", fontSize: 13, width: 190 }}
            />
            <select
              aria-label="Sort bundles"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "nearest" | "stock")}
              style={{ padding: "7px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
            >
              <option value="nearest">Sort: Nearest</option>
              <option value="stock">Sort: Most Stock</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 14 }}>
          {(["all", "blanket", "jacket"] as const).map((key) => (
            <button
              key={key}
              onClick={() => setItemFilter(key)}
              className={`chip ${itemFilter === key ? "chip-active" : ""}`}
            >
              {key === "all" ? "All Items" : key === "blanket" ? "Blankets" : "Winter Jackets"}
            </button>
          ))}
          {emptyCount > 0 && (
            <button
              onClick={() => setHideEmpty((v) => !v)}
              className={`chip ${!hideEmpty ? "chip-active" : ""}`}
            >
              {hideEmpty ? `Show ${emptyCount} claimed` : `Hide ${emptyCount} claimed`}
            </button>
          )}
        </div>

        {/* 2-Column Swiggy/Zomato Hub Grid */}
        <div className="hub-list">
          {filteredBundles.length === 0 && (
            <div
              className="app-card"
              style={{ gridColumn: "1 / -1", textAlign: "center", color: "var(--text-muted)", fontSize: 14, padding: 28 }}
            >
              No matching stock found. Clear filters or tap <strong>+ Report Stock</strong> to add a new bundle.
            </div>
          )}

          {filteredBundles.map((b) => {
            const hub = hubMap.get(b.hubId);
            const isClaiming = claimingBundleId === b.bundleId;
            const isBlanket = b.itemType === "blanket";
            const pct = b.qtyTotal > 0 ? Math.min(100, Math.round((b.qtyAvailable / b.qtyTotal) * 100)) : 0;
            const dist = distanceMap.get(b.hubId);
            const isNearest = b.qtyAvailable > 0 && dist !== undefined && dist === nearestDist;

            return (
              <div
                key={b.bundleId}
                className="app-card"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  opacity: b.qtyAvailable <= 0 ? 0.55 : 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flex: 1 }}>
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
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: "var(--text)" }}>
                        {hub?.name || b.hubId}
                      </span>
                      {isNearest && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: 6,
                            background: "var(--brand-green-soft)",
                            color: "#047857",
                          }}
                        >
                          Nearest
                        </span>
                      )}
                    </div>
                    <div className="tabular" style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                      {isBlanket ? "Blankets" : "Winter Jackets"} · {b.qtyAvailable}/{b.qtyTotal} units
                      {dist !== undefined ? ` · ${dist.toFixed(1)} km` : ""}
                      {hub ? ` · till ${formatTime12hIST(hub.openUntil)}` : ""}
                    </div>
                    <div
                      style={{
                        height: 4,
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

                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {b.qtyAvailable > 1 && (
                      <input
                        type="number"
                        aria-label={`Quantity to claim from ${b.bundleId}`}
                        min={1}
                        max={b.qtyAvailable}
                        value={Math.min(qtyMap[b.bundleId] || 1, b.qtyAvailable)}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(b.qtyAvailable, Number(e.target.value) || 1));
                          setQtyMap((prev) => ({ ...prev, [b.bundleId]: val }));
                        }}
                        className="tabular"
                        style={{ width: 52, padding: "7px 6px", fontSize: 12, textAlign: "center", fontWeight: 700 }}
                      />
                    )}
                    <button
                      onClick={() => onQuickClaim(b, Math.min(qtyMap[b.bundleId] || 1, b.qtyAvailable))}
                      disabled={b.qtyAvailable <= 0 || isClaiming || !selectedShelterId}
                      className="btn-claim"
                    >
                      {isClaiming ? "..." : b.qtyAvailable > 0 ? "CLAIM" : "CLAIMED"}
                    </button>
                  </div>
                  {b.qtyAvailable > 0 && selectedShelter && (
                    <span style={{ fontSize: 10, color: "var(--text-muted)" }}>
                      → {selectedShelter.name.split(" ").slice(0, 2).join(" ")}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
