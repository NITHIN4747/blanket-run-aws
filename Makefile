.PHONY: local-up local-down deploy destroy prove-atomic seed

STACK_NAME ?= blanket-run-stack
REGION ?= us-east-1
API_URL ?= http://localhost:4566

local-up:
	docker compose up -d

local-down:
	docker compose down

deploy:
	sam build --template-file infra/template.yaml
	sam deploy --stack-name $(STACK_NAME) --region $(REGION) --capabilities CAPABILITY_IAM --resolve-s3 --no-confirm-changeset --no-fail-on-empty-changeset

destroy:
	bash infra/destroy.sh $(STACK_NAME)

prove-atomic:
	python3 scripts/prove_atomic.py --api-url $(API_URL)

seed:
	python3 scripts/seed_data.py
