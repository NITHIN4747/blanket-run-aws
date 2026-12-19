"use client";

import type { Bundle, Shelter } from "@/lib/types";

interface HeroOverviewProps {
  bundles: Bundle[];
  shelters: Shelter[];
  onOpenIntake: () => void;
}

export function HeroOverview({ bundles, shelters, onOpenIntake }: HeroOverviewProps) {
  const availableUnits = bundles.reduce((sum, b) => sum + b.qtyAvailable, 0);
  const totalNeed = shelters.reduce((sum, s) => sum + s.neededQty, 0);
  const surgeCount = shelters.filter((s) => s.urgency === "SURGE").length;

  return (
    <section
      className="gs-reveal"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
        alignItems: "center",
        gap: 32,
        padding: "28px 8px 16px",
      }}
    >
      <div>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 12px",
            borderRadius: 999,
            background: "#ffffff",
            border: "1px solid var(--border-default)",
            fontSize: 12,
            color: "var(--text-secondary)",
            marginBottom: 18,
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: 999, background: "#059669" }} />
          Live on AWS · us-east-1 · Zero-Login Dispatch
        </div>

        <h2
          style={{
            margin: 0,
            fontSize: "clamp(32px, 4.2vw, 46px)",
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: "-0.04em",
            color: "#111827",
          }}
        >
          Atomic winter relief, zero double-claims<span style={{ color: "#ea580c" }}>.</span>
        </h2>

        <p
          style={{
            margin: "16px 0 24px",
            fontSize: 15,
            lineHeight: 1.55,
            color: "var(--text-secondary)",
            maxWidth: 460,
          }}
        >
          Turn donated blankets and jackets into verified shelter deliveries—backed by Cedar
          policies, DynamoDB atomic locks, and mid-route surge rerouting.
        </p>

        <div style={{ display: "flex", alignItems: "center", gap: 28, flexWrap: "wrap" }}>
          <button onClick={onOpenIntake} className="btn-glass btn-primary" style={{ padding: "10px 18px" }}>
            Paste WhatsApp Update
          </button>

          <div style={{ display: "flex", gap: 24 }}>
            <div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 700, color: "#111827" }}>
                {availableUnits}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Units available</div>
            </div>
            <div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 700, color: "#111827" }}>
                {totalNeed}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Shelter demand</div>
            </div>
            <div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 700, color: surgeCount > 0 ? "#c2410c" : "#111827" }}>
                {surgeCount}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Active surges</div>
            </div>
          </div>
        </div>
      </div>

      {/* Layered 3-tier isometric architecture stack inspired by papaya.fyi */}
      <div style={{ display: "flex", justifyContent: "center" }}>
        <svg viewBox="0 0 380 280" width="100%" style={{ maxWidth: 370, height: "auto" }} aria-label="3-layer AWS dispatch stack">
          {/* Bottom Layer — Sky Blue (Cedar AuthZ) */}
          <g transform="translate(40, 165)">
            <polygon points="150,0 290,45 150,90 10,45" fill="#93c5fd" stroke="#60a5fa" strokeWidth="1.5" />
            <polygon points="10,45 150,90 150,110 10,65" fill="#60a5fa" />
            <polygon points="150,90 290,45 290,65 150,110" fill="#3b82f6" />
            <rect x="172" y="64" width="104" height="20" rx="10" transform="skewY(-17)" fill="#ffffff" />
            <text x="192" y="78" fontSize="10" fontWeight="600" fill="#1e3a8a" transform="skewY(-17)">
              Cedar AuthZ
            </text>
          </g>

          {/* Middle Layer — Warm Amber (DynamoDB Atomic Lock) */}
          <g transform="translate(40, 95)">
            <polygon points="150,0 290,45 150,90 10,45" fill="#fde68a" stroke="#f59e0b" strokeWidth="1.5" />
            <polygon points="10,45 150,90 150,110 10,65" fill="#fbbf24" />
            <polygon points="150,90 290,45 290,65 150,110" fill="#f59e0b" />
            <rect x="166" y="64" width="114" height="20" rx="10" transform="skewY(-17)" fill="#ffffff" />
            <text x="180" y="78" fontSize="10" fontWeight="600" fill="#92400e" transform="skewY(-17)">
              Atomic Lock
            </text>
          </g>

          {/* Top Layer — Coral (EventBridge + SNS Reroute) */}
          <g transform="translate(40, 25)">
            <polygon points="150,0 290,45 150,90 10,45" fill="#fdba74" stroke="#f97316" strokeWidth="1.5" />
            <polygon points="10,45 150,90 150,110 10,65" fill="#fb923c" />
            <polygon points="150,90 290,45 290,65 150,110" fill="#ea580c" />
            <rect x="162" y="64" width="120" height="20" rx="10" transform="skewY(-17)" fill="#ffffff" />
            <text x="174" y="78" fontSize="10" fontWeight="600" fill="#9a3412" transform="skewY(-17)">
              Surge Reroute
            </text>
          </g>
        </svg>
      </div>
    </section>
  );
}
