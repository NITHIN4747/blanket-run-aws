import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

from botocore.exceptions import ClientError
from handlers.claims import lambda_handler as claims_handler


def _post_event(body: dict, role: str = "Volunteer", volunteer_id: str = "vol-1") -> dict:
    return {
        "requestContext": {"http": {"method": "POST"}},
        "headers": {"x-role": role, "x-volunteer-id": volunteer_id},
        "body": json.dumps(body),
    }


def _patch_event(
    claim_id: str,
    status: str,
    role: str = "Volunteer",
    volunteer_id: str = "vol-1",
) -> dict:
    return {
        "requestContext": {"http": {"method": "PATCH"}},
        "pathParameters": {"id": claim_id},
        "headers": {"x-role": role, "x-volunteer-id": volunteer_id},
        "body": json.dumps({"status": status}),
    }


def _claim_payload() -> dict:
    return {
        "volunteerId": "vol-1",
        "hubId": "hub-anna-nagar",
        "bundleId": "bnd-101",
        "shelterId": "shl-koyambedu",
        "qty": 1,
        "expectedVersion": 1,
        "clientRequestToken": "req-uuid-1234",
    }


def test_post_claim_denied_by_cedar_for_non_volunteer():
    table = MagicMock()
    table.get_item.return_value = {
        "Item": {
            "PK": "HUB#hub-anna-nagar",
            "SK": "BUNDLE#bnd-101",
            "city": "Delhi",
            "qtyAvailable": Decimal(10),
            "status": "AVAILABLE",
        }
    }
    resource = MagicMock()
    resource.Table.return_value = table

    with patch("handlers.claims.get_dynamodb_resource", return_value=resource):
        resp = claims_handler(_post_event(_claim_payload(), role="CollectionHub"), None)

    assert resp["statusCode"] == 403


def test_post_claim_returns_200_and_executes_transact_write():
    table = MagicMock()
    table.get_item.return_value = {
        "Item": {
            "PK": "HUB#hub-anna-nagar",
            "SK": "BUNDLE#bnd-101",
            "city": "Delhi",
            "qtyAvailable": Decimal(10),
            "status": "AVAILABLE",
        }
    }
    resource = MagicMock()
    resource.Table.return_value = table
    client = MagicMock()

    with (
        patch("handlers.claims.get_dynamodb_resource", return_value=resource),
        patch("handlers.claims.get_dynamodb_client", return_value=client),
    ):
        resp = claims_handler(_post_event(_claim_payload()), None)

    assert resp["statusCode"] == 200
    body = json.loads(resp["body"])
    assert body["claimId"].startswith("clm-")
    assert body["status"] == "CLAIMED"
    assert body["bundleId"] == "bnd-101"
    assert body["qty"] == 1
    assert body["remainingAvailable"] == 9
    assert isinstance(body["leaseExpiresAt"], int)

    client.transact_write_items.assert_called_once()
    call_kwargs = client.transact_write_items.call_args.kwargs
    assert call_kwargs["ClientRequestToken"] == "req-uuid-1234"
    assert len(call_kwargs["TransactItems"]) == 3


def test_post_claim_returns_409_with_alternate_bundle_on_conflict():
    table = MagicMock()
    table.get_item.return_value = {
        "Item": {
            "PK": "HUB#hub-anna-nagar",
            "SK": "BUNDLE#bnd-101",
            "city": "Delhi",
            "qtyAvailable": Decimal(1),
            "status": "AVAILABLE",
        }
    }
    table.query.return_value = {
        "Items": [
            {
                "PK": "HUB#hub-rohini",
                "SK": "BUNDLE#bnd-102",
                "hubId": "hub-rohini",
                "bundleId": "bnd-102",
                "qtyAvailable": Decimal(5),
                "status": "AVAILABLE",
                "version": Decimal(1),
            }
        ]
    }
    resource = MagicMock()
    resource.Table.return_value = table
    client = MagicMock()
    client.transact_write_items.side_effect = ClientError(
        {"Error": {"Code": "TransactionCanceledException", "Message": "ConditionalCheckFailed"}},
        "TransactWriteItems",
    )

    with (
        patch("handlers.claims.get_dynamodb_resource", return_value=resource),
        patch("handlers.claims.get_dynamodb_client", return_value=client),
    ):
        resp = claims_handler(_post_event(_claim_payload()), None)

    assert resp["statusCode"] == 409
    body = json.loads(resp["body"])
    assert body["error"] == "CONFLICT"
    assert body["alternateBundle"] == {
        "bundleId": "bnd-102",
        "hubId": "hub-rohini",
        "qtyAvailable": 5,
        "status": "AVAILABLE",
        "version": 1,
    }


def test_patch_claim_status_enforces_cedar_ownership():
    table = MagicMock()
    table.get_item.return_value = {
        "Item": {
            "PK": "CLAIM#clm-001",
            "SK": "META",
            "volunteerId": "vol-1",
            "shelterId": "shl-koyambedu",
            "qty": Decimal(1),
            "status": "CLAIMED",
        }
    }
    resource = MagicMock()
    resource.Table.return_value = table

    with patch("handlers.claims.get_dynamodb_resource", return_value=resource):
        resp = claims_handler(
            _patch_event("clm-001", "PICKED_UP", volunteer_id="vol-other"),
            None,
        )

    assert resp["statusCode"] == 403


def test_patch_claim_status_picked_up_and_delivered():
    table = MagicMock()
    table.get_item.return_value = {
        "Item": {
            "PK": "CLAIM#clm-001",
            "SK": "META",
            "volunteerId": "vol-1",
            "shelterId": "shl-koyambedu",
            "qty": Decimal(2),
            "status": "CLAIMED",
        }
    }
    resource = MagicMock()
    resource.Table.return_value = table

    with patch("handlers.claims.get_dynamodb_resource", return_value=resource):
        resp_pickup = claims_handler(_patch_event("clm-001", "PICKED_UP"), None)

    assert resp_pickup["statusCode"] == 200
    assert json.loads(resp_pickup["body"])["status"] == "PICKED_UP"
    table.update_item.assert_called_once()

    table.get_item.return_value = {
        "Item": {
            "PK": "CLAIM#clm-001",
            "SK": "META",
            "volunteerId": "vol-1",
            "shelterId": "shl-koyambedu",
            "qty": Decimal(2),
            "status": "PICKED_UP",
        }
    }
    client = MagicMock()
    with (
        patch("handlers.claims.get_dynamodb_resource", return_value=resource),
        patch("handlers.claims.get_dynamodb_client", return_value=client),
    ):
        resp_deliver = claims_handler(_patch_event("clm-001", "DELIVERED"), None)

    assert resp_deliver["statusCode"] == 200
    body = json.loads(resp_deliver["body"])
    assert body["status"] == "DELIVERED"
    assert body["shelterId"] == "shl-koyambedu"
    client.transact_write_items.assert_called_once()
