import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

from botocore.exceptions import ClientError
from handlers.board import lambda_handler as board_handler
from handlers.bundles import lambda_handler as bundles_handler


def _make_mock_dynamodb(table_mock: MagicMock) -> MagicMock:
    resource = MagicMock()
    resource.Table.return_value = table_mock
    return resource


def test_board_returns_grouped_entities_with_default_city():
    table = MagicMock()
    table.query.return_value = {
        "Items": [
            {
                "PK": "HUB#hub-anna-nagar",
                "SK": "META",
                "name": "Anna Nagar Hub",
                "city": "Delhi",
                "lat": Decimal("28.6139"),
                "lng": Decimal("77.2090"),
                "openUntil": "21:00",
                "contact": "+91-90000-00001",
            },
            {
                "PK": "HUB#hub-anna-nagar",
                "SK": "BUNDLE#bnd-001",
                "itemType": "blanket",
                "qtyTotal": Decimal(14),
                "qtyAvailable": Decimal(14),
                "status": "AVAILABLE",
                "version": Decimal(1),
                "updatedAt": "2026-12-17T10:00:00Z",
            },
            {
                "PK": "SHELTER#shl-koyambedu",
                "SK": "META",
                "name": "Koyambedu Night Shelter",
                "city": "Delhi",
                "lat": Decimal("28.6304"),
                "lng": Decimal("77.2177"),
                "neededQty": Decimal(20),
                "inTransitQty": Decimal(0),
                "deliveredQty": Decimal(0),
                "urgency": "NORMAL",
                "updatedAt": "2026-12-17T10:00:00Z",
            },
        ]
    }

    with patch("handlers.board.get_dynamodb_resource", return_value=_make_mock_dynamodb(table)):
        resp = board_handler({"queryStringParameters": None}, None)

    assert resp["statusCode"] == 200
    body = json.loads(resp["body"])
    assert body["city"] == "Delhi"
    assert body["updatedAt"].endswith("Z")
    assert len(body["hubs"]) == 1
    assert body["hubs"][0]["hubId"] == "hub-anna-nagar"
    assert body["hubs"][0]["lat"] == 28.6139
    assert len(body["bundles"]) == 1
    assert body["bundles"][0]["bundleId"] == "bnd-001"
    assert body["bundles"][0]["qtyTotal"] == 14
    assert len(body["shelters"]) == 1
    assert body["shelters"][0]["shelterId"] == "shl-koyambedu"
    assert body["shelters"][0]["neededQty"] == 20


def test_board_handles_pagination_and_custom_city():
    table = MagicMock()
    table.query.side_effect = [
        {
            "Items": [
                {
                    "PK": "HUB#hub-jaipur-1",
                    "SK": "META",
                    "name": "Jaipur Hub",
                    "city": "Jaipur",
                    "lat": Decimal("26.9124"),
                    "lng": Decimal("75.7873"),
                    "openUntil": "22:00",
                    "contact": "+91-90000-00002",
                }
            ],
            "LastEvaluatedKey": {"PK": "HUB#hub-jaipur-1", "SK": "META"},
        },
        {
            "Items": [
                {
                    "PK": "SHELTER#shl-jaipur-1",
                    "SK": "META",
                    "name": "Sindhi Camp Shelter",
                    "city": "Jaipur",
                    "lat": Decimal("26.9220"),
                    "lng": Decimal("75.7990"),
                    "neededQty": Decimal(15),
                    "inTransitQty": Decimal(0),
                    "deliveredQty": Decimal(0),
                    "urgency": "SURGE",
                    "updatedAt": "2026-12-17T10:05:00Z",
                }
            ]
        },
    ]

    with patch("handlers.board.get_dynamodb_resource", return_value=_make_mock_dynamodb(table)):
        resp = board_handler({"queryStringParameters": {"city": "Jaipur"}}, None)

    assert resp["statusCode"] == 200
    body = json.loads(resp["body"])
    assert body["city"] == "Jaipur"
    assert len(body["hubs"]) == 1
    assert len(body["shelters"]) == 1
    assert table.query.call_count == 2


def test_board_returns_500_on_dynamodb_error():
    table = MagicMock()
    table.query.side_effect = ClientError(
        {"Error": {"Code": "InternalServerError", "Message": "boom"}},
        "Query",
    )

    with patch("handlers.board.get_dynamodb_resource", return_value=_make_mock_dynamodb(table)):
        resp = board_handler({"queryStringParameters": {"city": "Delhi"}}, None)

    assert resp["statusCode"] == 500


def test_create_bundle_requires_collection_hub_role():
    event = {
        "headers": {"X-Role": "Volunteer"},
        "body": json.dumps({
            "hubId": "hub-anna-nagar",
            "city": "Delhi",
            "itemType": "blanket",
            "qtyTotal": 10,
        }),
    }
    resp = bundles_handler(event, None)
    assert resp["statusCode"] == 403


def test_create_bundle_validates_payload():
    event = {
        "headers": {"x-role": "CollectionHub"},
        "body": json.dumps({
            "hubId": "hub-anna-nagar",
            "city": "Delhi",
            "itemType": "invalid-item",
            "qtyTotal": 0,
        }),
    }
    resp = bundles_handler(event, None)
    assert resp["statusCode"] == 400


def test_create_bundle_returns_201_and_writes_gsi1_keys():
    table = MagicMock()
    event = {
        "headers": {"x-role": "CollectionHub"},
        "body": json.dumps({
            "hubId": "hub-anna-nagar",
            "city": "Delhi",
            "itemType": "blanket",
            "qtyTotal": 10,
        }),
    }

    with patch("handlers.bundles.get_dynamodb_resource", return_value=_make_mock_dynamodb(table)):
        resp = bundles_handler(event, None)

    assert resp["statusCode"] == 201
    body = json.loads(resp["body"])
    assert body["bundleId"].startswith("bnd-")
    assert body["hubId"] == "hub-anna-nagar"
    assert body["itemType"] == "blanket"
    assert body["qtyTotal"] == 10
    assert body["qtyAvailable"] == 10
    assert body["status"] == "AVAILABLE"
    assert body["version"] == 1
    assert body["updatedAt"].endswith("Z")

    table.put_item.assert_called_once()
    put_kwargs = table.put_item.call_args.kwargs
    item = put_kwargs["Item"]
    assert item["PK"] == "HUB#hub-anna-nagar"
    assert item["SK"] == f"BUNDLE#{body['bundleId']}"
    assert item["GSI1PK"] == "CITY#Delhi"
    assert item["GSI1SK"] == f"STATUS#AVAILABLE#{body['updatedAt']}"
