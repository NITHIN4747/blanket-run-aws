# Blanket Run — Sprint Progress (`PROGRESS.md`)

**Event:** Winter Hacks (Dec 17–20, 2026) | **Team Trio Logic (`RG429G`)**

## Day 1 — Thu, Dec 17 (Repo Init & Vertical Slice)
- [x] Initialize workspace rules (`GEMINI.md`, `AGENTS.md`), custom subagents (`.agents/agents/`), and monorepo skeleton (`Nithin`)
- [x] Lock `API_CONTRACT.md`, `policies/policies.cedar`, `docker-compose.yml`, `Makefile` (`Nithin`)
- [x] Configure GitHub Actions CI/CD (`.github/workflows/ci.yml`, `deploy.yml`) & `protect-main` ruleset (`Nithin`)
- [x] Deploy `blanket-run-stack` (`BlanketRunTable` + HTTP API + EventBridge + SNS + Step Functions) to `us-east-1` (`Nithin`)
- [x] Seed Delhi hubs, bundles, and shelters via `scripts/seed_data.py` (`Nithin`)
- [x] Implement `GET /board`, `POST /bundles`, and `POST /intake/parse` (`Raghul`)
- [x] Connect AWS Amplify Gen 3 (`https://blanket-run-aws.amplify.app`) with `main`-only production deploys (`Nithin`)

## Day 2 — Fri, Dec 18 (The "Hard Part" Day)
- [x] Implement `POST /claims` & `PATCH /claims/{id}/status` with `TransactWriteItems`, `ClientRequestToken`, `cedarpy`, and `409 Conflict` alternate recovery (`Raghul`)
- [x] Implement `IntakeModal.tsx` and live board controls (`Thibish`)
- [x] Bundle `policies.cedar` inside `backend/policies/` and resolve Lambda `FileNotFoundError` (`Nithin`)

## Day 3 — Sat, Dec 19 (Hardening, UX Polish & Feature Freeze)
- [x] Implement `PATCH /shelters/{id}/urgency` + Cedar & shelter test suites (`Raghul`)
- [x] Verify `make prove-atomic --concurrency 10` live on AWS (`1 × 200 OK | 9 × 409 Conflict` in `1.143s`) (`Nithin`)
- [x] Wire live Step Functions `LeaseExpiryStateMachine` execution into `POST /claims` (`Nithin`)
- [x] Redesign frontend as clean Swiggy/Zomato-style consumer app with role-aware tabs/CTAs, Toast snackbars, Alerts feed, Haversine distance, search/filter chips, and Delhi consistency (`Nithin`)
- [x] Update `README.md` (Mermaid architecture diagram, live URLs, `prove-atomic` proof, mandatory Section 03 AI tools disclosure) (`Nithin`)

## Day 4 — Sun, Dec 20 (Submission — Target 8:00 PM IST, Hard Cutoff Midnight)
- [ ] Run clean-room clone & signed-out incognito check (`blanket-run-aws.amplify.app`, GitHub repo, YouTube link)
- [ ] Record sub-3-minute YouTube video (2:40–2:55, Public or Unlisted)
- [ ] Submit on Winter Hacks portal before 8:00 PM IST
