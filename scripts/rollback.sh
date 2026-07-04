#!/usr/bin/env bash
# Rolls back a deployment to its previous revision.
# Usage: ./scripts/rollback.sh backend
#        ./scripts/rollback.sh frontend
set -euo pipefail

DEPLOYMENT="${1:?Usage: ./rollback.sh <backend|frontend>}"
NAMESPACE=ecommerce

echo "==> Rollout history for ${DEPLOYMENT}:"
kubectl rollout history deployment/"${DEPLOYMENT}" -n "${NAMESPACE}"

echo "==> Rolling back ${DEPLOYMENT} to previous revision"
kubectl rollout undo deployment/"${DEPLOYMENT}" -n "${NAMESPACE}"

kubectl rollout status deployment/"${DEPLOYMENT}" -n "${NAMESPACE}" --timeout=120s
