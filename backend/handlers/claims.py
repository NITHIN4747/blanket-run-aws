import json


def lambda_handler(event, context):
    """POST /claims and PATCH /claims/{id}/status — Stub for atomic claims & status transitions."""
    return {
        "statusCode": 501,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"error": "Not implemented yet — Cedar + TransactWriteItems"}),
    }
