# Troubleshooting Guide

## ImagePullBackOff / ErrImagePull

**Symptom:** `kubectl get pods -n ecommerce` shows `ImagePullBackOff`.

**Causes & fixes:**
- Image doesn't exist at that tag in the registry - verify with `docker pull <image>:<tag>` locally.
- On AKS, ACR isn't attached to the cluster - re-run `az aks update --attach-acr <ACR_NAME>`.
- On Minikube, you forgot `eval $(minikube docker-env)` before building, or the Deployment's `imagePullPolicy` isn't `Never` - check `k8s/overlays/minikube/patch-images.yaml`.
- Check the exact error: `kubectl describe pod <pod-name> -n ecommerce` and read the Events section.

## CrashLoopBackOff

**Symptom:** Pod starts, crashes, restarts repeatedly.

**Diagnosis:**
```bash
kubectl logs <pod-name> -n ecommerce --previous   # logs from the crashed instance
```

**Common causes for this project:**
- `DJANGO_SECRET_KEY` missing - `decouple.config()` raises and Django won't boot. Check `secret.yaml` was applied.
- Database not reachable yet - the backend's startup `migrate` fails if Postgres isn't ready. The Deployment doesn't currently use an initContainer to wait, so a transient crash on first boot before Postgres is ready is expected; Kubernetes will retry and it should self-heal within a minute. If it doesn't, check `postgres` pod status first.
- Bad `DATABASE_URL` format - must be `postgres://user:pass@host:port/dbname`.

## Pods Stuck in Pending

**Diagnosis:**
```bash
kubectl describe pod <pod-name> -n ecommerce
```

**Common causes:**
- Insufficient cluster resources - the requested `cpu`/`memory` exceeds what's available. On Minikube, restart with more resources: `minikube start --cpus=4 --memory=8192`.
- PVC stuck `Pending` because no StorageClass can satisfy the access mode (see PVC section below) - a pod referencing that PVC will also stay Pending.

## PVC Problems

**`media-pvc` stuck Pending on Minikube:** `media-pvc` requests `ReadWriteMany`, which Minikube's default storage class doesn't support. For local testing, either reduce `backend` replicas to 1 (already done in the Minikube overlay) or change the PVC's `accessModes` to `ReadWriteOnce` if you don't need multiple backend replicas writing to it simultaneously.

**`postgres-pvc` stuck Pending:** Usually means no default StorageClass exists on the cluster. Check with `kubectl get storageclass` - on AKS there should always be a `default` one; on Minikube the `standard` class should be marked default automatically.

## Ingress Not Routing / 404s

```bash
kubectl get ingress ecommerce-ingress -n ecommerce
kubectl describe ingress ecommerce-ingress -n ecommerce
kubectl get pods -n ingress-nginx   # controller must be Running
```

- On AKS, the `ADDRESS` column can take a few minutes to populate after `helm install` - wait and re-check.
- On Minikube, you must run `minikube addons enable ingress` and access via `minikube ip`, not `localhost`, unless you also run `minikube tunnel`.
- Double check the `host:` field in the Ingress matches the URL/hosts entry you're actually using.

## ACR Authentication Problems

**Symptom:** `unauthorized: authentication required` when pushing or pulling.

```bash
az acr login --name <ACR_NAME>          # re-authenticate Docker CLI to ACR
az aks check-acr --name <AKS_NAME> --resource-group <RG> --acr <ACR_NAME>   # verify AKS can reach ACR
```

If `--attach-acr` wasn't used at cluster creation, attach it after the fact:
```bash
az aks update --resource-group <RG> --name <AKS_NAME> --attach-acr <ACR_NAME>
```

## kubectl Context Problems

**Symptom:** commands fail with `connection refused` or hit the wrong cluster.

```bash
kubectl config get-contexts          # list all known clusters
kubectl config current-context       # which one is active
kubectl config use-context <name>    # switch
```

For AKS, re-fetch credentials if the context is missing or stale:
```bash
az aks get-credentials --resource-group <RG> --name <AKS_NAME> --overwrite-existing
```

## Azure CLI Errors

- `az login` hanging in a headless environment - use `az login --use-device-code`.
- `The subscription ... doesn't exist` - run `az account list --output table` and `az account set --subscription <id>`.
- Resource name already taken (common for ACR, since names are globally unique) - pick a different `ACR_NAME`.

## General First Steps for Any Failure

```bash
kubectl get all -n ecommerce
kubectl describe pod <pod> -n ecommerce
kubectl logs <pod> -n ecommerce
kubectl get events -n ecommerce --sort-by=.lastTimestamp
```
