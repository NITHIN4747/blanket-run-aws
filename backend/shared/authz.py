from pathlib import Path
from typing import Any

from cedarpy import Decision, is_authorized

_LAMBDA_POLICY_PATH = Path(__file__).resolve().parents[1] / "policies" / "policies.cedar"
_REPO_POLICY_PATH = Path(__file__).resolve().parents[2] / "policies" / "policies.cedar"
_CACHED_POLICIES: str | None = None


def _load_policies() -> str:
    global _CACHED_POLICIES
    if _CACHED_POLICIES is None:
        path = _LAMBDA_POLICY_PATH if _LAMBDA_POLICY_PATH.exists() else _REPO_POLICY_PATH
        _CACHED_POLICIES = path.read_text(encoding="utf-8")
    return _CACHED_POLICIES


def authorize(
    role: str,
    principal_id: str,
    action: str,
    resource_type: str,
    resource_id: str,
    resource_attrs: dict[str, Any] | None = None,
) -> bool:
    """Evaluate a request against policies/policies.cedar using cedarpy."""
    policies = _load_policies()
    principal = f'User::"{principal_id}"'
    entities = [
        {
            "uid": {"type": "User", "id": principal_id},
            "attrs": {"id": principal_id},
            "parents": [{"type": "Role", "id": role}],
        },
        {
            "uid": {"type": "Role", "id": role},
            "attrs": {},
            "parents": [],
        },
        {
            "uid": {"type": resource_type, "id": resource_id},
            "attrs": resource_attrs or {},
            "parents": [],
        },
    ]
    request = {
        "principal": principal,
        "action": f'Action::"{action}"',
        "resource": f'{resource_type}::"{resource_id}"',
        "context": {},
    }
    result = is_authorized(request, policies, entities)
    return result.decision == Decision.Allow
