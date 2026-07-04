# Deployment Guide

## Prerequisites

| Tool | Minimum Version | Install |
|---|---|---|
| Docker | 24+ | https://docs.docker.com/get-docker/ |
| kubectl | 1.28+ | https://kubernetes.io/docs/tasks/tools/ |
| Minikube | 1.32+ | https://minikube.sigs.k8s.io/docs/start/ |
| Azure CLI | 2.55+ | https://learn.microsoft.com/cli/azure/install-azure-cli |
| Git | any recent | https://git-scm.com/downloads |

Verify installs:
```bash
docker --version
kubectl version --client
minikube version
az --version
git --version
```

---

## Option A: Local Development with Docker Compose

Fastest way to run the full stack on your machine without Kubernetes.

```bash
git clone <your-repo-url>
cd ecommerce-devops-project

cp backend/.env.example backend/.env
# edit backend/.env - set a real DJANGO_SECRET_KEY at minimum

docker compose up --build
```

Once running:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/api
- Django Admin: http://localhost:8000/admin
- Health check: http://localhost:8000/health/

Create a superuser for the admin panel:
```bash
docker compose exec backend python manage.py createsuperuser
```

Tear down:
```bash
docker compose down          # stop containers, keep volumes (DB data persists)
docker compose down -v       # stop containers AND delete volumes (full reset)
```

---

## Option B: Deploy to Minikube

```bash
minikube start --cpus=4 --memory=8192

./scripts/deploy-minikube.sh
```

The script builds images directly into Minikube's Docker daemon, enables the `ingress` and `metrics-server` addons, and applies the Minikube kustomize overlay.

Add the Ingress host to your hosts file:
```bash
echo "$(minikube ip) ecommerce.local" | sudo tee -a /etc/hosts
```

Visit `http://ecommerce.local`.

Create a superuser:
```bash
kubectl exec -it deployment/backend -n ecommerce -- python manage.py createsuperuser
```

Watch the dashboard (optional):
```bash
minikube dashboard
```

---

## Option C: Deploy to Azure Kubernetes Service (AKS)

### Step 1 - Provision Azure infrastructure (one-time)

```bash
az login

export ACR_NAME=myecomacr123     # must be globally unique, alphanumeric only
export RESOURCE_GROUP=ecommerce-rg
export LOCATION=eastus

./scripts/azure-create-infra.sh
```

This creates: a Resource Group, an Azure Container Registry, and an AKS cluster with the ACR already attached (so AKS can pull images without a separate imagePullSecret).

### Step 2 - Install an Ingress controller on AKS

```bash
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm repo update
helm install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx --create-namespace
```

Wait for the LoadBalancer to get a public IP:
```bash
kubectl get svc -n ingress-nginx -w
```

### Step 3 - Build, push, and deploy

```bash
export ACR_NAME=myecomacr123
./scripts/deploy-aks.sh
```

### Step 4 - Point DNS at the Ingress

Get the Ingress's external IP:
```bash
kubectl get ingress ecommerce-ingress -n ecommerce
```

For quick testing without owning a domain, use a free wildcard DNS service like `nip.io`:
```
shop.<EXTERNAL-IP>.nip.io
```
Update `k8s/overlays/aks/patch-ingress-host.yaml` with this host and re-apply:
```bash
kubectl apply -k k8s/overlays/aks
```

### Step 5 - Run migrations and create a superuser

Migrations run automatically on container start (see backend `Dockerfile` CMD). To create an admin user:
```bash
kubectl exec -it deployment/backend -n ecommerce -- python manage.py createsuperuser
```

---

## Verification Checklist

```bash
kubectl get pods -n ecommerce                    # all pods Running, READY 1/1 or 2/2
kubectl get deployments -n ecommerce              # desired == current == ready
kubectl get svc -n ecommerce                      # ClusterIP services present
kubectl get ingress -n ecommerce                  # ADDRESS column populated
kubectl get hpa -n ecommerce                      # TARGETS shows current/target %
kubectl logs -l app=backend -n ecommerce --tail=50
curl http://<ingress-host>/health/                # {"status":"healthy",...}
```

## Scaling

```bash
./scripts/scale.sh backend 4      # manual scale to 4 replicas
kubectl get hpa -n ecommerce -w   # watch HPA-driven autoscaling live
```

## Rolling Update

Pushing a new image tag and re-applying triggers a rolling update automatically (the Deployment's `RollingUpdate` strategy with `maxUnavailable: 0` ensures zero downtime):
```bash
kubectl set image deployment/backend backend=myregistry.azurecr.io/ecommerce-backend:v2 -n ecommerce
kubectl rollout status deployment/backend -n ecommerce
```

## Rollback

```bash
./scripts/rollback.sh backend
# or directly:
kubectl rollout undo deployment/backend -n ecommerce
```

## Cleanup (Avoid Ongoing Azure Charges)

```bash
export RESOURCE_GROUP=ecommerce-rg
./scripts/azure-cleanup.sh
```

This deletes the entire Resource Group (AKS cluster, ACR, and all associated resources) in one step - the fastest way to stop billing entirely.
