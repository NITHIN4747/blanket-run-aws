import json

from handlers.intake_parse import deterministic_parse, lambda_handler


def test_deterministic_parse_extracts_items_and_urgency():
    text = "Anna Nagar hub has 14 wool blankets & 5 kids jackets ready before 9pm, urgent need"
    result = deterministic_parse(text)
    assert result["engine"] == "deterministic-regex"
    assert result["urgency"] == "SURGE"
    assert {"itemType": "blanket", "qty": 14} in result["items"]
    assert {"itemType": "jacket", "qty": 5} in result["items"]


def test_intake_lambda_returns_200_on_valid_text():
    event = {"body": json.dumps({"text": "10 blankets available at Rohini hub"})}
    resp = lambda_handler(event, None)
    assert resp["statusCode"] == 200
    body = json.loads(resp["body"])
    assert body["items"] == [{"itemType": "blanket", "qty": 10}]
    assert body["urgency"] == "NORMAL"


def test_intake_lambda_returns_400_on_empty_text():
    event = {"body": json.dumps({"text": "   "})}
    resp = lambda_handler(event, None)
    assert resp["statusCode"] == 400
