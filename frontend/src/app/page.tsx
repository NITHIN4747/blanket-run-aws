"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { DispatchView, type ActiveClaim } from "@/components/DispatchView";
import { JudgeControls } from "@/components/JudgeControls";
import { ReliefBoard } from "@/components/ReliefBoard";
import { TopBar } from "@/components/TopBar";
import { useRole } from "@/context/RoleContext";
import { api } from "@/lib/api";
import type { BoardResponse, Bundle } from "@/lib/types";

export default function HomePage() {
  const { volunteerId } = useRole();
  const [city, setCity] = useState("Delhi");
  const [board, setBoard] = useState<BoardResponse>({ city: "Delhi", hubs: [], bundles: [], shelters: [] });
  const [claims, setClaims] = useState<ActiveClaim[]>([]);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getBoard(city);
      if (res.status === 200) {
        setBoard(res.data);
      }
    } finally {
      setLoading(false);
    }
  }, [city]);

  useEffect(() => {
    fetchBoard();
    const interval = setInterval(fetchBoard, 5000);
    return () => clearInterval(interval);
  }, [fetchBoard]);

  useEffect(() => {
    if (!rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".gs-reveal", {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power3.out",
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  async function handleQuickClaim(bundle: Bundle) {
    const shelter = board.shelters[0];
    if (!shelter) return;
    const res = await api.createClaim({
      volunteerId,
      hubId: bundle.hubId,
      bundleId: bundle.bundleId,
      shelterId: shelter.shelterId,
      qty: 1,
      expectedVersion: bundle.version,
      clientRequestToken: `claim-${Date.now()}`,
    });
    if (res.status === 200) {
      const data = res.data as { claimId: string; leaseExpiresAt: number };
      setClaims((prev) => [
        {
          claimId: data.claimId,
          bundleId: bundle.bundleId,
          shelterId: shelter.shelterId,
          qty: 1,
          status: "CLAIMED",
          leaseExpiresAt: data.leaseExpiresAt,
        },
        ...prev,
      ]);
    }
    fetchBoard();
  }

  async function handleUpdateClaimStatus(claimId: string, status: "PICKED_UP" | "DELIVERED") {
    const res = await api.updateClaimStatus(claimId, status, volunteerId);
    if (res.status === 200) {
      setClaims((prev) => prev.map((c) => (c.claimId === claimId ? { ...c, status } : c)));
    }
    fetchBoard();
  }

  return (
    <div ref={rootRef} style={{ maxWidth: 1140, margin: "0 auto", padding: "24px 16px", display: "flex", flexDirection: "column", gap: 16 }}>
      <TopBar city={city} onCityChange={setCity} updatedAt={board.updatedAt} onRefresh={fetchBoard} loading={loading} />
      <ReliefBoard hubs={board.hubs} bundles={board.bundles} shelters={board.shelters} onQuickClaim={handleQuickClaim} />
      <DispatchView claims={claims} shelters={board.shelters} onUpdateStatus={handleUpdateClaimStatus} />
      <JudgeControls bundles={board.bundles} shelters={board.shelters} onRefresh={fetchBoard} />
    </div>
  );
}
