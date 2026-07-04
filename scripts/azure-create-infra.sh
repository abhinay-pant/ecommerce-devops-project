#!/usr/bin/env bash
# One-time Azure infrastructure provisioning: Resource Group, ACR, AKS cluster,
# and ACR<->AKS integration. Run once before the first deployment.
#
# Prerequisites: az CLI installed and `az login` already run.
set -euo pipefail

RESOURCE_GROUP="${RESOURCE_GROUP:-ecommerce-rg}"
LOCATION="${LOCATION:-eastus}"
ACR_NAME="${ACR_NAME:?Set ACR_NAME, e.g. export ACR_NAME=myecomacr (must be globally unique, alphanumeric only)}"
AKS_NAME="${AKS_NAME:-ecommerce-aks}"
NODE_COUNT="${NODE_COUNT:-2}"
NODE_VM_SIZE="${NODE_VM_SIZE:-Standard_B2s}"   # Cheapest practical size for learning - 2 vCPU / 4GB RAM

echo "==> Creating resource group: ${RESOURCE_GROUP} in ${LOCATION}"
az group create --name "$RESOURCE_GROUP" --location "$LOCATION"

echo "==> Creating Azure Container Registry: ${ACR_NAME}"
az acr create --resource-group "$RESOURCE_GROUP" --name "$ACR_NAME" --sku Basic

echo "==> Creating AKS cluster: ${AKS_NAME} (this takes 5-10 minutes)"
az aks create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$AKS_NAME" \
  --node-count "$NODE_COUNT" \
  --node-vm-size "$NODE_VM_SIZE" \
  --generate-ssh-keys \
  --enable-managed-identity \
  --attach-acr "$ACR_NAME"

echo "==> Fetching kubectl credentials"
az aks get-credentials --resource-group "$RESOURCE_GROUP" --name "$AKS_NAME" --overwrite-existing

echo "==> Verifying cluster access"
kubectl get nodes

echo ""
echo "Done. Next steps:"
echo "  1. Install an ingress controller (see docs/Deployment.md)"
echo "  2. export ACR_NAME=${ACR_NAME} && ./scripts/deploy-aks.sh"
