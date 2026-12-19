"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { DispatchView, type ActiveClaim } from "@/components/DispatchView";
import { HeroOverview } from "@/components/HeroOverview";
import { IntakeModal } from "@/components/IntakeModal";
import { JudgeControls } from "@/components/JudgeControls";
import { ReliefBoard } from "@/components/ReliefBoard";
import { TopBar } from "@/components/TopBar";
import { useRole } from "@/context/RoleContext";
import { api } from "@/lib/api";
import type { AlternateBundle, BoardResponse, Bundle } from "@/lib/types";

export default function HomePage() {
  const { volunteerId } = useRole();
  const [city, setCity] = useState("Delhi");
  const [board, setBoard] = useState<BoardResponse>({ city: "Delhi", hubs: [], bundles: [], shelters: [] });
  const [claims, setClaims] = useState<ActiveClaim[]>([]);
  const [selectedShelterId, setSelectedShelterId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [boardError, setBoardError] = useState<string>("");
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [claimingBundleId, setClaimingBundleId] = useState<string | null>(null);
  const [updatingClaimId, setUpdatingClaimId] = useState<string | null>(null);
  const [dispatchError, setDispatchError] = useState<string>("");
  const [claimFeedback, setClaimFeedback] = useState<{
    kind: "success" | "conflict" | "error";
    message: string;
    alternateBundle?: AlternateBundle;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getBoard(city);
      if (res.status === 200 && "hubs" in res.data) {
        const boardData = res.data;
        setBoard(boardData);
        setBoardError("");
        setSelectedShelterId((prev) => {
          if (prev && boardData.shelters.some((s) => s.shelterId === prev)) {
            return prev;
          }
          const surge = boardData.shelters.find((s) => s.urgency === "SURGE");
          return surge?.shelterId || boardData.shelters[0]?.shelterId || "";
        });
      } else {
        const msg = "message" in res.data ? res.data.message : "error" in res.data ? res.data.error : `HTTP ${res.status}`;
        setBoardError(msg || `HTTP ${res.status}`);
      }
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : "Network error");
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
      gsap.fromTo(
        ".gs-reveal",
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: "power3.out", clearProps: "all" }
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  async function handleQuickClaim(bundle: Bundle) {
    const shelter =
      board.shelters.find((s) => s.shelterId === selectedShelterId) ||
      board.shelters.find((s) => s.urgency !== "FULFILLED") ||
      board.shelters[0];
    if (!shelter) return;

    setClaimingBundleId(bundle.bundleId);
    setClaimFeedback(null);
    try {
      const res = await api.createClaim({
        volunteerId,
        hubId: bundle.hubId,
        bundleId: bundle.bundleId,
        shelterId: shelter.shelterId,
        qty: 1,
        expectedVersion: bundle.version,
        clientRequestToken: `claim-${Date.now()}`,
      });
      if (res.status === 200 && "claimId" in res.data) {
        const claimData = res.data;
        setClaims((prev) => [
          {
            claimId: claimData.claimId,
            bundleId: bundle.bundleId,
            shelterId: shelter.shelterId,
            qty: 1,
            status: "CLAIMED",
            leaseExpiresAt: claimData.leaseExpiresAt,
          },
          ...prev,
        ]);
        setClaimFeedback({
          kind: "success",
          message: `Claim ${claimData.claimId} created for ${shelter.name} (${claimData.remainingAvailable} remaining).`,
        });
      } else if (res.status === 409 && "error" in res.data) {
        const conflict = res.data as { message?: string; alternateBundle?: AlternateBundle };
        setClaimFeedback({
          kind: "conflict",
          message: conflict.message || "Bundle was claimed concurrently.",
          alternateBundle: conflict.alternateBundle,
        });
      } else {
        const errMsg =
          "message" in res.data ? res.data.message : "error" in res.data ? res.data.error : `HTTP ${res.status}`;
        setClaimFeedback({
          kind: "error",
          message: `HTTP ${res.status}: ${errMsg || "Unable to create claim."}`,
        });
      }
      fetchBoard();
    } catch (err) {
      setClaimFeedback({
        kind: "error",
        message: err instanceof Error ? err.message : "Network error while claiming bundle.",
      });
    } finally {
      setClaimingBundleId(null);
    }
  }

  async function handleUpdateClaimStatus(claimId: string, status: "PICKED_UP" | "DELIVERED") {
    setUpdatingClaimId(claimId);
    setDispatchError("");
    try {
      const res = await api.updateClaimStatus(claimId, status, volunteerId);
      if (res.status === 200) {
        setClaims((prev) => prev.map((c) => (c.claimId === claimId ? { ...c, status } : c)));
      } else {
        const errMsg =
          "message" in res.data ? res.data.message : "error" in res.data ? res.data.error : `HTTP ${res.status}`;
        setDispatchError(`Failed to update ${claimId}: HTTP ${res.status} (${errMsg})`);
      }
      fetchBoard();
    } catch (err) {
      setDispatchError(err instanceof Error ? err.message : "Network error updating claim.");
    } finally {
      setUpdatingClaimId(null);
    }
  }

  return (
    <div
      ref={rootRef}
      style={{ maxWidth: 1140, margin: "0 auto", padding: "24px 16px", display: "flex", flexDirection: "column", gap: 16 }}
    >
      <TopBar
        city={city}
        onCityChange={setCity}
        updatedAt={board.updatedAt}
        onRefresh={fetchBoard}
        onOpenIntake={() => setIntakeOpen(true)}
        loading={loading}
        boardError={boardError}
      />
      <HeroOverview
        bundles={board.bundles}
        shelters={board.shelters}
        onOpenIntake={() => setIntakeOpen(true)}
      />
      <ReliefBoard
        hubs={board.hubs}
        bundles={board.bundles}
        shelters={board.shelters}
        selectedShelterId={selectedShelterId}
        onSelectShelter={setSelectedShelterId}
        onQuickClaim={handleQuickClaim}
        claimingBundleId={claimingBundleId}
        claimFeedback={claimFeedback}
        onClearFeedback={() => setClaimFeedback(null)}
      />
      <DispatchView
        claims={claims}
        shelters={board.shelters}
        onUpdateStatus={handleUpdateClaimStatus}
        updatingClaimId={updatingClaimId}
        dispatchError={dispatchError}
      />
      <JudgeControls bundles={board.bundles} shelters={board.shelters} onRefresh={fetchBoard} />
      <IntakeModal
        open={intakeOpen}
        city={city}
        hubs={board.hubs}
        onClose={() => setIntakeOpen(false)}
        onBundleCreated={fetchBoard}
      />
    </div>
  );
}
