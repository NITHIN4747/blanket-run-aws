import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

from botocore.exceptions import ClientError
from handlers.shelters import lambda_handler as shelters_handler


def _patch_shelter_event(
    shelter_id: str,
    body: dict,
    role: str = "ShelterCoordinator",
) -> dict:
    return {
        "requestContext": {"http": {"method": "PATCH"}},
        "pathParameters": {"id": shelter_id},
        "headers": {"x-role": role},
        "body": json.dumps(body),
    }


def test_update_shelter_urgency_returns_200():
    table = MagicMock()
    table.update_item.return_value = {
        "Attributes": {
            "PK": "SHELTER#shl-koyambedu",
            "SK": "META",
            "urgency": "SURGE",
            "neededQty": Decimal(40),
            "updatedAt": "2026-12-19T08:00:00Z",
        }
    }
    resource = MagicMock()
    resource.Table.return_value = table

    with patch("handlers.shelters.get_dynamodb_resource", return_value=resource):
        resp = shelters_handler(
            _patch_shelter_event(
                "shl-koyambedu",
                {"urgency": "SURGE", "neededQtyDelta": 20},
            ),
            None,
        )

    assert resp["statusCode"] == 200
    body = json.loads(resp["body"])
    assert body["shelterId"] == "shl-koyambedu"
    assert body["urgency"] == "SURGE"
    assert body["neededQty"] == 40
    assert body["rerouteTriggered"] is True
    assert body["updatedAt"].endswith("Z")

    call_kwargs = table.update_item.call_args.kwargs
    assert call_kwargs["Key"] == {"PK": "SHELTER#shl-koyambedu", "SK": "META"}
    assert call_kwargs["ExpressionAttributeValues"][":gsi1sk"].startswith("SHELTER#SURGE#")


def test_update_shelter_urgency_returns_403_for_non_coordinator():
    resp = shelters_handler(
        _patch_shelter_event(
            "shl-koyambedu",
            {"urgency": "SURGE", "neededQtyDelta": 20},
            role="Volunteer",
        ),
        None,
    )
    assert resp["statusCode"] == 403


def test_update_shelter_urgency_returns_404_when_shelter_missing():
    table = MagicMock()
    table.update_item.side_effect = ClientError(
        {"Error": {"Code": "ConditionalCheckFailedException", "Message": "Missing"}},
        "UpdateItem",
    )
    resource = MagicMock()
    resource.Table.return_value = table

    with patch("handlers.shelters.get_dynamodb_resource", return_value=resource):
        resp = shelters_handler(
            _patch_shelter_event(
                "shl-missing",
                {"urgency": "FULFILLED", "neededQtyDelta": 0},
            ),
            None,
        )

    assert resp["statusCode"] == 404


def test_update_shelter_urgency_returns_400_on_invalid_payload():
    resp = shelters_handler(
        _patch_shelter_event(
            "shl-koyambedu",
            {"urgency": "INVALID_STATE", "neededQtyDelta": 5},
        ),
        None,
    )
    assert resp["statusCode"] == 400
