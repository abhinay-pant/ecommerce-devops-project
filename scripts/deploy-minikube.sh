#!/usr/bin/env bash
# Builds images directly into Minikube's Docker daemon and applies the
# minikube kustomize overlay. Run from the repo root.
set -euo pipefail

echo "==> Pointing Docker CLI at Minikube's internal daemon"
eval $(minikube docker-env)

echo "==> Building backend image"
docker build -t ecommerce-backend:local ./backend

echo "==> Building frontend image"
docker build -t ecommerce-frontend:local --build-arg REACT_APP_API_BASE_URL=/api ./frontend

echo "==> Enabling required addons"
minikube addons enable ingress
minikube addons enable metrics-server

echo "==> Applying Kubernetes manifests (minikube overlay)"
kubectl apply -k k8s/overlays/minikube

echo "==> Waiting for rollouts"
kubectl rollout status deployment/postgres -n ecommerce --timeout=120s
kubectl rollout status deployment/redis -n ecommerce --timeout=60s
kubectl rollout status deployment/backend -n ecommerce --timeout=180s
kubectl rollout status deployment/frontend -n ecommerce --timeout=120s

echo "==> Add this to /etc/hosts: $(minikube ip) ecommerce.local"
echo "==> Then visit: http://ecommerce.local"
