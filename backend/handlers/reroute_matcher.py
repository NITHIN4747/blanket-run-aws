import json
import os

import boto3
from boto3.dynamodb.conditions import Key

from shared.db import get_dynamodb_resource, get_table_name


def _get_sns_client():
    endpoint_url = os.environ.get("AWS_ENDPOINT_URL")
    region = os.environ.get("AWS_REGION", "us-east-1")
    kwargs = {"region_name": region}
    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url
    return boto3.client("sns", **kwargs)


def lambda_handler(event, context):
    """EventBridge consumer: finds active IN_TRANSIT claims for a shelter and publishes SNS reroute alerts."""
    detail = event.get("detail", {})
    shelter_id = detail.get("shelterId")
    new_urgency = detail.get("newUrgency")
    topic_arn = os.environ.get("REROUTE_TOPIC_ARN")

    if not shelter_id or not topic_arn:
        return {"alerted": 0}

    table = get_dynamodb_resource().Table(get_table_name())
    resp = table.query(
        IndexName="GSI1",
        KeyConditionExpression=Key("GSI1PK").eq(f"SHELTER#{shelter_id}") & Key("GSI1SK").begins_with("CLAIM#PICKED_UP#"),
    )
    claims = resp.get("Items", [])

    if claims:
        sns = _get_sns_client()
        sns.publish(
            TopicArn=topic_arn,
            Subject=f"Blanket Run Reroute Alert: {shelter_id} ({new_urgency})",
            Message=json.dumps({
                "shelterId": shelter_id,
                "newUrgency": new_urgency,
                "affectedClaims": [c.get("PK", "").removeprefix("CLAIM#") for c in claims],
            }),
        )

    return {"alerted": len(claims)}
