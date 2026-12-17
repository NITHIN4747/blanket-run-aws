import json
import os
import re

import boto3
from botocore.exceptions import ClientError

BEDROCK_REGION = os.environ.get("BEDROCK_REGION", "us-east-1")
BEDROCK_MODEL_ID = os.environ.get("BEDROCK_MODEL_ID", "amazon.nova-micro-v1:0")


def deterministic_parse(raw_text: str) -> dict:
    """Reliable primary/fallback regex & keyword parser for WhatsApp relief updates."""
    text = raw_text.strip()
    blankets = re.search(r"(\d+)\s*(?:wool\s*)?blankets?", text, re.IGNORECASE)
    jackets = re.search(r"(\d+)\s*(?:kids?\s*|winter\s*)?jackets?", text, re.IGNORECASE)
    urgent = bool(re.search(r"\b(urgent|surge|emergency|cold\s*wave|critical)\b", text, re.IGNORECASE))

    items = []
    if blankets:
        items.append({"itemType": "blanket", "qty": int(blankets.group(1))})
    if jackets:
        items.append({"itemType": "jacket", "qty": int(jackets.group(1))})

    return {
        "engine": "deterministic-regex",
        "rawText": text,
        "items": items,
        "urgency": "SURGE" if urgent else "NORMAL",
    }


def try_bedrock_parse(raw_text: str) -> dict | None:
    """Optional Bedrock Nova Micro upgrade; safely falls back on quota=0 or ClientError."""
    client = boto3.client("bedrock-runtime", region_name=BEDROCK_REGION)
    try:
        resp = client.converse(
            modelId=BEDROCK_MODEL_ID,
            messages=[{
                "role": "user",
                "content": [{
                    "text": (
                        "Extract JSON with keys items ([{itemType: blanket|jacket, qty: int}]) "
                        "and urgency (NORMAL|SURGE) from: " + raw_text
                    )
                }],
            }],
            inferenceConfig={"maxTokens": 200, "temperature": 0.0},
        )
        content = resp["output"]["message"]["content"][0]["text"]
        parsed = json.loads(content)
        parsed["engine"] = "bedrock-nova-micro"
        return parsed
    except (ClientError, KeyError, json.JSONDecodeError):
        return None


def lambda_handler(event, context):
    """POST /intake/parse — Deterministic-first WhatsApp intake parser."""
    body = json.loads(event.get("body") or "{}")
    raw_text = body.get("text", "")
    if not raw_text.strip():
        return {
            "statusCode": 400,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps({"error": "text is required"}),
        }

    # Deterministic primary engine; Bedrock upgrades automatically if quota > 0
    result = deterministic_parse(raw_text)
    if os.environ.get("ENABLE_BEDROCK_UPGRADE", "false").lower() == "true":
        bedrock_result = try_bedrock_parse(raw_text)
        if bedrock_result:
            result = bedrock_result

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(result),
    }
