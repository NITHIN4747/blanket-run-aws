"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { DispatchView, type ActiveClaim } from "@/components/DispatchView";
import { HubInventoryView, PendingPickupsView } from "@/components/HubViews";
import { IntakeModal } from "@/components/IntakeModal";
import { JudgeControls } from "@/components/JudgeControls";
import { ReliefBoard } from "@/components/ReliefBoard";
import { IncomingRunsView, ShelterRequestsView } from "@/components/ShelterViews";
import { Toast, type ToastMessage } from "@/components/Toast";
import { TopBar, type FeedNotification } from "@/components/TopBar";
import { useRole } from "@/context/RoleContext";
import { api } from "@/lib/api";
import type { AlternateBundle, BoardResponse, Bundle, Shelter } from "@/lib/types";

export default function HomePage() {
  const { role, volunteerId } = useRole();
  const [city, setCity] = useState("Delhi");
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [board, setBoard] = useState<BoardResponse>({ city: "Delhi", hubs: [], bundles: [], shelters: [] });
  const [claims, setClaims] = useState<ActiveClaim[]>([]);
  const [selectedShelterId, setSelectedShelterId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [boardError, setBoardError] = useState<string>("");
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [claimingBundleId, setClaimingBundleId] = useState<string | null>(null);
  const [updatingClaimId, setUpdatingClaimId] = useState<string | null>(null);
  const [updatingShelterId, setUpdatingShelterId] = useState<string | null>(null);
  const [dispatchError, setDispatchError] = useState<string>("");
  const [claimFeedback, setClaimFeedback] = useState<{
    kind: "success" | "conflict" | "error";
    message: string;
    alternateBundle?: AlternateBundle;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const pushToast = useCallback((msg: Omit<ToastMessage, "id">) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { ...msg, id }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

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

  async function handleQuickClaim(bundle: Bundle, qty = 1) {
    const shelter =
      board.shelters.find((s) => s.shelterId === selectedShelterId) ||
      board.shelters.find((s) => s.urgency !== "FULFILLED") ||
      board.shelters[0];
    if (!shelter) {
      pushToast({ tone: "warn", text: "No active shelter found for dispatch." });
      return;
    }

    setClaimingBundleId(bundle.bundleId);
    setClaimFeedback(null);
    try {
      const res = await api.createClaim({
        volunteerId,
        hubId: bundle.hubId,
        bundleId: bundle.bundleId,
        shelterId: shelter.shelterId,
        qty,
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
            qty,
            status: "CLAIMED",
            leaseExpiresAt: claimData.leaseExpiresAt,
          },
          ...prev,
        ]);
        setClaimFeedback({
          kind: "success",
          message: `Claim ${claimData.claimId} (${qty} ${bundle.itemType}) created for ${shelter.name} (${claimData.remainingAvailable} remaining).`,
        });
        pushToast({
          tone: "success",
          text: `Claimed ${qty} ${bundle.itemType} for ${shelter.name}.`,
          actionLabel: "View →",
          onAction: () => setActiveStep(2),
        });
      } else if (res.status === 409 && "error" in res.data) {
        const conflict = res.data as { message?: string; alternateBundle?: AlternateBundle };
        setClaimFeedback({
          kind: "conflict",
          message: conflict.message || "Bundle was claimed concurrently.",
          alternateBundle: conflict.alternateBundle,
        });
        pushToast({
          tone: "warn",
          text: `Already claimed — ${conflict.alternateBundle ? `alternate ${conflict.alternateBundle.bundleId} available.` : conflict.message || "conflict"}`,
          actionLabel: "View →",
          onAction: () => setActiveStep(1),
        });
      } else {
        const errMsg =
          "message" in res.data ? res.data.message : "error" in res.data ? res.data.error : `HTTP ${res.status}`;
        setClaimFeedback({
          kind: "error",
          message: `HTTP ${res.status}: ${errMsg || "Unable to create claim."}`,
        });
        pushToast({
          tone: "error",
          text: `Claim failed (HTTP ${res.status}): ${errMsg || "Unable to create claim."}`,
        });
      }
      fetchBoard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error while claiming bundle.";
      setClaimFeedback({
        kind: "error",
        message: msg,
      });
      pushToast({ tone: "error", text: msg });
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
        pushToast({
          tone: "success",
          text:
            status === "PICKED_UP"
              ? `Pickup verified for ${claimId}. Status is now IN_TRANSIT.`
              : `Delivery confirmed for ${claimId}. Shelter counts updated.`,
        });
      } else {
        const errMsg =
          "message" in res.data ? res.data.message : "error" in res.data ? res.data.error : `HTTP ${res.status}`;
        setDispatchError(`Failed to update ${claimId}: HTTP ${res.status} (${errMsg})`);
        pushToast({
          tone: "error",
          text: `Failed to update ${claimId} (HTTP ${res.status}).`,
        });
      }
      fetchBoard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error updating claim.";
      setDispatchError(msg);
      pushToast({ tone: "error", text: msg });
    } finally {
      setUpdatingClaimId(null);
    }
  }

  async function handleToggleShelterUrgency(shelter: Shelter, nextUrgency: "SURGE" | "NORMAL") {
    setUpdatingShelterId(shelter.shelterId);
    try {
      const res = await api.updateShelterUrgency(
        shelter.shelterId,
        nextUrgency,
        nextUrgency === "SURGE" ? 20 : 0
      );
      if (res.status === 200) {
        pushToast({
          tone: nextUrgency === "SURGE" ? "error" : "success",
          text:
            nextUrgency === "SURGE"
              ? `SURGE: ${shelter.name} escalated (+20 needed).`
              : `${shelter.name} returned to NORMAL.`,
          actionLabel: "View →",
          onAction: () => setActiveStep(1),
        });
        fetchBoard();
      } else {
        pushToast({ tone: "warn", text: `HTTP ${res.status} updating ${shelter.name}.` });
      }
    } finally {
      setUpdatingShelterId(null);
    }
  }

  async function handleQuickSurge() {
    const target = board.shelters[0];
    if (!target) {
      pushToast({ tone: "warn", text: "No shelters available to escalate." });
      return;
    }
    await handleToggleShelterUrgency(target, "SURGE");
  }

  const notifications: FeedNotification[] = [
    ...board.shelters
      .filter((s) => s.urgency === "SURGE")
      .map((s) => ({
        id: `surge-${s.shelterId}`,
        tone: "surge" as const,
        title: `SURGE · ${s.name}`,
        detail: `${s.neededQty} needed · ${s.inTransitQty} on the way`,
      })),
    ...claims.slice(0, 3).map((c) => ({
      id: `claim-${c.claimId}`,
      tone: "ok" as const,
      title: `${c.status} · ${c.claimId}`,
      detail: `Bundle ${c.bundleId} → ${c.shelterId}`,
    })),
  ];

  const tab1Label =
    role === "CollectionHub" ? "Hub Inventory" : role === "ShelterCoordinator" ? "Shelter Requests" : "Relief Stock";
  const tab2Label =
    role === "CollectionHub" ? "Pending Pickups" : role === "ShelterCoordinator" ? "Incoming Runs" : "My Deliveries";

  return (
    <div>
      <TopBar
        city={city}
        onCityChange={(nextCity) => {
          setCity(nextCity);
          setActiveStep(1);
          pushToast({ tone: "info", text: `Switched board city to ${nextCity}.` });
        }}
        updatedAt={board.updatedAt}
        onRefresh={() => {
          fetchBoard();
          pushToast({ tone: "info", text: "Board refreshed." });
        }}
        onOpenIntake={() => setIntakeOpen(true)}
        onQuickSurge={handleQuickSurge}
        onGoHome={() => setActiveStep(1)}
        onRoleSwitched={(nextRole) => {
          setActiveStep(1);
          const label =
            nextRole === "CollectionHub"
              ? "Hub Inventory"
              : nextRole === "ShelterCoordinator"
              ? "Shelter Requests"
              : "Relief Stock";
          pushToast({ tone: "info", text: `Switched to ${label}.` });
        }}
        onNotificationSelect={(n) => {
          if (n.id.startsWith("surge-")) {
            setActiveStep(1);
          } else {
            setActiveStep(2);
          }
        }}
        loading={loading}
        boardError={boardError}
        notifications={notifications}
      />

      {/* Role-aware clean underline tabs */}
      <div style={{ background: "#ffffff", borderBottom: "1px solid var(--border)" }}>
        <div className="app-container">
          <nav className="app-tabs" style={{ borderBottom: "none" }} aria-label="App sections">
            <button
              onClick={() => setActiveStep(1)}
              className={`app-tab ${activeStep === 1 ? "app-tab-active" : ""}`}
            >
              {tab1Label}
            </button>
            <button
              onClick={() => setActiveStep(2)}
              className={`app-tab ${activeStep === 2 ? "app-tab-active" : ""}`}
            >
              {tab2Label}{claims.length > 0 ? ` (${claims.length})` : ""}
            </button>
            <button
              onClick={() => setActiveStep(3)}
              className={`app-tab ${activeStep === 3 ? "app-tab-active" : ""}`}
              style={{ marginLeft: "auto" }}
            >
              Simulator
            </button>
          </nav>
        </div>
      </div>

      <main ref={rootRef} className="app-container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        {activeStep === 1 && role === "Volunteer" && (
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
        )}

        {activeStep === 1 && role === "CollectionHub" && (
          <HubInventoryView
            hubs={board.hubs}
            bundles={board.bundles}
            claims={claims}
            onOpenIntake={() => setIntakeOpen(true)}
          />
        )}

        {activeStep === 1 && role === "ShelterCoordinator" && (
          <ShelterRequestsView
            shelters={board.shelters}
            onToggleUrgency={handleToggleShelterUrgency}
            updatingShelterId={updatingShelterId}
          />
        )}

        {activeStep === 2 && role === "Volunteer" && (
          <DispatchView
            claims={claims}
            shelters={board.shelters}
            onUpdateStatus={handleUpdateClaimStatus}
            updatingClaimId={updatingClaimId}
            dispatchError={dispatchError}
          />
        )}

        {activeStep === 2 && role === "CollectionHub" && (
          <PendingPickupsView
            claims={claims}
            onHandOver={(claimId) => handleUpdateClaimStatus(claimId, "PICKED_UP")}
            updatingClaimId={updatingClaimId}
          />
        )}

        {activeStep === 2 && role === "ShelterCoordinator" && (
          <IncomingRunsView
            claims={claims}
            shelters={board.shelters}
            onConfirmReceipt={(claimId) => handleUpdateClaimStatus(claimId, "DELIVERED")}
            updatingClaimId={updatingClaimId}
          />
        )}

        {activeStep === 3 && (
          <JudgeControls
            bundles={board.bundles}
            shelters={board.shelters}
            onRefresh={fetchBoard}
            onNotify={pushToast}
            onNavigate={setActiveStep}
          />
        )}
      </main>

      <IntakeModal
        open={intakeOpen}
        city={city}
        hubs={board.hubs}
        onClose={() => setIntakeOpen(false)}
        onBundleCreated={() => {
          setIntakeOpen(false);
          fetchBoard();
          pushToast({
            tone: "success",
            text: "Stock bundle published live to the Relief Board.",
            actionLabel: "View →",
            onAction: () => {
              setIntakeOpen(false);
              setActiveStep(1);
            },
          });
        }}
      />

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
