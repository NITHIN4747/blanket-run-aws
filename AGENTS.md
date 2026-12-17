---
description: Multi-agent coordination, ownership boundaries, and verification rules for Blanket Run.
---

# Blanket Run — Agent Coordination Rules (`AGENTS.md`)

This file governs all AI coding agents and custom subagents operating in `blanket-run-aws`.

## 1. Custom Subagents (`.agents/agents/`)

| Agent | File | Scope & Trigger |
|---|---|---|
| **Infra & DevOps Agent** | `.agents/agents/infra-devops.md` | Owns `infra/`, `policies/`, `docker-compose.yml`, `.github/workflows/`, DynamoDB schema, EventBridge/SNS/Step Functions wiring, CloudWatch structured logging. |
| **Integration & QA Agent** | `.agents/agents/integration-qa.md` | Owns `API_CONTRACT.md`, `scripts/prove_atomic.py`, integration tests, and resolving contract/merge issues between `backend/` and `frontend/`. |
| **Docs & Tracker Agent** | `.agents/agents/docs-tracker.md` | **On-Demand at milestone boundaries.** Owns `PROGRESS.md`, `BUGLOG.md`, `README.md` (architecture diagram + AI tools disclosure), and the sub-3-minute demo video script. |

## 2. Non-Interference & Ownership Rules

- **Respect Folder Ownership:** Never modify files in `backend/` (Raghul N.S) or `frontend/` (Thibish D) unless explicitly instructed by the user or acting within an integration fix approved by the user.
- **Contract-First:** Any API payload change must update `API_CONTRACT.md` first and be communicated across backend/frontend before implementation.
- **Region & Cost Guardrail:** Every AWS resource, CLI command, and SDK client must explicitly target `us-east-1` and stay within Free-Plan / Always-Free limits.

## 3. Verification Standards

- **Infra:** `sam validate --template-file infra/template.yaml --region us-east-1` must pass before any PR is merged.
- **Concurrency Proof:** `make prove-atomic` (`scripts/prove_atomic.py`) must demonstrate `1 x 200 OK` + `19 x 409 Conflict` with `qtyAvailable == 0` under 20 concurrent `POST /claims` requests.
- **Bug Tracking:** Log every non-trivial bug, root cause, and fix with an IST timestamp in `BUGLOG.md`.
