# Blanket Run — Timestamped Bug & Fix Log (`BUGLOG.md`)

Log every non-trivial bug, AWS Free Plan quirk, or integration issue with an IST timestamp. Used directly for the submission writeup and demo narrative.

| Timestamp (IST) | Area | Symptom / Error | Root Cause | Fix & Verification |
|---|---|---|---|---|
| `2026-12-17 13:23` | Bedrock Intake | `ThrottlingException: Too many tokens per day` on Free Plan | Free Plan account `4226-5342-0068` has `0` daily Bedrock token quota | Implemented deterministic regex/keyword parser as primary engine in `backend/handlers/intake_parse.py` with `bedrock.converse` (`amazon.nova-micro-v1:0`, `us-east-1`) wrapped in `try/except ClientError`. |
