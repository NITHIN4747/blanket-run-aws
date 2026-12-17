from botocore.exceptions import ClientError

from shared.db import get_dynamodb_client, get_table_name


def lambda_handler(event, context):
    """Step Functions task: atomically releases an unpicked CLAIMED bundle back to AVAILABLE."""
    claim_id = event.get("claimId")
    hub_id = event.get("hubId")
    bundle_id = event.get("bundleId")
    qty = int(event.get("qty", 1))

    if not all([claim_id, hub_id, bundle_id]):
        return {"released": False, "reason": "missing_fields"}

    client = get_dynamodb_client()
    table_name = get_table_name()

    try:
        client.transact_write_items(
            TransactItems=[
                {
                    "Update": {
                        "TableName": table_name,
                        "Key": {"PK": {"S": f"CLAIM#{claim_id}"}, "SK": {"S": "META"}},
                        "UpdateExpression": "SET #s = :expired",
                        "ConditionExpression": "#s = :claimed",
                        "ExpressionAttributeNames": {"#s": "status"},
                        "ExpressionAttributeValues": {
                            ":claimed": {"S": "CLAIMED"},
                            ":expired": {"S": "EXPIRED"},
                        },
                    }
                },
                {
                    "Update": {
                        "TableName": table_name,
                        "Key": {"PK": {"S": f"HUB#{hub_id}"}, "SK": {"S": f"BUNDLE#{bundle_id}"}},
                        "UpdateExpression": "SET qtyAvailable = qtyAvailable + :q, #s = :avail, version = version + :one",
                        "ExpressionAttributeNames": {"#s": "status"},
                        "ExpressionAttributeValues": {
                            ":q": {"N": str(qty)},
                            ":avail": {"S": "AVAILABLE"},
                            ":one": {"N": "1"},
                        },
                    }
                },
            ]
        )
        return {"released": True, "claimId": claim_id}
    except ClientError as err:
        if err.response["Error"]["Code"] == "TransactionCanceledException":
            return {"released": False, "reason": "already_picked_up_or_expired"}
        raise
