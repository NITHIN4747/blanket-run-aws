# Blanket Run — Sprint Progress (`PROGRESS.md`)

**Event:** Winter Hacks (Dec 17–20, 2026) | **Team Trio Logic (`RG429G`)**

## Day 1 — Thu, Dec 17 (Repo Init & Vertical Slice)
### Nithin K (Infra / DevOps / Integration)
- [x] Initialize workspace rules (`GEMINI.md`, `AGENTS.md`), custom subagents (`.agents/agents/`), and monorepo skeleton
- [x] Lock `API_CONTRACT.md`, `policies/policies.cedar`, `docker-compose.yml`, `Makefile`
- [ ] Set up GitHub Actions CI/CD (`.github/workflows/ci.yml`, `deploy.yml`) & branch protection
- [ ] Deploy initial `sam deploy` stack (`BlanketRunTable` + HTTP API) to `us-east-1`

### Raghul N.S (Backend)
- [ ] Implement `GET /board` (`GSI1` query) and `POST /bundles`
- [ ] Implement `POST /intake/parse` (deterministic regex primary + Bedrock `try/except`)
- [ ] Implement `POST /claims` (`TransactWriteItems` + `cedarpy` check) & `PATCH /claims/{id}/status`
- [ ] Implement `PATCH /shelters/{id}/urgency` + deterministic hub-to-shelter matcher

### Thibish D (Frontend)
- [ ] Scaffold React/Next.js app in `frontend/` and connect AWS Amplify Hosting
- [ ] Build Screen 1: Live Relief Board (hub stock, shelter demand bars, timestamps)
- [ ] Build Screen 2: Volunteer Dispatch View (1-tap claim, lease countdown, reroute banner)

---

## Day 2 — Fri, Dec 18 (The "Hard Part" Day)
- [ ] Harden `TransactWriteItems` conditional locking + `409 Conflict` auto-reroute (`Nithin` + `Raghul`)
- [ ] Wire `cedarpy` policies (`policies/policies.cedar`) into all state-changing Lambdas (`Raghul`)
- [ ] Activate DynamoDB Streams -> EventBridge -> SNS mid-route surge alerts (`Nithin`)
- [ ] Wire Step Functions ghost-claim lease-expiry workflow (`Nithin`)
- [ ] Run `make prove-atomic` against live API Gateway (`1 x 200 OK`, `19 x 409 Conflict`) (`Nithin`)

---

## Day 3 — Sat, Dec 19 (Demo Polish & Clean-Room QA — Freeze 6:00 PM IST)
- [ ] Finish Built-In Judge Demo Controls Strip: Split-Pane 2-Volunteer Race Simulator + 1-Click Cold-Wave Surge (`Thibish`)
- [ ] Seed realistic Indian winter relief hubs/shelters (`Raghul`)
- [ ] Clean-room clone & fresh deploy/emulator test (`Nithin` + `Raghul`)
- [ ] External friend blind-UX test on live Amplify URL (`Thibish`)

---

## Day 4 — Sun, Dec 20 (Submission — Target 8:00 PM IST, Hard Cutoff Midnight)
- [ ] Run `rederive` pre-demo review (`Nithin`)
- [ ] Record sub-3-minute YouTube video (2:40–2:55, Public/Unlisted) (`Raghul` + Team)
- [ ] Finalize `README.md` with architecture diagram & mandatory AI tools disclosure (`Nithin`)
- [ ] Verify public GitHub repo, Amplify URL, and YouTube link in signed-out incognito browser
