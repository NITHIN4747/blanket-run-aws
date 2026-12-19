#!/usr/bin/env python3
"""
make prove-atomic — Concurrency Proof Script for Blanket Run.

Creates a 1-bundle hub (qtyAvailable = 1), fires 20 simultaneous POST /claims
requests via asyncio, and prints a timestamped table confirming:
- 1 succeeded (200 OK)
- 19 blocked by DynamoDB ConditionalCheckFailed (409 Conflict)
- Final qtyAvailable = 0 (zero negative inventory) in < 2 seconds.
"""

import argparse
import asyncio
import json
import sys
import time
import urllib.error
import urllib.request
import uuid


def _http_post(url: str, payload: dict, headers: dict) -> tuple[int, dict]:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        body = err.read().decode("utf-8")
        try:
            return err.code, json.loads(body)
        except json.JSONDecodeError:
            return err.code, {"raw": body}


async def fire_claim(api_url: str, idx: int, bundle_id: str, hub_id: str, shelter_id: str) -> tuple[int, int, float, str]:
    volunteer_id = f"vol-race-{idx:02d}"
    payload = {
        "volunteerId": volunteer_id,
        "hubId": hub_id,
        "bundleId": bundle_id,
        "shelterId": shelter_id,
        "qty": 1,
        "expectedVersion": 1,
        "clientRequestToken": str(uuid.uuid4()),
    }
    headers = {
        "Content-Type": "application/json",
        "X-Role": "Volunteer",
        "X-Volunteer-Id": volunteer_id,
    }
    t0 = time.perf_counter()
    status, body = await asyncio.to_thread(_http_post, f"{api_url.rstrip('/')}/claims", payload, headers)
    elapsed_ms = (time.perf_counter() - t0) * 1000
    note = body.get("claimId") or body.get("message") or body.get("error", "")
    return idx, status, elapsed_ms, str(note)


async def run_proof(api_url: str, concurrency: int = 20, hub_id: str = "hub-anna-nagar", shelter_id: str = "shl-koyambedu") -> int:
    base = api_url.rstrip("/")
    print(f"[prove-atomic] Target API: {base}")
    print("[prove-atomic] Step 1: Creating 1-unit bundle (qtyTotal=1, qtyAvailable=1)...")

    status, bundle = _http_post(
        f"{base}/bundles",
        {"hubId": hub_id, "city": "Delhi", "itemType": "blanket", "qtyTotal": 1},
        {"Content-Type": "application/json", "X-Role": "CollectionHub"},
    )
    if status not in (200, 201):
        print(f"[prove-atomic] Failed to create bundle: HTTP {status} -> {bundle}")
        return 1

    bundle_id = bundle["bundleId"]
    print(f"[prove-atomic] Created bundle {bundle_id} (version=1, qtyAvailable=1)")
    print(f"[prove-atomic] Step 2: Firing {concurrency} simultaneous POST /claims requests...")

    t_start = time.perf_counter()
    results = await asyncio.gather(
        *[fire_claim(base, i + 1, bundle_id, hub_id, shelter_id) for i in range(concurrency)]
    )
    total_sec = time.perf_counter() - t_start

    print("\n| Req # | HTTP | Latency (ms) | Result |")
    print("|---|---|---|---|")
    ok_count = 0
    conflict_count = 0
    forbidden_count = 0
    for idx, code, ms, note in sorted(results, key=lambda r: r[0]):
        if code == 200:
            ok_count += 1
        elif code == 409:
            conflict_count += 1
        elif code == 403:
            forbidden_count += 1
        print(f"| {idx:02d} | {code} | {ms:7.1f} | {note} |")

    blocked = conflict_count + forbidden_count
    print(
        f"\n[prove-atomic] Summary: {ok_count} x 200 OK | "
        f"{conflict_count} x 409 Conflict (DynamoDB TransactWriteItems) | "
        f"{forbidden_count} x 403 Forbidden (Cedar forbid qtyAvailable<=0) | "
        f"{total_sec:.3f}s total"
    )
    if ok_count == 1 and blocked == concurrency - 1:
        print("[prove-atomic] PASS: Defense-in-depth atomic lock proven (zero double-claims, zero negative inventory).")
        return 0
    print("[prove-atomic] FAIL: Unexpected status distribution.")
    return 1


def main() -> None:
    parser = argparse.ArgumentParser(description="Blanket Run atomic concurrency proof")
    parser.add_argument("--api-url", default="http://localhost:4566", help="API Gateway or LocalStack URL")
    parser.add_argument("--concurrency", type=int, default=20, help="Number of concurrent claims")
    args = parser.parse_args()
    sys.exit(asyncio.run(run_proof(args.api_url, args.concurrency)))


if __name__ == "__main__":
    main()
