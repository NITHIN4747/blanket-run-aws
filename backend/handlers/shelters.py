import json
from datetime import UTC, datetime
from typing import Any

from botocore.exceptions import ClientError
from pydantic import ValidationError
from shared.authz import authorize
from shared.db import get_dynamodb_resource, get_table_name
from shared.models import UpdateShelterUrgencyRequest
from shared.response import json_response


def _get_header(headers: dict[str, Any] | None, name: str) -> str:
    if not headers:
        return ""
    target = name.lower()
    for key, value in headers.items():
        if key.lower() == target:
            return str(value)
    return ""


def _extract_shelter_id(event: dict[str, Any]) -> str:
    path_params = event.get("pathParameters") or {}
    if path_params.get("id"):
        return str(path_params["id"])
    raw_path = str(event.get("rawPath") or event.get("path") or "")
    parts = [p for p in raw_path.split("/") if p]
    if len(parts) >= 3 and parts[-3] == "shelters" and parts[-1] == "urgency":
        return parts[-2]
    return ""


def lambda_handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """PATCH /shelters/{id}/urgency — Update shelter urgency and trigger Streams reroute."""
    shelter_id = _extract_shelter_id(event)
    if not shelter_id:
        return json_response(
            400, {"error": "BAD_REQUEST", "message": "Shelter id is required"}
        )

    headers = event.get("headers")
    role = _get_header(headers, "X-Role")
    principal_id = _get_header(headers, "X-Coordinator-Id") or "coordinator-1"

    try:
        raw_body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return json_response(
            400, {"error": "BAD_REQUEST", "message": "Invalid JSON body"}
        )

    try:
        req = UpdateShelterUrgencyRequest.model_validate(raw_body)
    except ValidationError as exc:
        return json_response(
            400, {"error": "VALIDATION_ERROR", "message": str(exc)}
        )

    if not authorize(
        role=role,
        principal_id=principal_id,
        action="UpdateShelterUrgency",
        resource_type="Shelter",
        resource_id=shelter_id,
    ):
        return json_response(
            403,
            {"error": "FORBIDDEN", "message": "X-Role: ShelterCoordinator is required"},
        )

    updated_at = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    table = get_dynamodb_resource().Table(get_table_name())

    try:
        resp = table.update_item(
            Key={"PK": f"SHELTER#{shelter_id}", "SK": "META"},
            UpdateExpression=(
                "SET urgency = :urgency, "
                "neededQty = if_not_exists(neededQty, :zero) + :delta, "
                "updatedAt = :updatedAt, "
                "GSI1SK = :gsi1sk"
            ),
            ConditionExpression="attribute_exists(PK)",
            ExpressionAttributeValues={
                ":urgency": req.urgency,
                ":zero": 0,
                ":delta": req.neededQtyDelta,
                ":updatedAt": updated_at,
                ":gsi1sk": f"SHELTER#{req.urgency}#{updated_at}",
            },
            ReturnValues="ALL_NEW",
        )
    except ClientError as exc:
        if exc.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException":
            return json_response(
                404, {"error": "NOT_FOUND", "message": "Shelter not found"}
            )
        return json_response(
            500, {"error": "INTERNAL_ERROR", "message": str(exc)}
        )

    attrs = resp.get("Attributes") or {}
    return json_response(
        200,
        {
            "shelterId": shelter_id,
            "urgency": req.urgency,
            "neededQty": attrs.get("neededQty", req.neededQtyDelta),
            "rerouteTriggered": True,
            "updatedAt": updated_at,
        },
    )
