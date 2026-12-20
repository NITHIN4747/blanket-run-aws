# Blanket Run

Atomic, event-driven winter relief dispatch system built on AWS Free Plan (`us-east-1`) for **Winter Hacks (AWS x WeMakeDevs, Dec 17–20, 2026)** by **Team Trio Logic (`RG429G`)**.

## Live Demo
- **Frontend (AWS Amplify Gen 3, zero-login):** https://blanket-run-aws.amplify.app
- **Backend API (API Gateway HTTP API, `us-east-1`):** https://g8kz1qebn1.execute-api.us-east-1.amazonaws.com

## Team
- **Nithin K** — Team Lead / Cloud & DevOps / Integration (`infra/`, `policies/`, `scripts/`, `.github/`)
- **Raghul N.S** — Backend Engineer (`backend/`)
- **Thibish D** — Frontend Engineer (`frontend/`)

## Problem & Approach
Volunteer blanket drives break under two real-world failure modes: **two volunteers claiming the same bundle simultaneously** and **a night shelter's urgency changing mid-route**.

Blanket Run solves both natively on AWS Always-Free / Free-Plan serverless primitives:
1. **Defense-in-Depth Atomic Claims:** AWS Cedar (`cedarpy`) verifies role & stock before DynamoDB `TransactWriteItems` (with optimistic `version` locking + `ClientRequestToken` idempotency) commits the claim or returns `409 Conflict` with an alternate available bundle from `GSI1`.
2. **Event-Driven Mid-Route Rerouting:** Updating shelter urgency (`SURGE` / `FULFILLED`) triggers DynamoDB Streams → EventBridge → Matcher Lambda → Amazon SNS.
3. **Auto-Releasing Ghost Claims:** Every `POST /claims` starts an AWS Step Functions `LeaseExpiryStateMachine` execution (backed by DynamoDB TTL on `leaseExpiresAt`) to release unpicked stock back to `AVAILABLE`.
4. **Deterministic-First Intake:** `POST /intake/parse` uses a fast regex/keyword primary parser with `amazon.nova-micro-v1:0` (`us-east-1`) wrapped in `try/except ClientError` so Free-Plan Bedrock quota holds (`0` daily tokens) never break the endpoint.

## Architecture

```mermaid
flowchart LR
    U["Volunteer / Hub / Shelter"] -->|"HTTPS"| AMP["AWS Amplify Gen 3<br/>Next.js App"]
    AMP -->|"REST JSON"| APIGW["API Gateway HTTP API"]
    APIGW --> L["AWS Lambda<br/>Python 3.12 arm64"]
    L -->|"Policy Check"| CEDAR["cedarpy<br/>policies.cedar"]
    L -->|"TransactWriteItems + GSI1"| DDB[("DynamoDB<br/>BlanketRunTable + TTL")]
    L -->|"StartExecution"| SFN["Step Functions<br/>LeaseExpiryStateMachine"]
    SFN -->|"Release if unpicked"| DDB
    DDB -->|"Streams: NEW_AND_OLD_IMAGES"| SP["StreamProcessor Lambda"]
    SP --> EB["Amazon EventBridge"]
    EB --> RM["RerouteMatcher Lambda"]
    RM --> SNS["Amazon SNS<br/>BlanketRunRerouteAlerts"]
```

## Concurrency Proof (`make prove-atomic`)
Verified live against `us-east-1` (`python3 scripts/prove_atomic.py --api-url https://g8kz1qebn1.execute-api.us-east-1.amazonaws.com --concurrency 10`):

```text
[prove-atomic] Summary: 1 x 200 OK | 9 x 409 Conflict (DynamoDB TransactWriteItems) | 0 x 403 Forbidden (Cedar forbid qtyAvailable<=0) | 1.143s total
[prove-atomic] PASS: Defense-in-depth atomic lock proven (zero double-claims, zero negative inventory).
```

## Quick Commands
```bash
# Start local AWS emulator (MiniStack on localhost:4566)
make local-up

# Seed realistic Delhi hubs, bundles, and shelters
make seed

# Validate & deploy SAM stack to us-east-1
make deploy

# Run live concurrency proof (AWS Free Plan concurrency cap: 10)
python3 scripts/prove_atomic.py --api-url https://g8kz1qebn1.execute-api.us-east-1.amazonaws.com --concurrency 10

# Tear down AWS stack cleanly
make destroy
```

## AI Coding Tools Disclosure (Mandatory — Section 03)
- **Google Antigravity IDE** — repo scaffolding, workspace rules, SAM IaC wiring, frontend UI/UX iterations, debugging, and documentation.
- **CodeRabbit** — automated GitHub PR review checks.
