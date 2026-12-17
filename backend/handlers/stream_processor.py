import json
import os

import boto3


def _get_events_client():
    endpoint_url = os.environ.get("AWS_ENDPOINT_URL")
    region = os.environ.get("AWS_REGION", "us-east-1")
    kwargs = {"region_name": region}
    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url
    return boto3.client("events", **kwargs)


def lambda_handler(event, context):
    """DynamoDB Streams processor: emits EventBridge events when shelter urgency changes."""
    events_client = _get_events_client()
    entries = []

    for record in event.get("Records", []):
        if record.get("eventName") not in ("INSERT", "MODIFY"):
            continue
        new_img = record.get("dynamodb", {}).get("NewImage", {})
        old_img = record.get("dynamodb", {}).get("OldImage", {})
        pk = new_img.get("PK", {}).get("S", "")
        if not pk.startswith("SHELTER#"):
            continue

        new_urgency = new_img.get("urgency", {}).get("S")
        old_urgency = old_img.get("urgency", {}).get("S")
        if new_urgency and new_urgency != old_urgency:
            shelter_id = pk.removeprefix("SHELTER#")
            entries.append({
                "Source": "blanket-run.shelters",
                "DetailType": "ShelterUrgencyChanged",
                "Detail": json.dumps({
                    "shelterId": shelter_id,
                    "oldUrgency": old_urgency,
                    "newUrgency": new_urgency,
                }),
            })

    if entries:
        events_client.put_events(Entries=entries)

    return {"published": len(entries)}
