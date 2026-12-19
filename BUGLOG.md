![alt text](image.png)# Blanket Run — Timestamped Bug & Fix Log (`BUGLOG.md`)

Log every non-trivial bug, AWS Free Plan quirk, or integration issue with an IST timestamp. Used directly for the submission writeup and demo narrative.

| Timestamp (IST) | Area | Symptom / Error | Root Cause | Fix & Verification |
|---|---|---|---|---|
| `2026-12-17 13:23` | Bedrock Intake | `ThrottlingException: Too many tokens per day` on Free Plan | Free Plan account `4226-5342-0068` has `0` daily Bedrock token quota | Implemented deterministic regex/keyword parser as primary engine in `backend/handlers/intake_parse.py` with `bedrock.converse` (`amazon.nova-micro-v1:0`, `us-east-1`) wrapped in `try/except ClientError`. |
| `2026-12-19 10:27` | Lambda / Cedar (`500`) | `FileNotFoundError: '/var/policies/policies.cedar'` on `POST /claims` | `infra/template.yaml` uses `CodeUri: ../backend/`, so repo-root `policies/policies.cedar` was not packaged into `/var/task/` | Copied `policies/policies.cedar` to `backend/policies/policies.cedar` and updated `backend/shared/authz.py` to check `parents[1]/policies/policies.cedar` first with fallback to `parents[2]/policies/policies.cedar`. |
| `2026-12-19 10:27` | AWS Free Plan (`503`) | `503 Service Unavailable` under 20 simultaneous cold starts | New Free Plan account `ConcurrentExecutions` limit is `10` | Documented account limit (`10`); run `make prove-atomic` with warm invocations or `--concurrency 10` for deterministic zero-throttle proof. |
