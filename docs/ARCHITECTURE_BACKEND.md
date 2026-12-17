# Blanket Run — Backend Architecture (`backend/`)

**Owner:** Raghul N.S (`feat/backend-*`) | **Runtime:** Python 3.12 (`arm64` Lambda)

---

## 1. Directory & Module Structure

```text
backend/
├── requirements.txt          # boto3, cedarpy, pydantic
├── shared/
│   ├── __init__.py
│   ├── db.py                 # DynamoDB client (supports AWS & LocalStack/MiniStack endpoint)
│   ├── authz.py              # cedarpy policy loader & is_authorized() helper
│   ├── models.py             # Pydantic request/response schemas matching API_CONTRACT.md
│   └── response.py           # Standard JSON HTTP response & CORS helpers
├── handlers/
│   ├── __init__.py
│   ├── board.py              # GET /board?city=Delhi (GSI1 query)
│   ├── intake_parse.py       # POST /intake/parse (deterministic regex + Bedrock try/except)
│   ├── bundles.py            # POST /bundles (version=1, status=AVAILABLE)
│   ├── claims.py             # POST /claims (Cedar + TransactWriteItems + 409 alternate)
│   │                         # PATCH /claims/{id}/status (Cedar ownership + state transition)
│   └── shelters.py           # PATCH /shelters/{id}/urgency (Cedar + Streams trigger)
└── tests/
    ├── test_intake_parse.py
    ├── test_authz_cedar.py
    └── test_atomic_claims.py
```

---

## 2. Core Design Patterns

### A. Dual-Environment DynamoDB Client (`shared/db.py`)
- Reads `AWS_ENDPOINT_URL` (e.g., `http://localhost:4566` for MiniStack/LocalStack) if set; otherwise uses native `us-east-1` DynamoDB.
- Reads `TABLE_NAME` from environment (default `BlanketRunTable`).

### B. Declarative Cedar Authorization (`shared/authz.py`)
- Loads `policies/policies.cedar` once at module cold-start.
- Extracts caller role from `X-Role` header (`CollectionHub`, `Volunteer`, `ShelterCoordinator`) and `X-Volunteer-Id` for ownership checks.
- Calls `cedarpy.is_authorized(...)` before any state-changing DynamoDB operation; returns `403 Forbidden` on `Decision.Deny`.

### C. Atomic Claim & `409 Conflict` Recovery (`handlers/claims.py`)
- Validates request with Pydantic.
- Runs `TransactWriteItems` with `ClientRequestToken` for idempotency.
- Catches `ClientError` (`TransactionCanceledException`) -> inspects `CancellationReasons` -> queries `GSI1` (`CITY#<city>`, `STATUS#AVAILABLE#`) for the top alternate bundle -> returns `409 Conflict` with `alternateBundle`.

### D. Deterministic-First Intake (`handlers/intake_parse.py`)
- **Primary Engine:** Regex/keyword extractor for blanket/jacket quantities and urgency keywords (`urgent`, `surge`, `cold wave`, `critical`).
- **Optional Upgrade:** `bedrock-runtime.converse` (`amazon.nova-micro-v1:0`, `us-east-1`) wrapped in `try/except ClientError` so `ThrottlingException` (quota `0`) never breaks the endpoint.
