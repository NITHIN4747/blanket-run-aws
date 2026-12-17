#!/usr/bin/env bash
set -euo pipefail

STACK_NAME="${1:-blanket-run-stack}"
REGION="us-east-1"

echo "Tearing down CloudFormation/SAM stack: ${STACK_NAME} in ${REGION}..."
aws cloudformation delete-stack \
  --stack-name "${STACK_NAME}" \
  --region "${REGION}"

echo "Waiting for stack deletion to complete..."
aws cloudformation wait stack-delete-complete \
  --stack-name "${STACK_NAME}" \
  --region "${REGION}"

echo "Stack ${STACK_NAME} deleted cleanly."
