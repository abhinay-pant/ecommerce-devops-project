#!/usr/bin/env bash
# Manually scale a deployment.
# Usage: ./scripts/scale.sh backend 4
set -euo pipefail

DEPLOYMENT="${1:?Usage: ./scale.sh <deployment> <replicas>}"
REPLICAS="${2:?Usage: ./scale.sh <deployment> <replicas>}"
NAMESPACE=ecommerce

kubectl scale deployment/"${DEPLOYMENT}" --replicas="${REPLICAS}" -n "${NAMESPACE}"
kubectl rollout status deployment/"${DEPLOYMENT}" -n "${NAMESPACE}" --timeout=120s
