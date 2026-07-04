#!/usr/bin/env bash
# Builds, pushes to ACR, and deploys to an existing AKS cluster using the
# aks kustomize overlay. Assumes you've already run azure/create-*.sh
# and `az aks get-credentials`.
set -euo pipefail

ACR_NAME="${ACR_NAME:?Set ACR_NAME env var, e.g. export ACR_NAME=myecomacr}"
IMAGE_TAG="${IMAGE_TAG:-latest}"

echo "==> Logging in to ACR"
az acr login --name "$ACR_NAME"

echo "==> Building and pushing backend image"
docker build -t "${ACR_NAME}.azurecr.io/ecommerce-backend:${IMAGE_TAG}" ./backend
docker push "${ACR_NAME}.azurecr.io/ecommerce-backend:${IMAGE_TAG}"

echo "==> Building and pushing frontend image"
docker build -t "${ACR_NAME}.azurecr.io/ecommerce-frontend:${IMAGE_TAG}" \
  --build-arg REACT_APP_API_BASE_URL=/api ./frontend
docker push "${ACR_NAME}.azurecr.io/ecommerce-frontend:${IMAGE_TAG}"

echo "==> Applying Kubernetes manifests (aks overlay)"
kubectl apply -k k8s/overlays/aks

echo "==> Waiting for rollouts"
kubectl rollout status deployment/postgres -n ecommerce --timeout=180s
kubectl rollout status deployment/redis -n ecommerce --timeout=60s
kubectl rollout status deployment/backend -n ecommerce --timeout=180s
kubectl rollout status deployment/frontend -n ecommerce --timeout=180s

echo "==> Fetching Ingress external IP (may take a minute to populate)"
kubectl get ingress ecommerce-ingress -n ecommerce
