import hashlib
import json
import os
from datetime import UTC, datetime
from typing import Any

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError
from pydantic import ValidationError
from shared.authz import authorize
from shared.db import get_dynamodb_client, get_dynamodb_resource, get_table_name
from shared.models import CreateClaimRequest, UpdateClaimStatusRequest
from shared.response import json_response


def _get_header(headers: dict[str, Any] | None, name: str) -> str:
    if not headers:
        return ""
    target = name.lower()
    for key, value in headers.items():
        if key.lower() == target:
            return str(value)
    return ""


def _parse_body(event: dict[str, Any]) -> dict[str, Any] | None:
    try:
        return json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return None


def _find_alternate_bundle(
    table: Any, city: str, excluded_bundle_id: str, min_qty: int
) -> dict[str, Any] | None:
    resp = table.query(
        IndexName="GSI1",
        KeyConditionExpression=(
            Key("GSI1PK").eq(f"CITY#{city}")
            & Key("GSI1SK").begins_with("STATUS#AVAILABLE#")
        ),
    )
    for item in resp.get("Items", []):
        pk = item.get("PK", "")
        sk = item.get("SK", "")
        if not (pk.startswith("HUB#") and sk.startswith("BUNDLE#")):
            continue
        bundle_id = item.get("bundleId") or sk.removeprefix("BUNDLE#")
        qty_available = int(item.get("qtyAvailable", 0))
        if bundle_id == excluded_bundle_id or qty_available < min_qty:
            continue
        return {
            "bundleId": bundle_id,
            "hubId": item.get("hubId") or pk.removeprefix("HUB#"),
            "qtyAvailable": qty_available,
            "status": item.get("status", "AVAILABLE"),
            "version": int(item.get("version", 1)),
        }
    return None


