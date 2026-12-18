"use client";

import { useState } from "react";
import { useRole } from "@/context/RoleContext";
import { api } from "@/lib/api";
import type { Hub, IntakeParseResponse, ParsedIntakeItem } from "@/lib/types";

interface IntakeModalProps {
  open: boolean;
  city: string;
  hubs: Hub[];
  onClose: () => void;
  onBundleCreated: () => void;
}

const SAMPLE_WHATSAPP_UPDATE =
  "Anna Nagar hub has 14 wool blankets & 5 kids jackets ready before 9pm, urgent need near Koyambedu night shelter";

export function IntakeModal({ open, city, hubs, onClose, onBundleCreated }: IntakeModalProps) {
  const { role } = useRole();
  const [text, setText] = useState(SAMPLE_WHATSAPP_UPDATE);
  const [selectedHubId, setSelectedHubId] = useState<string>("");
  const [parsed, setParsed] = useState<IntakeParseResponse | null>(null);
  const [editableItems, setEditableItems] = useState<ParsedIntakeItem[]>([]);
  const [parsing, setParsing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: "info" | "error" | "success"; text: string } | null>(null);

  if (!open) return null;

  const activeHubId = selectedHubId || hubs[0]?.hubId || "hub-anna-nagar";

  async function handleParse() {
    if (!text.trim()) {
      setStatusMsg({ kind: "error", text: "Paste a WhatsApp or field update before parsing." });
      return;
    }
    setParsing(true);
    setStatusMsg(null);
    try {
      const res = await api.parseIntake(text, role === "ShelterCoordinator" ? "ShelterCoordinator" : "CollectionHub");
      if (res.status === 200 && "items" in res.data) {
        setParsed(res.data);
        setEditableItems(res.data.items.length > 0 ? res.data.items : [{ itemType: "blanket", qty: 1 }]);
        setStatusMsg({
          kind: "info",
          text: `Parsed via ${res.data.engine} (${res.data.urgency})`,
        });
      } else {
        const err = "message" in res.data ? res.data.message : "error" in res.data ? res.data.error : "Parse failed";
        setStatusMsg({ kind: "error", text: `HTTP ${res.status}: ${err}` });
      }
    } catch (err) {
      setStatusMsg({ kind: "error", text: err instanceof Error ? err.message : "Network error while parsing." });
    } finally {
      setParsing(false);
    }
  }

  function updateItemQty(index: number, qty: number) {
    setEditableItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, qty: Math.max(1, qty || 1) } : item))
    );
  }

  function updateItemType(index: number, itemType: "blanket" | "jacket") {
    setEditableItems((prev) => prev.map((item, i) => (i === index ? { ...item, itemType } : item)));
  }

  function addManualItem() {
    setEditableItems((prev) => [...prev, { itemType: "blanket", qty: 10 }]);
  }

  function removeItem(index: number) {
    setEditableItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handlePublishBundles() {
    if (editableItems.length === 0) {
      setStatusMsg({ kind: "error", text: "Add at least one item to publish." });
      return;
    }
    setPublishing(true);
    setStatusMsg(null);
    try {
      const results = await Promise.all(
        editableItems.map((item) =>
          api.createBundle(
            {
              hubId: activeHubId,
              city,
              itemType: item.itemType,
              qtyTotal: item.qty,
            },
            "CollectionHub"
          )
        )
      );

      const failed = results.find((r) => r.status !== 201 && r.status !== 200);
      if (failed) {
        const errMsg =
          "message" in failed.data
            ? failed.data.message
            : "error" in failed.data
            ? failed.data.error
            : `HTTP ${failed.status}`;
        setStatusMsg({ kind: "error", text: `Bundle creation failed: ${errMsg}` });
      } else {
        setStatusMsg({
          kind: "success",
          text: `Published ${results.length} bundle(s) to ${activeHubId} (${city}).`,
        });
        onBundleCreated();
      }
    } catch (err) {
      setStatusMsg({ kind: "error", text: err instanceof Error ? err.message : "Failed to create bundle." });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Paste WhatsApp Update"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        background: "rgba(2, 6, 23, 0.72)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div className="glass-panel" style={{ width: "100%", maxWidth: 600, padding: 22, background: "rgba(15, 23, 42, 0.94)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Paste WhatsApp Update</h2>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>
              Parse unstructured field messages via Bedrock / deterministic regex and publish hub stock.
            </p>
          </div>
          <button onClick={onClose} className="btn-glass" style={{ padding: "6px 10px", fontSize: 12 }}>
            Close
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label htmlFor="intake-hub" style={{ display: "block", fontSize: 12, color: "var(--text-secondary)", marginBottom: 6 }}>
              Target Collection Hub ({city})
            </label>
            <select
              id="intake-hub"
              value={activeHubId}
              onChange={(e) => setSelectedHubId(e.target.value)}
              className="btn-glass"
              style={{ width: "100%", background: "rgba(15, 23, 42, 0.95)" }}
            >
              {hubs.length === 0 ? (
                <option value="hub-anna-nagar">hub-anna-nagar (default)</option>
              ) : (
                hubs.map((h) => (
                  <option key={h.hubId} value={h.hubId}>
                    {h.name} ({h.hubId})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="intake-text" style={{ display: "block", fontSize: 12, color: "var(--text-secondary)", marginBottom: 6 }}>
              Raw WhatsApp Message
            </label>
            <textarea
              id="intake-text"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste collection hub or shelter update..."
              style={{
                width: "100%",
                padding: 10,
                borderRadius: 8,
                border: "1px solid var(--glass-border)",
                background: "rgba(255, 255, 255, 0.04)",
                color: "var(--text-primary)",
                fontSize: 13,
                fontFamily: "inherit",
                resize: "vertical",
              }}
            />
          </div>

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button onClick={handleParse} disabled={parsing} className="btn-glass btn-primary">
              {parsing ? "Parsing..." : "Parse Message"}
            </button>
          </div>

          {parsed && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: "rgba(255, 255, 255, 0.03)",
                border: "1px solid var(--glass-border)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="tabular" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  Engine: <strong style={{ color: "var(--text-primary)" }}>{parsed.engine}</strong> · Urgency:{" "}
                  <strong style={{ color: parsed.urgency === "SURGE" ? "#fda4af" : "#93c5fd" }}>
                    {parsed.urgency}
                  </strong>
                </span>
                <button onClick={addManualItem} className="btn-glass" style={{ padding: "4px 8px", fontSize: 11 }}>
                  + Add Row
                </button>
              </div>

              {editableItems.map((item, idx) => (
                <div key={idx} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <select
                    aria-label={`Item type ${idx + 1}`}
                    value={item.itemType}
                    onChange={(e) => updateItemType(idx, e.target.value as "blanket" | "jacket")}
                    className="btn-glass"
                    style={{ background: "rgba(15, 23, 42, 0.95)", flex: 1 }}
                  >
                    <option value="blanket">blanket</option>
                    <option value="jacket">jacket</option>
                  </select>
                  <input
                    aria-label={`Item quantity ${idx + 1}`}
                    type="number"
                    min={1}
                    value={item.qty}
                    onChange={(e) => updateItemQty(idx, Number(e.target.value))}
                    className="btn-glass tabular"
                    style={{ width: 90, background: "rgba(255, 255, 255, 0.04)" }}
                  />
                  <button
                    onClick={() => removeItem(idx)}
                    disabled={editableItems.length <= 1}
                    className="btn-glass"
                    style={{ padding: "6px 10px", fontSize: 12 }}
                  >
                    Remove
                  </button>
                </div>
              ))}

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
                <button onClick={handlePublishBundles} disabled={publishing} className="btn-glass btn-primary">
                  {publishing ? "Publishing..." : `Publish ${editableItems.length} Bundle(s) as CollectionHub`}
                </button>
              </div>
            </div>
          )}

          {statusMsg && (
            <div
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                fontSize: 12,
                background:
                  statusMsg.kind === "error"
                    ? "rgba(244, 63, 94, 0.16)"
                    : statusMsg.kind === "success"
                    ? "rgba(16, 185, 129, 0.16)"
                    : "rgba(59, 130, 246, 0.14)",
                border:
                  statusMsg.kind === "error"
                    ? "1px solid rgba(244, 63, 94, 0.45)"
                    : statusMsg.kind === "success"
                    ? "1px solid rgba(16, 185, 129, 0.45)"
                    : "1px solid rgba(59, 130, 246, 0.4)",
                color:
                  statusMsg.kind === "error"
                    ? "#fecdd3"
                    : statusMsg.kind === "success"
                    ? "#6ee7b7"
                    : "#93c5fd",
              }}
            >
              {statusMsg.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
