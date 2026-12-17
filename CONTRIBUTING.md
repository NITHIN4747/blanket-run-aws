# Contributing to Blanket Run (Team Trio Logic)

## Ownership Table

| Teammate | Role | Owned Paths | Branch Prefix |
|---|---|---|---|
| **Nithin K** | Team Lead / Cloud & DevOps / Integration | `infra/`, `policies/`, `scripts/`, `.github/`, root configs | `feat/infra-*` |
| **Raghul N.S** | Backend Engineer | `backend/` | `feat/backend-*` |
| **Thibish D** | Frontend Engineer | `frontend/` | `feat/frontend-*` |

## Branching & PR Workflow

1. **Always branch off `main`:**
   ```bash
   git checkout main && git pull origin main
   git checkout -b feat/backend-claims-handler   # or feat/frontend-*, feat/infra-*
   ```
2. **Push only to your feature branch:**
   ```bash
   git add <your-owned-files>
   git commit -m "feat(backend): implement atomic POST /claims handler"
   git push -u origin feat/backend-claims-handler
   ```
3. **Open a Pull Request to `main`:**
   - Automated CI (`.github/workflows/ci.yml`) and **CodeRabbit** run on every PR.
   - **Nithin K** reviews and merges all approved PRs into `main`.
   - Merging to `main` automatically deploys the SAM stack to `us-east-1` (Account `4226-5342-0068`).
