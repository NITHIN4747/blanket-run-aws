# Blanket Run

Atomic, event-driven winter relief dispatch system built on AWS Free Plan (`us-east-1`) for **Winter Hacks (AWS x WeMakeDevs, Dec 17–20, 2026)** by **Team Trio Logic (`RG429G`)**.

## Team
- **Nithin K** — Team Lead / Cloud & DevOps / Integration (`infra/`, `policies/`, `scripts/`, `.github/`)
- **Raghul N.S** — Backend Engineer (`backend/`)
- **Thibish D** — Frontend Engineer (`frontend/`)

## Architecture
- **Frontend:** React / Next.js on AWS Amplify Hosting (zero-login public board + 1-click role switcher)
- **API & Auth:** API Gateway HTTP API + AWS Lambda (Python 3.12, `arm64`) + AWS Cedar (`cedarpy`)
- **Atomic Core:** Amazon DynamoDB Single-Table (`BlanketRunTable`, `PAY_PER_REQUEST`, `TransactWriteItems` + `ClientRequestToken`)
- **Event-Driven Rerouting:** DynamoDB Streams (`NEW_AND_OLD_IMAGES`) -> EventBridge -> Matcher Lambda -> Amazon SNS
- **Ghost-Claim Release:** AWS Step Functions + DynamoDB TTL (`leaseExpiresAt`)
- **Deterministic-First Intake:** Regex/keyword primary parser + `amazon.nova-micro-v1:0` (`us-east-1`) wrapped in `try/except ClientError`

## Quick Commands
```bash
# Start local AWS emulator (MiniStack on localhost:4566)
make local-up

# Validate & deploy SAM stack to us-east-1
make deploy

# Run 20-request concurrency proof
make prove-atomic

# Tear down AWS stack cleanly
make destroy
```

## AI Coding Tools Disclosure (Mandatory — Section 03)
- **Google Antigravity IDE** (repo scaffolding, workspace rules, CI/CD setup, and architecture documentation)
