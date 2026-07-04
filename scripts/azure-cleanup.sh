#!/usr/bin/env bash
# Deletes the entire resource group - the fastest way to stop ALL Azure
# billing for this project. This is irreversible.
set -euo pipefail

RESOURCE_GROUP="${RESOURCE_GROUP:-ecommerce-rg}"

read -p "This will permanently delete resource group '${RESOURCE_GROUP}' and everything in it. Type the resource group name to confirm: " CONFIRM

if [ "$CONFIRM" != "$RESOURCE_GROUP" ]; then
  echo "Confirmation did not match. Aborting - nothing was deleted."
  exit 1
fi

echo "==> Deleting resource group ${RESOURCE_GROUP} (running in background, takes several minutes)"
az group delete --name "$RESOURCE_GROUP" --yes --no-wait

echo "==> Deletion started. Check progress with:"
echo "    az group show --name ${RESOURCE_GROUP}"
