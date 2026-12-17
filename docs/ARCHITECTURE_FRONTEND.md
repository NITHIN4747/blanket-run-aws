# Blanket Run — Frontend Architecture (`frontend/`)

**Owner:** Thibish D (`feat/frontend-*`) | **Hosting:** AWS Amplify Hosting (Always Free)

---

## 1. Design Principles
- **Zero-Login Public UX:** Judges and users land directly on the live board with **no signup wall**.
- **1-Click Role Switcher:** Top bar switches `X-Role` (`CollectionHub`, `Volunteer`, `ShelterCoordinator`) and `X-Volunteer-Id` (`vol-1`, `vol-2`) cleanly.
- **Minimalist UI:** Clean typography, high-contrast status badges, and crisp data tables/cards. **No generic icons, emojis, or decorative clutter.**

---

## 2. Directory & Component Structure

```text
frontend/
├── package.json              # Next.js (App Router), React, TypeScript, Tailwind CSS
├── next.config.ts            # Static/Amplify-compatible config
├── src/
│   ├── lib/
│   │   ├── api.ts            # Typed fetch client for all 6 API_CONTRACT.md endpoints
│   │   └── types.ts          # TypeScript interfaces (Hub, Bundle, Shelter, Claim)
│   ├── context/
│   │   └── RoleContext.tsx   # 1-click role switcher state (CollectionHub | Volunteer | ShelterCoordinator)
│   ├── components/
│   │   ├── TopBar.tsx        # City selector (Delhi/Jaipur/Chennai), Role Switcher, Freshness timestamp
│   │   ├── ReliefBoard.tsx   # Screen 1: Hub stock cards + Shelter demand/urgency bars
│   │   ├── DispatchView.tsx  # Screen 2: Active volunteer claims, lease countdown, reroute banner
│   │   ├── IntakeModal.tsx   # "Paste WhatsApp Update" -> POST /intake/parse -> POST /bundles
│   │   └── JudgeControls.tsx # Screen 3: Split-Pane 2-Volunteer Race Simulator + 1-Click Cold-Wave Surge
│   └── app/
│       ├── layout.tsx
│       └── page.tsx          # Unified 3-section workspace with live polling (every 5s)
```

---

## 3. Three Core Screens & Judge Demo Controls

1. **Screen 1 — Live Relief Board (`ReliefBoard.tsx`):**
   - Polls `GET /board?city=Delhi` every 5 seconds.
   - Displays Collection Hubs with available bundle counts (`qtyAvailable / qtyTotal`, `version`) and Night Shelters with `neededQty`, `inTransitQty`, `deliveredQty`, and `urgency` (`NORMAL` / `SURGE` / `FULFILLED`).
2. **Screen 2 — Volunteer Dispatch View (`DispatchView.tsx`):**
   - 1-tap **Claim Bundle** (`POST /claims`), live **Lease Countdown** (`leaseExpiresAt`), **Mark Picked Up / Delivered** (`PATCH /claims/{id}/status`), and a prominent **Mid-Route Reroute Banner** when a shelter flips to `SURGE` or `FULFILLED`.
3. **Screen 3 — Built-In Judge Demo Controls (`JudgeControls.tsx`):**
   - **Split-Pane 2-Volunteer Race Condition Simulator:** Side-by-side Volunteer A (`vol-1`) and Volunteer B (`vol-2`) cards. Clicking **"Fire Simultaneous Claims"** dispatches `Promise.all([claim(vol-1), claim(vol-2)])` against the same `bundleId` + `expectedVersion`, visually showing **1 × `200 OK`** and **1 × `409 Conflict` with instant alternate-hub reroute**.
   - **1-Click "Trigger Cold-Wave Surge":** Calls `PATCH /shelters/{id}/urgency` with `{"urgency": "SURGE", "neededQtyDelta": 20}` to demonstrate live EventBridge/SNS rerouting.
