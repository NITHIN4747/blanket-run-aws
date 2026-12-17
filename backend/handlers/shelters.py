import json


def lambda_handler(event, context):
    """PATCH /shelters/{id}/urgency — Stub for shelter urgency updates."""
    return {
        "statusCode": 501,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"error": "Not implemented yet — Cedar + DynamoDB Streams trigger"}),
    }
