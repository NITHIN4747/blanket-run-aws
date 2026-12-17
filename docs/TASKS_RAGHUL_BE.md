# Backend Task Sheet — Raghul N.S (`feat/backend-*`)

**Scope:** `backend/` only | **Architecture:** `docs/ARCHITECTURE_BACKEND.md` | **Contract:** `API_CONTRACT.md`

---

## Branching Rule
Always branch off `main` (e.g., `git checkout -b feat/backend-board-bundles`), push only to your branch, and open a PR to `main` for Nithin K + CI + CodeRabbit review.

---

## Task Checklist

### 1. `GET /board` & `POST /bundles` (`feat/backend-board-bundles`)
- [ ] **`backend/handlers/board.py`:** Query `GSI1` (`GSI1PK = CITY#<city>`) using `shared/db.py` to return live `hubs`, `bundles`, `shelters`, and `updatedAt`.
- [ ] **`backend/handlers/bundles.py`:** Validate with `CreateBundleRequest`, check `X-Role == CollectionHub`, write `HUB#<hubId>` / `BUNDLE#<bundleId>` with `version = 1`, `status = "AVAILABLE"`, `GSI1PK = CITY#<city>`, `GSI1SK = STATUS#AVAILABLE#<updatedAt>`.

### 2. `POST /claims` & `PATCH /claims/{id}/status` (`feat/backend-atomic-claims`)
- [ ] **`backend/handlers/claims.py` (`POST /claims`):**
  - Evaluate `shared/authz.py` (`ClaimBundle`).
  - Execute `TransactWriteItems` with `ClientRequestToken`:
    1. Update `BUNDLE#<bundleId>` (`qtyAvailable >= :qty AND #v = :expectedVersion AND #s = :available`).
    2. Put `CLAIM#<claimId>` (`attribute_not_exists(PK)`, `leaseExpiresAt`).
    3. Update `SHELTER#<shelterId>` (`inTransitQty += :qty`, `urgency <> :fulfilled`).
  - On `TransactionCanceledException`, query `GSI1` for nearest `AVAILABLE` bundle and return `409 Conflict` with `alternateBundle`.
- [ ] **`backend/handlers/claims.py` (`PATCH /claims/{id}/status`):**
  - Evaluate `shared/authz.py` (`MarkPickedUp` / `MarkDelivered` ownership check).
  - Transition `CLAIMED -> PICKED_UP -> DELIVERED` (updating shelter `deliveredQty` and `inTransitQty`).

### 3. `PATCH /shelters/{id}/urgency` & Unit Tests (`feat/backend-shelters-tests`)
- [ ] **`backend/handlers/shelters.py`:** Evaluate `UpdateShelterUrgency`, update `urgency` (`NORMAL | SURGE | FULFILLED`) and `neededQty`.
- [ ] **`backend/tests/`:** Add unit tests for `authz.py` (Cedar allow/deny) and `claims.py` (`200` + `409` mock/localstack).
- [ ] **Verify locally:** `ruff check backend/` and `pytest backend/tests/` must pass.
