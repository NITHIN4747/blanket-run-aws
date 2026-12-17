#!/usr/bin/env python3
"""
Seed realistic Indian winter relief hubs, bundles, and night shelters into BlanketRunTable.
Idempotent: safe to re-run against us-east-1 or LocalStack/MiniStack (AWS_ENDPOINT_URL).
"""

import os
from datetime import datetime, timezone

import boto3


def get_table():
    endpoint_url = os.environ.get("AWS_ENDPOINT_URL")
    region = os.environ.get("AWS_REGION", "us-east-1")
    table_name = os.environ.get("TABLE_NAME", "BlanketRunTable")
    kwargs = {"region_name": region}
    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url
    return boto3.resource("dynamodb", **kwargs).Table(table_name)


def seed() -> None:
    table = get_table()
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    items = [
        # Collection Hubs
        {
            "PK": "HUB#hub-anna-nagar",
            "SK": "META",
            "GSI1PK": "CITY#Delhi",
            "GSI1SK": "HUB#hub-anna-nagar",
            "name": "Connaught Place Relief Hub",
            "city": "Delhi",
            "lat": "28.6315",
            "lng": "77.2167",
            "openUntil": "22:00",
            "contact": "+91-98100-11001",
        },
        {
            "PK": "HUB#hub-rohini",
            "SK": "META",
            "GSI1PK": "CITY#Delhi",
            "GSI1SK": "HUB#hub-rohini",
            "name": "Rohini Sector-7 Hub",
            "city": "Delhi",
            "lat": "28.7041",
            "lng": "77.1025",
            "openUntil": "21:30",
            "contact": "+91-98100-11002",
        },
        # Donation Bundles
        {
            "PK": "HUB#hub-anna-nagar",
            "SK": "BUNDLE#bnd-001",
            "GSI1PK": "CITY#Delhi",
            "GSI1SK": f"STATUS#AVAILABLE#{now}",
            "itemType": "blanket",
            "qtyTotal": 14,
            "qtyAvailable": 14,
            "status": "AVAILABLE",
            "version": 1,
            "updatedAt": now,
        },
        {
            "PK": "HUB#hub-rohini",
            "SK": "BUNDLE#bnd-002",
            "GSI1PK": "CITY#Delhi",
            "GSI1SK": f"STATUS#AVAILABLE#{now}",
            "itemType": "jacket",
            "qtyTotal": 10,
            "qtyAvailable": 10,
            "status": "AVAILABLE",
            "version": 1,
            "updatedAt": now,
        },
        # Night Shelters
        {
            "PK": "SHELTER#shl-koyambedu",
            "SK": "META",
            "GSI1PK": "CITY#Delhi",
            "GSI1SK": f"SHELTER#NORMAL#{now}",
            "name": "Kashmere Gate Night Shelter",
            "city": "Delhi",
            "lat": "28.6675",
            "lng": "77.2282",
            "neededQty": 20,
            "inTransitQty": 0,
            "deliveredQty": 0,
            "urgency": "NORMAL",
            "updatedAt": now,
        },
        {
            "PK": "SHELTER#shl-anand-vihar",
            "SK": "META",
            "GSI1PK": "CITY#Delhi",
            "GSI1SK": f"SHELTER#SURGE#{now}",
            "name": "Anand Vihar Rain Basera",
            "city": "Delhi",
            "lat": "28.6469",
            "lng": "77.3160",
            "neededQty": 35,
            "inTransitQty": 0,
            "deliveredQty": 0,
            "urgency": "SURGE",
            "updatedAt": now,
        },
    ]

    for item in items:
        table.put_item(Item=item)

    print(f"Seeded {len(items)} items into {table.table_name}.")


if __name__ == "__main__":
    seed()
