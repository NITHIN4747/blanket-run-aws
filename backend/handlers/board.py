import json


def lambda_handler(event, context):
    """GET /board?city=<city> — Stub for live relief board query."""
    city = (event.get("queryStringParameters") or {}).get("city", "Delhi")
    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({
            "city": city,
            "hubs": [],
            "bundles": [],
            "shelters": [],
            "note": "Stub — implement GSI1 query in backend/handlers/board.py",
        }),
    }
