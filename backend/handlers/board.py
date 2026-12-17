from datetime import UTC, datetime
from typing import Any

from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError
from shared.db import get_dynamodb_resource, get_table_name
from shared.response import json_response


def _format_hub(item: dict[str, Any], default_city: str) -> dict[str, Any]:
    return {
        "hubId": item.get("hubId") or item["PK"].removeprefix("HUB#"),
        "name": item.get("name", ""),
        "city": item.get("city", default_city),
        "lat": item.get("lat", 0.0),
        "lng": item.get("lng", 0.0),
        "openUntil": item.get("openUntil", ""),
        "contact": item.get("contact", ""),
    }


def _format_bundle(item: dict[str, Any]) -> dict[str, Any]:
    return {
        "bundleId": item.get("bundleId") or item["SK"].removeprefix("BUNDLE#"),
        "hubId": item.get("hubId") or item["PK"].removeprefix("HUB#"),
        "itemType": item.get("itemType", ""),
        "qtyTotal": item.get("qtyTotal", 0),
        "qtyAvailable": item.get("qtyAvailable", 0),
        "status": item.get("status", ""),
        "version": item.get("version", 1),
        "updatedAt": item.get("updatedAt", ""),
    }


def _format_shelter(item: dict[str, Any], default_city: str) -> dict[str, Any]:
    return {
        "shelterId": item.get("shelterId") or item["PK"].removeprefix("SHELTER#"),
        "name": item.get("name", ""),
        "city": item.get("city", default_city),
        "lat": item.get("lat", 0.0),
        "lng": item.get("lng", 0.0),
        "neededQty": item.get("neededQty", 0),
        "inTransitQty": item.get("inTransitQty", 0),
        "deliveredQty": item.get("deliveredQty", 0),
        "urgency": item.get("urgency", "NORMAL"),
        "updatedAt": item.get("updatedAt", ""),
    }


def lambda_handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """GET /board?city=<city> — Query GSI1 for live hubs, bundles, and shelters."""
    params = event.get("queryStringParameters") or {}
    city = (params.get("city") or "Delhi").strip() or "Delhi"

    dynamodb = get_dynamodb_resource()
    table = dynamodb.Table(get_table_name())

    items: list[dict[str, Any]] = []
    query_kwargs: dict[str, Any] = {
        "IndexName": "GSI1",
        "KeyConditionExpression": Key("GSI1PK").eq(f"CITY#{city}"),
    }

    try:
        while True:
            resp = table.query(**query_kwargs)
            items.extend(resp.get("Items", []))
            last_key = resp.get("LastEvaluatedKey")
            if not last_key:
                break
            query_kwargs["ExclusiveStartKey"] = last_key
    except ClientError as exc:
        return json_response(
            500,
            {"error": "INTERNAL_ERROR", "message": str(exc)},
        )

    hubs: list[dict[str, Any]] = []
    bundles: list[dict[str, Any]] = []
    shelters: list[dict[str, Any]] = []

    for item in items:
        pk = item.get("PK", "")
        sk = item.get("SK", "")
        if pk.startswith("HUB#") and sk == "META":
            hubs.append(_format_hub(item, city))
        elif pk.startswith("HUB#") and sk.startswith("BUNDLE#"):
            bundles.append(_format_bundle(item))
        elif pk.startswith("SHELTER#") and sk == "META":
            shelters.append(_format_shelter(item, city))

    updated_at = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    return json_response(
        200,
        {
            "city": city,
            "updatedAt": updated_at,
            "hubs": hubs,
            "bundles": bundles,
            "shelters": shelters,
        },
    )