def _handle_create_claim(event: dict[str, Any]) -> dict[str, Any]:
    headers = event.get("headers")
    role = _get_header(headers, "X-Role")
    volunteer_header = _get_header(headers, "X-Volunteer-Id")

    raw_body = _parse_body(event)
    if raw_body is None:
        return json_response(
            400, {"error": "BAD_REQUEST", "message": "Invalid JSON body"}
        )

    try:
        req = CreateClaimRequest.model_validate(raw_body)
    except ValidationError as exc:
        return json_response(
            400, {"error": "VALIDATION_ERROR", "message": str(exc)}
        )

    principal_id = volunteer_header or req.volunteerId
    if volunteer_header and volunteer_header != req.volunteerId:
        return json_response(
            403,
            {"error": "FORBIDDEN", "message": "X-Volunteer-Id does not match volunteerId"},
        )

    table_name = get_table_name()
    table = get_dynamodb_resource().Table(table_name)
    bundle_resp = table.get_item(
        Key={"PK": f"HUB#{req.hubId}", "SK": f"BUNDLE#{req.bundleId}"}
    )
    bundle_item = bundle_resp.get("Item")
    if not bundle_item:
        if not authorize(
            role=role,
            principal_id=principal_id,
            action="ClaimBundle",
            resource_type="Bundle",
            resource_id=req.bundleId,
            resource_attrs={"status": "MISSING", "qtyAvailable": 0},
        ):
            return json_response(
                403, {"error": "FORBIDDEN", "message": "Not authorized to claim bundle"}
            )
        return json_response(
            404, {"error": "NOT_FOUND", "message": "Bundle not found"}
        )

    bundle_qty = int(bundle_item.get("qtyAvailable", 0))
    bundle_status = str(bundle_item.get("status", ""))
    if not authorize(
        role=role,
        principal_id=principal_id,
        action="ClaimBundle",
        resource_type="Bundle",
        resource_id=req.bundleId,
        resource_attrs={"status": bundle_status, "qtyAvailable": bundle_qty},
    ):
        return json_response(
            403, {"error": "FORBIDDEN", "message": "Not authorized to claim bundle"}
        )

    now_dt = datetime.now(UTC)
    now_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    lease_seconds = int(os.environ.get("CLAIM_LEASE_SECONDS", "2700"))
    lease_expires_at = int(now_dt.timestamp()) + lease_seconds
    claim_id = f"clm-{hashlib.sha256(req.clientRequestToken.encode()).hexdigest()[:8]}"

    remaining_available = bundle_qty - req.qty
    new_bundle_status = "CLAIMED" if remaining_available <= 0 else "AVAILABLE"
    city = str(bundle_item.get("city", "Delhi"))

    client = get_dynamodb_client()
    transact_items = [
        {
            "Update": {
                "TableName": table_name,
                "Key": {
                    "PK": {"S": f"HUB#{req.hubId}"},
                    "SK": {"S": f"BUNDLE#{req.bundleId}"},
                },
                "UpdateExpression": (
                    "SET qtyAvailable = qtyAvailable - :qty, "
                    "version = version + :inc, "
                    "#s = :newStatus, "
                    "updatedAt = :updatedAt, "
                    "GSI1SK = :gsi1sk"
                ),
                "ConditionExpression": (
                    "qtyAvailable >= :qty AND #v = :expectedVersion AND #s = :available"
                ),
                "ExpressionAttributeNames": {"#v": "version", "#s": "status"},
                "ExpressionAttributeValues": {
                    ":qty": {"N": str(req.qty)},
                    ":inc": {"N": "1"},
                    ":newStatus": {"S": new_bundle_status},
                    ":updatedAt": {"S": now_iso},
                    ":gsi1sk": {"S": f"STATUS#{new_bundle_status}#{now_iso}"},
                    ":expectedVersion": {"N": str(req.expectedVersion)},
                    ":available": {"S": "AVAILABLE"},
                },
            }
        },
        {
            "Put": {
                "TableName": table_name,
                "Item": {
                    "PK": {"S": f"CLAIM#{claim_id}"},
                    "SK": {"S": "META"},
                    "claimId": {"S": claim_id},
                    "volunteerId": {"S": req.volunteerId},
                    "hubId": {"S": req.hubId},
                    "bundleId": {"S": req.bundleId},
                    "shelterId": {"S": req.shelterId},
                    "qty": {"N": str(req.qty)},
                    "status": {"S": "CLAIMED"},
                    "leaseExpiresAt": {"N": str(lease_expires_at)},
                    "createdAt": {"S": now_iso},
                    "updatedAt": {"S": now_iso},
                    "GSI1PK": {"S": f"SHELTER#{req.shelterId}"},
                    "GSI1SK": {"S": f"CLAIM#CLAIMED#{now_iso}"},
                },
                "ConditionExpression": "attribute_not_exists(PK)",
            }
        },
        {
            "Update": {
                "TableName": table_name,
                "Key": {
                    "PK": {"S": f"SHELTER#{req.shelterId}"},
                    "SK": {"S": "META"},
                },
                "UpdateExpression": (
                    "SET inTransitQty = if_not_exists(inTransitQty, :zero) + :qty, "
                    "updatedAt = :updatedAt"
                ),
                "ConditionExpression": "urgency <> :fulfilled",
                "ExpressionAttributeValues": {
                    ":qty": {"N": str(req.qty)},
                    ":zero": {"N": "0"},
                    ":updatedAt": {"S": now_iso},
                    ":fulfilled": {"S": "FULFILLED"},
                },
            }
        },
    ]

    try:
        client.transact_write_items(
            TransactItems=transact_items,
            ClientRequestToken=req.clientRequestToken,
        )
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "")
        if code == "TransactionCanceledException":
            alternate = _find_alternate_bundle(table, city, req.bundleId, req.qty)
            return json_response(
                409,
                {
                    "error": "CONFLICT",
                    "message": "Bundle claimed concurrently or shelter already fulfilled",
                    "alternateBundle": alternate,
                },
            )
        return json_response(500, {"error": "INTERNAL_ERROR", "message": str(exc)})

    state_machine_arn = os.environ.get("STATE_MACHINE_ARN")
    if state_machine_arn:
        try:
            sfn = boto3.client("stepfunctions", region_name=os.environ.get("AWS_REGION", "us-east-1"))
            wait_seconds = int(os.environ.get("LEASE_WAIT_SECONDS", "120"))
            sfn.start_execution(
                stateMachineArn=state_machine_arn,
                name=f"lease-{claim_id}",
                input=json.dumps({
                    "claimId": claim_id,
                    "hubId": req.hubId,
                    "bundleId": req.bundleId,
                    "qty": req.qty,
                    "waitSeconds": wait_seconds,
                }),
            )
        except ClientError:
            pass

    return json_response(
        200,
        {
            "claimId": claim_id,
            "status": "CLAIMED",
            "bundleId": req.bundleId,
            "qty": req.qty,
            "leaseExpiresAt": lease_expires_at,
            "remainingAvailable": remaining_available,
        },
    )


def _extract_claim_id(event: dict[str, Any]) -> str:
    path_params = event.get("pathParameters") or {}
    if path_params.get("id"):
        return str(path_params["id"])
    raw_path = str(event.get("rawPath") or event.get("path") or "")
    parts = [p for p in raw_path.split("/") if p]
    if len(parts) >= 3 and parts[-3] == "claims" and parts[-1] == "status":
        return parts[-2]
    return ""


