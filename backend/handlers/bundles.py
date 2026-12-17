import json
import uuid
from datetime import UTC, datetime
from typing import Any

from botocore.exceptions import ClientError
from pydantic import ValidationError
from shared.db import get_dynamodb_resource, get_table_name
from shared.models import CreateBundleRequest
from shared.response import json_response


def _get_header(headers: dict[str, Any] | None, name: str) -> str:
    if not headers:
        return ""
    target = name.lower()
    for key, value in headers.items():
        if key.lower() == target:
            return str(value)
    return ""


def lambda_handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """POST /bundles — Create a donation bundle (version=1, status=AVAILABLE)."""
    role = _get_header(event.get("headers"), "X-Role")
    if role != "CollectionHub":
        return json_response(
            403,
            {"error": "FORBIDDEN", "message": "X-Role: CollectionHub is required"},
        )

    try:
        raw_body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return json_response(
            400,
            {"error": "BAD_REQUEST", "message": "Invalid JSON body"},
        )

    try:
        req = CreateBundleRequest.model_validate(raw_body)
    except ValidationError as exc:
        return json_response(
            400,
            {"error": "VALIDATION_ERROR", "message": str(exc)},
        )

    bundle_id = f"bnd-{uuid.uuid4().hex[:8]}"
    updated_at = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")

    item = {
        "PK": f"HUB#{req.hubId}",
        "SK": f"BUNDLE#{bundle_id}",
        "bundleId": bundle_id,
        "hubId": req.hubId,
        "city": req.city,
        "itemType": req.itemType,
        "qtyTotal": req.qtyTotal,
        "qtyAvailable": req.qtyTotal,
        "status": "AVAILABLE",
        "version": 1,
        "updatedAt": updated_at,
        "GSI1PK": f"CITY#{req.city}",
        "GSI1SK": f"STATUS#AVAILABLE#{updated_at}",
    }

    dynamodb = get_dynamodb_resource()
    table = dynamodb.Table(get_table_name())

    try:
        table.put_item(
            Item=item,
            ConditionExpression="attribute_not_exists(PK) AND attribute_not_exists(SK)",
        )
    except ClientError as exc:
        return json_response(
            500,
            {"error": "INTERNAL_ERROR", "message": str(exc)},
        )

    return json_response(
        201,
        {
            "bundleId": bundle_id,
            "hubId": req.hubId,
            "itemType": req.itemType,
            "qtyTotal": req.qtyTotal,
            "qtyAvailable": req.qtyTotal,
            "status": "AVAILABLE",
            "version": 1,
            "updatedAt": updated_at,
        },
    )
