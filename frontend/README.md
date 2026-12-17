# Blanket Run — Frontend (AWS Amplify Hosting)

**Owner:** Thibish D (`feat/frontend-*` branches only)

## Stack & Guardrails
- React / Next.js deployed via **AWS Amplify Hosting** (Always Free tier).
- **Zero-login public UX** with a 1-click role switcher (`Collection Hub`, `Volunteer`, `Shelter Coordinator`).
- **Minimalist Design:** Clean typography and layout — no generic icons, emojis, or decorative clutter.
- **3 Core Screens:**
  1. **Live Relief Board:** Hub stock, shelter demand bars, freshness timestamps (`GET /board?city=...`).
  2. **Volunteer Dispatch View:** 1-tap claim (`POST /claims`), lease countdown timer, live mid-route reroute banner.
  3. **Built-In Judge Demo Controls:** Split-Pane 2-Volunteer Race Condition Simulator ("Fire Simultaneous Claims") + 1-Click "Trigger Cold-Wave Surge" (`PATCH /shelters/{id}/urgency`).

## Setup
Initialize your Next.js/React app inside `frontend/` and configure `NEXT_PUBLIC_API_URL` from the SAM `ApiUrl` output. See `../API_CONTRACT.md` for locked request/response schemas.
