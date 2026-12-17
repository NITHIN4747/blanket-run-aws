# Blanket Run — Locked REST API Contract (`API_CONTRACT.md`)

Base URL: `<ApiUrl>` (API Gateway HTTP API in `us-east-1`, or `http://localhost:4566` for local emulation).  
All requests/responses use `Content-Type: application/json`.  
Role header for zero-login judge/demo switching: `X-Role: CollectionHub | Volunteer | ShelterCoordinator` and `X-Volunteer-Id: <id>`.

---

## 1. `GET /board?city=Delhi`
- **Caller:** Public (Zero-Login)
- **Behavior:** Queries `GSI1` for live hubs, bundles, shelters, and freshness timestamps.
- **Response (`200 OK`):**
```json
{
  "city": "Delhi",
  "updatedAt": "2026-12-17T10:00:00Z",
  "hubs": [
    {
      "hubId": "hub-anna-nagar",
      "name": "Anna Nagar Hub",
      "city": "Delhi",
      "lat": 28.6139,
      "lng": 77.2090,
      "openUntil": "21:00",
      "contact": "+91-90000-00001"
    }
  ],
  "bundles": [
    {
      "bundleId": "bnd-001",
      "hubId": "hub-anna-nagar",
      "itemType": "blanket",
      "qtyTotal": 14,
      "qtyAvailable": 14,
      "status": "AVAILABLE",
      "version": 1,
      "updatedAt": "2026-12-17T10:00:00Z"
    }
  ],
  "shelters": [
    {
      "shelterId": "shl-koyambedu",
      "name": "Koyambedu Night Shelter",
      "city": "Delhi",
      "lat": 28.6304,
      "lng": 77.2177,
      "neededQty": 20,
      "inTransitQty": 0,
      "deliveredQty": 0,
      "urgency": "NORMAL",
      "updatedAt": "2026-12-17T10:00:00Z"
    }
  ]
}
```

---

## 2. `POST /intake/parse`
- **Caller:** Collection Hub / Coordinator
- **Behavior:** Deterministic regex/keyword parser primary engine + optional `amazon.nova-micro-v1:0` (`us-east-1`) in `try/except ClientError`.
- **Request:**
```json
{
  "text": "Anna Nagar hub has 14 wool blankets & 5 kids jackets ready before 9pm, urgent need near Koyambedu night shelter"
}
```
- **Response (`200 OK`):**
```json
{
  "engine": "deterministic-regex",
  "rawText": "Anna Nagar hub has 14 wool blankets & 5 kids jackets ready before 9pm, urgent need near Koyambedu night shelter",
  "items": [
    { "itemType": "blanket", "qty": 14 },
    { "itemType": "jacket", "qty": 5 }
  ],
  "urgency": "SURGE"
}
```

---

## 3. `POST /bundles`
- **Caller:** Collection Hub (`X-Role: CollectionHub`)
- **Behavior:** Creates `HUB#<hubId>` / `BUNDLE#<bundleId>` with `version = 1`, `status = "AVAILABLE"`.
- **Request:**
```json
{
  "hubId": "hub-anna-nagar",
  "city": "Delhi",
  "itemType": "blanket",
  "qtyTotal": 10
}
```
- **Response (`201 Created`):**
```json
{
  "bundleId": "bnd-101",
  "hubId": "hub-anna-nagar",
  "itemType": "blanket",
  "qtyTotal": 10,
  "qtyAvailable": 10,
  "status": "AVAILABLE",
  "version": 1,
  "updatedAt": "2026-12-17T10:05:00Z"
}
```

---

## 4. `POST /claims`
- **Caller:** Volunteer (`X-Role: Volunteer`, `X-Volunteer-Id: <volunteerId>`)
- **Behavior:** Cedar `ClaimBundle` check -> DynamoDB `TransactWriteItems` (Update Bundle + Put Claim + Update Shelter) with `ClientRequestToken`.
- **Request:**
```json
{
  "volunteerId": "vol-1",
  "hubId": "hub-anna-nagar",
  "bundleId": "bnd-101",
  "shelterId": "shl-koyambedu",
  "qty": 1,
  "expectedVersion": 1,
  "clientRequestToken": "req-uuid-1234"
}
```
- **Response (`200 OK`):**
```json
{
  "claimId": "clm-001",
  "status": "CLAIMED",
  "bundleId": "bnd-101",
  "qty": 1,
  "leaseExpiresAt": 1797502020,
  "remainingAvailable": 9
}
```
- **Response (`409 Conflict` — Race Condition / ConditionalCheckFailed):**
```json
{
  "error": "CONFLICT",
  "message": "Bundle claimed 12ms ago by another volunteer",
  "alternateBundle": {
    "bundleId": "bnd-102",
    "hubId": "hub-rohini",
    "qtyAvailable": 5,
    "status": "AVAILABLE",
    "version": 1
  }
}
```

---

## 5. `PATCH /claims/{id}/status`
- **Caller:** Owning Volunteer (`X-Role: Volunteer`, `X-Volunteer-Id: <volunteerId>`)
- **Behavior:** Cedar `MarkPickedUp` / `MarkDelivered` ownership check -> transitions `CLAIMED -> PICKED_UP -> DELIVERED` (updates shelter `deliveredQty` and `inTransitQty`).
- **Request:**
```json
{
  "status": "DELIVERED"
}
```
- **Response (`200 OK`):**
```json
{
  "claimId": "clm-001",
  "status": "DELIVERED",
  "shelterId": "shl-koyambedu",
  "updatedAt": "2026-12-17T10:30:00Z"
}
```

---

## 6. `PATCH /shelters/{id}/urgency`
- **Caller:** Shelter Coordinator (`X-Role: ShelterCoordinator`)
- **Behavior:** Cedar `UpdateShelterUrgency` check -> updates `urgency` (`NORMAL | SURGE | FULFILLED`) -> triggers DynamoDB Streams -> EventBridge -> SNS mid-route reroute alert to `IN_TRANSIT` volunteers.
- **Request:**
```json
{
  "urgency": "SURGE",
  "neededQtyDelta": 20
}
```
- **Response (`200 OK`):**
```json
{
  "shelterId": "shl-koyambedu",
  "urgency": "SURGE",
  "neededQty": 40,
  "rerouteTriggered": true,
  "updatedAt": "2026-12-17T10:35:00Z"
}
```
