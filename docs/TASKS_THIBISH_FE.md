# Frontend Task Sheet — Thibish D (`feat/frontend-*`)

**Scope:** `frontend/` only | **Architecture:** `docs/ARCHITECTURE_FRONTEND.md` | **Contract:** `API_CONTRACT.md`

---

## Branching Rule
Always branch off `main` (e.g., `git checkout -b feat/frontend-relief-board`), push only to your branch, and open a PR to `main` for Nithin K + CI + CodeRabbit review.

---

## Task Checklist

### 1. Screen 1 — Live Relief Board (`feat/frontend-relief-board`)
- [ ] **`frontend/src/components/TopBar.tsx`:** City selector (`Delhi`, `Jaipur`, `Chennai`), 1-click Role Switcher (`CollectionHub`, `Volunteer`, `ShelterCoordinator`), and last-updated timestamp.
- [ ] **`frontend/src/components/ReliefBoard.tsx`:** Poll `api.getBoard(city)` every 5s; render Collection Hubs with bundle stock (`qtyAvailable / qtyTotal`, `version`) and Night Shelters with `neededQty`, `inTransitQty`, `deliveredQty`, and `urgency` badges.

### 2. Screen 2 — Volunteer Dispatch View (`feat/frontend-dispatch-view`)
- [ ] **`frontend/src/components/DispatchView.tsx`:**
  - 1-tap **Claim Bundle** button calling `api.createClaim(...)`.
  - Live **Lease Countdown** timer from `leaseExpiresAt`.
  - **Mark Picked Up / Delivered** buttons calling `api.updateClaimStatus(...)`.
  - Prominent **Mid-Route Reroute Banner** when any shelter transitions to `SURGE` or `FULFILLED`.
- [ ] **`frontend/src/components/IntakeModal.tsx`:** "Paste WhatsApp Update" modal calling `api.parseIntake(text)` -> preview parsed items -> `api.createBundle(...)`.

### 3. Screen 3 — Built-In Judge Demo Controls (`feat/frontend-judge-controls`)
- [ ] **`frontend/src/components/JudgeControls.tsx`:**
  - **Split-Pane 2-Volunteer Race Condition Simulator:** Side-by-side `vol-1` and `vol-2` cards; clicking **"Fire Simultaneous Claims"** sends `Promise.all([api.createClaim(vol1), api.createClaim(vol2)])` on the same `bundleId` + `expectedVersion`, displaying **1 × `200 OK`** and **1 × `409 Conflict` with instant alternate-hub reroute**.
  - **1-Click "Trigger Cold-Wave Surge":** Calls `api.updateShelterUrgency(shelterId, "SURGE", 20)`.
- [ ] **Verify locally:** `cd frontend && npm install && npm run build` must succeed with zero TypeScript errors.
