---
description: Workspace rules, AWS Free Plan guardrails, architecture, and team boundaries for Blanket Run (Team Trio Logic).
---

# Blanket Run — Workspace Rules (`GEMINI.md`)

**Project:** Blanket Run — an atomic, event-driven winter relief dispatch system on AWS.  
**Event:** Winter Hacks (AWS x WeMakeDevs, Dec 17–20, 2026) | **Team:** Trio Logic (`RG429G`).

---

## 1. AWS Account & Free Plan Guardrails (STRICT)

- **Account & Region:** Target AWS Account `4226-5342-0068` (`nithin-47`, Free Plan), region strictly pinned to **`us-east-1`**. Never deploy to `ap-south-1` or use cross-region/multi-region features.
- **Allowed Serverless Stack:** AWS SAM (`infra/template.yaml`), API Gateway HTTP API, AWS Lambda (Python 3.12, `arm64`), Amazon DynamoDB (single-table, `PAY_PER_REQUEST`, Streams `NEW_AND_OLD_IMAGES`, TTL on `leaseExpiresAt`), Amazon EventBridge, AWS Step Functions, Amazon SNS, AWS Amplify Hosting, and `cedarpy` for AWS Cedar authorization.
- **Prohibited Services (Zero Stealth Billing):** Do NOT provision NAT Gateways, EKS, RDS, EC2, Amazon Transcribe, Bedrock AgentCore, or any paid-tier-only service.
- **Amazon Bedrock Fallback Rule (`POST /intake/parse`):**
  - Because the Free Plan account currently has a `0` daily token quota on Bedrock (`ThrottlingException: Too many tokens per day`), implement `POST /intake/parse` with a **deterministic regex/keyword parser as the reliable primary engine**.
  - Wrap `bedrock.converse` (`amazon.nova-micro-v1:0`, `us-east-1`) in `try/except ClientError` so it upgrades automatically if quota is enabled later without ever breaking the endpoint.
- **Lean Tooling:**
  - Use native CLI tools (`aws`, `sam`, `docker`) and LocalStack/MiniStack (`localhost:4566`) for offline testing.
  - Do NOT install or configure REA.
  - Do NOT run `rederive` during the build phase (reserved for Sunday pre-demo).
- **Compliance & UI:**
  - Log every AI coding tool used in `README.md` (Section 03 rule).
  - Keep UI clean and minimalist — no generic icons, emojis, or decorative clutter.
  - Maintain a teardown script (`infra/destroy.sh`) alongside deployment.

---

## 2. Architecture & DynamoDB Single-Table Design

Single table: `BlanketRunTable` (`PAY_PER_REQUEST`, Streams `NEW_AND_OLD_IMAGES`, TTL attribute `leaseExpiresAt`, `GSI1` with `GSI1PK` / `GSI1SK`).

| Entity | `PK` | `SK` | Key Attributes |
|---|---|---|---|
| **Collection Hub** | `HUB#<hubId>` | `META` | `name`, `city`, `lat`, `lng`, `openUntil`, `contact` |
| **Donation Bundle** | `HUB#<hubId>` | `BUNDLE#<bundleId>` | `itemType` (`blanket`/`jacket`), `qtyTotal`, `qtyAvailable`, `status` (`AVAILABLE`/`CLAIMED`/`IN_TRANSIT`/`DELIVERED`), `version` (int), `GSI1PK=CITY#<city>`, `GSI1SK=STATUS#<status>#<updatedAt>` |
| **Night Shelter** | `SHELTER#<shelterId>` | `META` | `name`, `city`, `lat`, `lng`, `neededQty`, `inTransitQty`, `deliveredQty`, `urgency` (`NORMAL`/`SURGE`/`FULFILLED`), `updatedAt` |
| **Volunteer Claim** | `CLAIM#<claimId>` | `META` | `volunteerId`, `hubId`, `bundleId`, `shelterId`, `qty`, `status` (`CLAIMED`/`PICKED_UP`/`DELIVERED`/`EXPIRED`/`REROUTED`), `leaseExpiresAt` (epoch TTL), `GSI1PK=SHELTER#<shelterId>`, `GSI1SK=CLAIM#<status>#<createdAt>` |

### Core 6-Endpoint REST API Contract

1. `GET /board?city=Delhi` — Public (Zero-Login). Queries `GSI1` for live hubs, bundles, shelters, and freshness timestamps.
2. `POST /intake/parse` — Hub / Coordinator. Deterministic regex/keyword parser + optional `amazon.nova-micro-v1:0` (`us-east-1`) in `try/except ClientError`.
3. `POST /bundles` — Collection Hub. Creates `BUNDLE#<id>` with `version=1`, `status=AVAILABLE`.
4. `POST /claims` — Volunteer. Runs Cedar `ClaimBundle` check -> DynamoDB `TransactWriteItems` (Update Bundle + Put Claim + Update Shelter) with `ClientRequestToken` -> returns `200 OK` (with lease timer) or `409 Conflict` (with nearest alternate bundle from `GSI1`).
5. `PATCH /claims/{id}/status` — Owning Volunteer. Runs Cedar `MarkPickedUp`/`MarkDelivered` ownership check -> transitions `CLAIMED -> PICKED_UP -> DELIVERED` (updates shelter `deliveredQty`).
6. `PATCH /shelters/{id}/urgency` — Shelter Coordinator. Runs Cedar `UpdateShelterUrgency` check -> updates urgency (`SURGE` / `FULFILLED`) -> triggers DynamoDB Streams -> EventBridge -> SNS mid-route reroute alert to `IN_TRANSIT` volunteers.

See `API_CONTRACT.md` for locked JSON schemas.

---

## 3. Team Ownership Boundaries (STRICT)

Do NOT overwrite another teammate's active folder without explicit user instruction:

- **Nithin K** (Team Lead / Cloud & DevOps / Integration): `infra/`, `policies/`, `scripts/`, `.github/`, `docker-compose.yml`, `Makefile`, root docs (`GEMINI.md`, `AGENTS.md`, `API_CONTRACT.md`, `PROGRESS.md`, `BUGLOG.md`, `README.md`, `CONTRIBUTING.md`).
- **Raghul N.S** (Backend Engineer): `backend/` (Lambda handlers, matching scorer, intake parser, Cedar middleware, backend unit tests).
- **Thibish D** (Frontend Engineer): `frontend/` (React/Next.js Amplify app, 3 zero-login screens, Judge Demo Controls).

---

## 4. Commit & PR Hygiene (CodeRabbit + CI)

- **Branch Naming:** Strictly use `feat/infra-*`, `feat/backend-*`, `feat/frontend-*` (or `fix/<area>-*`, `docs/<topic>`).
- **Commit Messages:** Conventional Commits (`feat(infra): ...`, `fix(backend): ...`, `docs: ...`).
- **PR Workflow:**
  - Teammates push ONLY to their feature branches and open PRs to `main`.
  - Every PR must pass CI (`.github/workflows/ci.yml`), CodeRabbit review, and Nithin K's approval before merging to `main`.
  - Never commit secrets, `.env` files, or AWS credentials.
