"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Bundle, ClaimConflictResponse, Shelter } from "@/lib/types";
import type { ToastMessage } from "@/components/Toast";

interface JudgeControlsProps {
  bundles: Bundle[];
  shelters: Shelter[];
  onRefresh: () => void;
  onNotify?: (msg: Omit<ToastMessage, "id">) => void;
  onNavigate?: (step: 1 | 2 | 3) => void;
}

interface RaceResult {
  volunteerId: string;
  status: number;
  body: Record<string, unknown>;
}

export function JudgeControls({ bundles, shelters, onRefresh, onNotify, onNavigate }: JudgeControlsProps) {
  const [running, setRunning] = useState(false);
  const [surging, setSurging] = useState(false);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [surgeMsg, setSurgeMsg] = useState<string>("");
  const [selectedBundleId, setSelectedBundleId] = useState<string>("");
  const [selectedShelterId, setSelectedShelterId] = useState<string>("");

  const targetBundle =
    bundles.find((b) => b.bundleId === selectedBundleId) ||
    bundles.find((b) => b.qtyAvailable > 0) ||
    bundles[0];
  const targetShelter = shelters.find((s) => s.shelterId === selectedShelterId) || shelters[0];

  async function fireSimultaneousClaims() {
    if (!targetBundle || !targetShelter) return;
    setRunning(true);
    setResults([]);
    const tokenBase = `${Date.now()}`;

    try {
      const [r1, r2] = await Promise.all([
        api.createClaim({
          volunteerId: "vol-1",
          hubId: targetBundle.hubId,
          bundleId: targetBundle.bundleId,
          shelterId: targetShelter.shelterId,
          qty: 1,
          expectedVersion: targetBundle.version,
          clientRequestToken: `race-1-${tokenBase}`,
        }),
        api.createClaim({
          volunteerId: "vol-2",
          hubId: targetBundle.hubId,
          bundleId: targetBundle.bundleId,
          shelterId: targetShelter.shelterId,
          qty: 1,
          expectedVersion: targetBundle.version,
          clientRequestToken: `race-2-${tokenBase}`,
        }),
      ]);

      setResults([
        { volunteerId: "vol-1", status: r1.status, body: r1.data as unknown as Record<string, unknown> },
        { volunteerId: "vol-2", status: r2.status, body: r2.data as unknown as Record<string, unknown> },
      ]);
      const okCount = [r1.status, r2.status].filter((s) => s === 200).length;
      const conflictCount = [r1.status, r2.status].filter((s) => s === 409).length;
      onNotify?.({
        tone: okCount === 1 && conflictCount === 1 ? "success" : "info",
        text: `Race complete: ${okCount} × 200 OK, ${conflictCount} × 409 Conflict.`,
        actionLabel: onNavigate ? "View Board →" : undefined,
        onAction: onNavigate ? () => onNavigate(1) : undefined,
      });
      onRefresh();
    } finally {
      setRunning(false);
    }
  }

  async function triggerColdWaveSurge() {
    if (!targetShelter) return;
    setSurging(true);
    try {
      const res = await api.updateShelterUrgency(targetShelter.shelterId, "SURGE", 20);
      if (res.status === 200 && "urgency" in res.data) {
        setSurgeMsg(
          `HTTP 200 on ${targetShelter.name} -> urgency=${res.data.urgency}, neededQty=${res.data.neededQty}, rerouteTriggered=${String(res.data.rerouteTriggered)}`
        );
        onNotify?.({
          tone: "error",
          text: `SURGE triggered on ${targetShelter.name} (+20 needed).`,
          actionLabel: onNavigate ? "View Shelters →" : undefined,
          onAction: onNavigate ? () => onNavigate(1) : undefined,
        });
      } else {
        const msg = "message" in res.data ? res.data.message : "error" in res.data ? res.data.error : "";
        setSurgeMsg(`HTTP ${res.status} on ${targetShelter.name}${msg ? ` (${msg})` : ""}`);
        onNotify?.({
          tone: "warn",
          text: `Surge returned HTTP ${res.status} for ${targetShelter.name}.`,
        });
      }
      onRefresh();
    } finally {
      setSurging(false);
    }
  }

  return (
    <section className="glass-panel gs-reveal" style={{ padding: 20 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
            Atomic Dispatch &amp; Surge Simulator
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--text-muted)" }}>
            Split-Pane 2-Volunteer Race Condition Simulator + 1-Click Cold-Wave Surge
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button onClick={fireSimultaneousClaims} disabled={running || !targetBundle || !targetShelter} className="btn-glass btn-primary">
            {running ? "Firing..." : "Fire Simultaneous Claims"}
          </button>
          <button onClick={triggerColdWaveSurge} disabled={surging || !targetShelter} className="btn-glass btn-surge">
            {surging ? "Triggering..." : "Trigger Cold-Wave Surge"}
          </button>
          {(results.length > 0 || surgeMsg) && (
            <button
              type="button"
              onClick={() => {
                setResults([]);
                setSurgeMsg("");
              }}
              className="btn-glass"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {(bundles.length > 0 || shelters.length > 0) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
          {bundles.length > 0 && (
            <select
              aria-label="Select race condition target bundle"
              value={targetBundle?.bundleId || ""}
              onChange={(e) => setSelectedBundleId(e.target.value)}
              className="btn-glass tabular"
              style={{ background: "#ffffff", color: "#0f172a", fontSize: 12, padding: "6px 10px" }}
            >
              {bundles.map((b) => (
                <option key={b.bundleId} value={b.bundleId}>
                  Target Bundle: {b.bundleId} ({b.itemType}, {b.qtyAvailable}/{b.qtyTotal}, v{b.version})
                </option>
              ))}
            </select>
          )}
          {shelters.length > 0 && (
            <select
              aria-label="Select target shelter"
              value={targetShelter?.shelterId || ""}
              onChange={(e) => setSelectedShelterId(e.target.value)}
              className="btn-glass"
              style={{ background: "#ffffff", color: "#0f172a", fontSize: 12, padding: "6px 10px" }}
            >
              {shelters.map((s) => (
                <option key={s.shelterId} value={s.shelterId}>
                  Target Shelter: {s.name} ({s.urgency})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {surgeMsg && (
        <p className="tabular" style={{ fontSize: 12, color: "#b91c1c", margin: "0 0 12px" }}>
          Surge response: {surgeMsg}
        </p>
      )}

      <div className="grid-2col">
        {["vol-1", "vol-2"].map((vol) => {
          const r = results.find((x) => x.volunteerId === vol);
          const isOk = r?.status === 200;
          const isConflict = r?.status === 409;
          const conflictBody = isConflict ? (r?.body as unknown as ClaimConflictResponse) : null;
          return (
            <div
              key={vol}
              style={{
                padding: 14,
                borderRadius: 10,
                background: "#f8fafc",
                border: isOk
                  ? "1px solid #6ee7b7"
                  : isConflict
                  ? "1px solid #fca5a5"
                  : "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 13 }}>{vol}</strong>
                {r && (
                  <span
                    className="tabular"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: isOk ? "#ecfdf5" : "#fef2f2",
                      color: isOk ? "#047857" : "#b91c1c",
                    }}
                  >
                    {isOk ? "200 OK · TransactWriteItems Succeeded" : isConflict ? "409 Conflict · Race Blocked" : `HTTP ${r.status}`}
                  </span>
                )}
              </div>
              {conflictBody?.alternateBundle && (
                <div
                  className="tabular"
                  style={{
                    marginTop: 8,
                    padding: "6px 8px",
                    borderRadius: 6,
                    background: "rgba(245, 158, 11, 0.14)",
                    border: "1px solid rgba(245, 158, 11, 0.4)",
                    color: "#b45309",
                    fontSize: 11,
                  }}
                >
                  Auto-Reroute: {conflictBody.alternateBundle.bundleId} at {conflictBody.alternateBundle.hubId} (
                  {conflictBody.alternateBundle.qtyAvailable} avail)
                </div>
              )}
              <pre
                style={{
                  margin: "8px 0 0",
                  fontSize: 11,
                  color: "var(--text-secondary)",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {r ? JSON.stringify(r.body, null, 2) : "Ready — click Fire Simultaneous Claims"}
              </pre>
            </div>
          );
        })}
      </div>
    </section>
  );
}
