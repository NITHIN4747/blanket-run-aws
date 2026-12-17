# Blanket Run — Comprehensive System Architecture

**Event:** Winter Hacks (AWS x WeMakeDevs, Dec 17–20, 2026)  
**Team:** Trio Logic (`RG429G`)  
**Target AWS Account:** `4226-5342-0068` (`nithin-47`, Free Plan) | **Region:** `us-east-1` (strictly pinned)

---

## 1. End-to-End Serverless Topology

```mermaid
flowchart LR
    U[Public / Volunteer / Hub / Coordinator] -->|HTTPS| AMP[AWS Amplify Hosting\nNext.js / React]
    AMP -->|REST JSON| APIGW[API Gateway HTTP API]
    APIGW --> L_BOARD[Lambda: GET /board]
    APIGW --> L_INTAKE[Lambda: POST /intake/parse]
    APIGW --> L_BUNDLE[Lambda: POST /bundles]
    APIGW --> L_CLAIM[Lambda: POST /claims\nPATCH /claims/:id/status]
    APIGW --> L_SHELTER[Lambda: PATCH /shelters/:id/urgency]

    L_CLAIM -->|Cedar Auth| CEDAR[cedarpy Policy Engine\npolicies/policies.cedar]
    L_SHELTER -->|Cedar Auth| CEDAR

    L_BOARD -->|GSI1 Query| DDB[(DynamoDB: BlanketRunTable\nPAY_PER_REQUEST + TTL)]
    L_BUNDLE -->|PutItem| DDB
    L_CLAIM -->|TransactWriteItems\n+ ClientRequestToken| DDB
    L_SHELTER -->|UpdateItem| DDB

    L_INTAKE -->|Primary| REGEX[Deterministic Regex/Keyword Parser]
    L_INTAKE -.->|Optional try/except| BEDROCK[Bedrock Nova Micro\namazon.nova-micro-v1:0]

    DDB -->|Streams: NEW_AND_OLD_IMAGES| PIPE[Stream Processor Lambda]
    PIPE -->|Domain Event| EB[Amazon EventBridge]
    EB -->|Surge / Fulfilled| MATCH[Reroute Matcher Lambda]
    MATCH -->|Push Alert| SNS[Amazon SNS]

    L_CLAIM -->|Start Lease Timer| SFN[AWS Step Functions\nGhost-Claim Expiry]
    SFN -->|Release if unpicked| DDB
```

---

## 2. Core AWS Services & Free-Plan Guardrails

| Layer | AWS Service | Free-Plan / Always-Free Allowance | Purpose |
|---|---|---|---|
| **Frontend** | AWS Amplify Hosting | 1,000 build min, 5 GB storage, 15 GB served | Zero-login React/Next.js app with 1-click role switcher |
| **API** | API Gateway HTTP API | 1M requests/month (12-mo Free Tier) | Low-latency REST routing with CORS |
| **Compute** | AWS Lambda (Python 3.12, `arm64`) | 1M requests + 400,000 GB-sec/month | Stateless handlers on Graviton2 (`arm64`) |
| **Database** | Amazon DynamoDB | 25 GB storage, 2.5M reads, 1M writes | Single-table `BlanketRunTable` with `GSI1`, Streams, TTL |
| **Events** | EventBridge + SNS | 14M custom events + 1M SNS publishes | Mid-route shelter surge/fulfillment reroute alerts |
| **Workflow** | AWS Step Functions | 4,000 Standard state transitions/month | Auto-releasing ghost claims after lease expiry |
| **AuthZ** | `cedarpy` (in-Lambda) | Zero extra AWS cost | Declarative RBAC & ownership enforcement |
| **AI Intake** | Bedrock `amazon.nova-micro-v1:0` | Wrapped in `try/except ClientError` | Optional upgrade over deterministic regex parser |

**Prohibited (Zero Stealth Billing):** No NAT Gateways, EKS, RDS, EC2, Amazon Transcribe, Bedrock AgentCore, or cross-region features.

---

## 3. DynamoDB Single-Table Design (`BlanketRunTable`)

- **Table:** `BlanketRunTable` (`PAY_PER_REQUEST`, Streams `NEW_AND_OLD_IMAGES`, TTL on `leaseExpiresAt`)
- **GSI1:** `GSI1PK` (HASH), `GSI1SK` (RANGE), `ProjectionType: ALL`

| Entity | `PK` | `SK` | `GSI1PK` | `GSI1SK` |
|---|---|---|---|---|
| **Collection Hub** | `HUB#<hubId>` | `META` | `CITY#<city>` | `HUB#<hubId>` |
| **Donation Bundle** | `HUB#<hubId>` | `BUNDLE#<bundleId>` | `CITY#<city>` | `STATUS#<status>#<updatedAt>` |
| **Night Shelter** | `SHELTER#<shelterId>` | `META` | `CITY#<city>` | `SHELTER#<urgency>#<updatedAt>` |
| **Volunteer Claim** | `CLAIM#<claimId>` | `META` | `SHELTER#<shelterId>` | `CLAIM#<status>#<createdAt>` |

---

## 4. Atomic Concurrency & Event-Driven Flows

1. **Atomic Claim (`POST /claims`):**
   - Evaluates Cedar `ClaimBundle` policy.
   - Executes DynamoDB `TransactWriteItems` with `ClientRequestToken`:
     1. `Update` `BUNDLE#<bundleId>`: `qtyAvailable = qtyAvailable - :qty`, `version = version + 1`, guarded by `qtyAvailable >= :qty AND #v = :expectedVersion AND #s = :available`.
     2. `Put` `CLAIM#<claimId>` with `attribute_not_exists(PK)` and `leaseExpiresAt`.
     3. `Update` `SHELTER#<shelterId>`: `inTransitQty = inTransitQty + :qty`, guarded by `urgency <> :fulfilled`.
   - On `TransactionCanceledException` (`ConditionalCheckFailed`), returns `409 Conflict` with the nearest alternate `AVAILABLE` bundle from `GSI1`.
2. **Mid-Route Reroute (`PATCH /shelters/{id}/urgency`):**
   - Updates shelter `urgency` (`SURGE` / `FULFILLED`) -> DynamoDB Stream -> EventBridge -> Matcher Lambda -> SNS alert to `IN_TRANSIT` volunteers.
3. **Ghost-Claim Auto-Release:**
   - Step Functions waits for the lease window (2 min Demo Mode / 45 min Live Mode); if claim is still `CLAIMED` (not `PICKED_UP`), atomically releases stock back to `AVAILABLE`.
