import json


def lambda_handler(event, context):
    """POST /bundles — Stub for creating a donation bundle (version=1, status=AVAILABLE)."""
    return {
        "statusCode": 501,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"error": "Not implemented yet — Raghul's backend scope"}),
    }