def _handle_update_claim_status(event: dict[str, Any]) -> dict[str, Any]:
    claim_id = _extract_claim_id(event)
    if not claim_id:
        return json_response(
            400, {"error": "BAD_REQUEST", "message": "Claim id is required"}
        )

    headers = event.get("headers")
    role = _get_header(headers, "X-Role")
    volunteer_id = _get_header(headers, "X-Volunteer-Id")

    raw_body = _parse_body(event)
    if raw_body is None:
        return json_response(
            400, {"error": "BAD_REQUEST", "message": "Invalid JSON body"}
        )

    try:
        req = UpdateClaimStatusRequest.model_validate(raw_body)
    except ValidationError as exc:
        return json_response(
            400, {"error": "VALIDATION_ERROR", "message": str(exc)}
        )

    table_name = get_table_name()
    table = get_dynamodb_resource().Table(table_name)
    claim_resp = table.get_item(Key={"PK": f"CLAIM#{claim_id}", "SK": "META"})
    claim_item = claim_resp.get("Item")
    if not claim_item:
        return json_response(404, {"error": "NOT_FOUND", "message": "Claim not found"})

    action = "MarkPickedUp" if req.status == "PICKED_UP" else "MarkDelivered"
    if not authorize(
        role=role,
        principal_id=volunteer_id,
        action=action,
        resource_type="Claim",
        resource_id=claim_id,
        resource_attrs={
            "ownerId": str(claim_item.get("volunteerId", "")),
            "status": str(claim_item.get("status", "")),
        },
    ):
        return json_response(
            403, {"error": "FORBIDDEN", "message": "Not authorized to update claim"}
        )

    expected_from = "CLAIMED" if req.status == "PICKED_UP" else "PICKED_UP"
    now_iso = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    shelter_id = str(claim_item["shelterId"])
    qty = int(claim_item.get("qty", 1))

    try:
        if req.status == "PICKED_UP":
            table.update_item(
                Key={"PK": f"CLAIM#{claim_id}", "SK": "META"},
                UpdateExpression=(
                    "SET #s = :newStatus, updatedAt = :updatedAt, GSI1SK = :gsi1sk"
                ),
                ConditionExpression="#s = :expectedFrom",
                ExpressionAttributeNames={"#s": "status"},
                ExpressionAttributeValues={
                    ":newStatus": "PICKED_UP",
                    ":updatedAt": now_iso,
                    ":gsi1sk": f"CLAIM#PICKED_UP#{now_iso}",
                    ":expectedFrom": expected_from,
                },
            )
        else:
            client = get_dynamodb_client()
            client.transact_write_items(
                TransactItems=[
                    {
                        "Update": {
                            "TableName": table_name,
                            "Key": {
                                "PK": {"S": f"CLAIM#{claim_id}"},
                                "SK": {"S": "META"},
                            },
                            "UpdateExpression": (
                                "SET #s = :newStatus, updatedAt = :updatedAt, GSI1SK = :gsi1sk"
                            ),
                            "ConditionExpression": "#s = :expectedFrom",
                            "ExpressionAttributeNames": {"#s": "status"},
                            "ExpressionAttributeValues": {
                                ":newStatus": {"S": "DELIVERED"},
                                ":updatedAt": {"S": now_iso},
                                ":gsi1sk": {"S": f"CLAIM#DELIVERED#{now_iso}"},
                                ":expectedFrom": {"S": expected_from},
                            },
                        }
                    },
                    {
                        "Update": {
                            "TableName": table_name,
                            "Key": {
                                "PK": {"S": f"SHELTER#{shelter_id}"},
                                "SK": {"S": "META"},
                            },
                            "UpdateExpression": (
                                "SET deliveredQty = if_not_exists(deliveredQty, :zero) + :qty, "
                                "inTransitQty = inTransitQty - :qty, "
                                "updatedAt = :updatedAt"
                            ),
                            "ConditionExpression": "inTransitQty >= :qty",
                            "ExpressionAttributeValues": {
                                ":qty": {"N": str(qty)},
                                ":zero": {"N": "0"},
                                ":updatedAt": {"S": now_iso},
                            },
                        }
                    },
                ]
            )
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "")
        if code in {"ConditionalCheckFailedException", "TransactionCanceledException"}:
            return json_response(
                409,
                {
                    "error": "CONFLICT",
                    "message": f"Invalid claim transition to {req.status}",
                },
            )
        return json_response(500, {"error": "INTERNAL_ERROR", "message": str(exc)})

    return json_response(
        200,
        {
            "claimId": claim_id,
            "status": req.status,
            "shelterId": shelter_id,
            "updatedAt": now_iso,
        },
    )


def lambda_handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Route POST /claims and PATCH /claims/{id}/status."""
    method = (
        ((event.get("requestContext") or {}).get("http") or {}).get("method")
        or event.get("httpMethod", "")
    ).upper()

    if method == "POST":
        return _handle_create_claim(event)
    if method == "PATCH":
        return _handle_update_claim_status(event)
    return json_response(
        405, {"error": "METHOD_NOT_ALLOWED", "message": f"Unsupported method: {method}"}
    )
