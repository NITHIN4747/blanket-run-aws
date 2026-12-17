import os

import boto3


def get_dynamodb_resource():
    """Return a DynamoDB resource pinned to us-east-1 (or LocalStack/MiniStack if AWS_ENDPOINT_URL is set)."""
    endpoint_url = os.environ.get("AWS_ENDPOINT_URL")
    region = os.environ.get("AWS_REGION", "us-east-1")
    kwargs = {"region_name": region}
    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url
    return boto3.resource("dynamodb", **kwargs)


def get_dynamodb_client():
    """Return a low-level DynamoDB client for TransactWriteItems."""
    endpoint_url = os.environ.get("AWS_ENDPOINT_URL")
    region = os.environ.get("AWS_REGION", "us-east-1")
    kwargs = {"region_name": region}
    if endpoint_url:
        kwargs["endpoint_url"] = endpoint_url
    return boto3.client("dynamodb", **kwargs)


def get_table_name() -> str:
    return os.environ.get("TABLE_NAME", "BlanketRunTable")
