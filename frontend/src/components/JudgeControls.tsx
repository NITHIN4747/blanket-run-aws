"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Bundle, Shelter } from "@/lib/types";

interface JudgeControlsProps {
  bundles: Bundle[];
  shelters: Shelter[];
  onRefresh: () => void;
}

interface RaceResult {
  volunteerId: string;
  status: number;
  body: Record<string, unknown>;
}

export function JudgeControls({ bundles, shelters, onRefresh }: JudgeControlsProps) {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [surgeMsg, setSurgeMsg] = useState<string>("");

  const targetBundle = bundles.find((b) => b.qtyAvailable > 0) || bundles[0];
  const targetShelter = shelters[0];

  async function fireSimultaneousClaims() {
    if (!targetBundle || !targetShelter) return;
    setRunning(true);
    setResults([]);
    const tokenBase = `${Date.now()}`;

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
      { volunteerId: "vol-1", status: r1.status, body: r1.data as Record<string, unknown> },
      { volunteerId: "vol-2", status: r2.status, body: r2.data as Record<string, unknown> },
    ]);
    setRunning(false);
    onRefresh();
  }

  async function triggerColdWaveSurge() {
    if (!targetShelter) return;
    const res = await api.updateShelterUrgency(targetShelter.shelterId, "SURGE", 20);
    setSurgeMsg(`HTTP ${res.status} on ${targetShelter.name}`);
    onRefresh();
  }

  return (
    <section className="glass-panel gs-reveal" style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>3. Judge Demo Controls</h2>
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
            Split-Pane 2-Volunteer Race Condition Simulator + 1-Click Cold-Wave Surge
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={fireSimultaneousClaims} disabled={running || !targetBundle} className="btn-glass btn-primary">
            {running ? "Firing..." : "Fire Simultaneous Claims"}
          </button>
          <button onClick={triggerColdWaveSurge} disabled={!targetShelter} className="btn-glass btn-surge">
            Trigger Cold-Wave Surge
          </button>
        </div>
      </div>

      {surgeMsg && (
        <p className="tabular" style={{ fontSize: 12, color: "#fda4af", margin: "0 0 12px" }}>
          Surge response: {surgeMsg}
        </p>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {["vol-1", "vol-2"].map((vol) => {
          const r = results.find((x) => x.volunteerId === vol);
          const isOk = r?.status === 200;
          const isConflict = r?.status === 409;
          return (
            <div
              key={vol}
              style={{
                padding: 14,
                borderRadius: 10,
                background: "rgba(255, 255, 255, 0.03)",
                border: isOk
                  ? "1px solid rgba(16, 185, 129, 0.5)"
                  : isConflict
                  ? "1px solid rgba(244, 63, 94, 0.5)"
                  : "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 13 }}>{vol}</strong>
                {r && (
                  <span className="tabular" style={{ fontSize: 12, color: isOk ? "#6ee7b7" : "#fda4af" }}>
                    HTTP {r.status}
                  </span>
                )}
              </div>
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
