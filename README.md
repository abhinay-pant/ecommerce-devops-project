# ShopSphere - Production-Style E-Commerce on Kubernetes

A full-stack e-commerce application built as a DevOps/Kubernetes portfolio project: Django REST Framework backend, React frontend, PostgreSQL, Redis, fully containerized, deployed via Kubernetes manifests to both Minikube and Azure Kubernetes Service, with Jenkins and GitHub Actions CI/CD pipelines.

## Tech Stack

**Backend:** Django 4.2, Django REST Framework, Gunicorn, PostgreSQL, Redis, SimpleJWT
**Frontend:** React 18, React Router, Axios, served via Nginx in production
**DevOps:** Docker, Docker Compose, Kubernetes (Kustomize), Jenkins, GitHub Actions
**Cloud:** Azure Kubernetes Service (AKS), Azure Container Registry (ACR)

## Features

User registration & JWT authentication, product catalog with categories and search/filtering, Redis-backed shopping cart, checkout with atomic stock-locking, order history, user profiles, Django admin panel, health/readiness endpoints for Kubernetes probes.

## Project Structure

```
ecommerce-devops-project/
├── backend/                 # Django + DRF API
│   ├── apps/
│   │   ├── core/             # base models, health checks
│   │   ├── accounts/         # custom User, JWT auth
│   │   ├── products/         # catalog, categories, search
│   │   ├── cart/              # Redis-backed cart
│   │   └── orders/            # checkout, order history
│   ├── ecommerce/settings/   # base / production / local
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/                 # React SPA
│   ├── src/
│   │   ├── pages/, components/, context/, services/
│   ├── Dockerfile             # multi-stage: node build -> nginx serve
│   └── nginx.conf
├── k8s/
│   ├── base/                  # all core manifests
│   └── overlays/
│       ├── minikube/           # local cluster overrides
│       └── aks/                 # Azure cluster overrides
├── scripts/                   # deploy / rollback / scale / azure infra
├── .github/workflows/         # GitHub Actions CI/CD
├── Jenkinsfile                 # Jenkins CI/CD
├── docker-compose.yml          # local dev stack
└── docs/
    ├── Architecture.md
    ├── Deployment.md
    ├── API.md
    ├── Troubleshooting.md
    └── Interview.md
```

## Quick Start (Local, Docker Compose)

```bash
git clone <your-repo-url>
cd ecommerce-devops-project
cp backend/.env.example backend/.env   # edit DJANGO_SECRET_KEY at minimum
docker compose up --build
```

Frontend: http://localhost:3000 · API: http://localhost:8000/api · Admin: http://localhost:8000/admin

Full installation and deployment instructions (Minikube, AKS, CI/CD setup) are in **[docs/Deployment.md](docs/Deployment.md)**.

## Documentation

| Doc | Contents |
|---|---|
| [docs/Architecture.md](docs/Architecture.md) | System diagram, component responsibilities, design rationale |
| [docs/Deployment.md](docs/Deployment.md) | Full install + deploy guide for Compose, Minikube, and AKS |
| [docs/API.md](docs/API.md) | REST endpoint reference |
| [docs/Troubleshooting.md](docs/Troubleshooting.md) | ImagePullBackOff, CrashLoopBackOff, PVC, Ingress, ACR issues |
| [docs/Interview.md](docs/Interview.md) | 5-minute project pitch + interview Q&A |

## Kubernetes Objects Used

Namespace, Deployments, Services, ConfigMap, Secret, PersistentVolumeClaim (RWO for Postgres, RWX for shared media), Ingress, Horizontal Pod Autoscaler, resource requests/limits, readiness/liveness probes, rolling update strategy with `maxUnavailable: 0`.

## CI/CD

Both pipelines do the same thing via different tools: lint → build Docker images → push to Docker Hub → `kubectl set image` to roll out.

- **Jenkins:** see [Jenkinsfile](Jenkinsfile) - requires `dockerhub-credentials` and `kubeconfig-credentials` configured in Jenkins.
- **GitHub Actions:** see [.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml) - requires `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `KUBE_CONFIG_DATA` repo secrets.

## Cost Optimization (Azure)

- Use `Standard_B2s` nodes (2 vCPU/4GB) for learning - cheapest practical AKS node size.
- ACR Basic SKU is sufficient for a personal project.
- **Run `./scripts/azure-cleanup.sh` immediately after you're done testing** - it deletes the entire resource group in one command, stopping all billing.

## Future Enhancements

Payment gateway integration (Stripe), email notifications on order status change, product reviews/ratings, Prometheus + Grafana monitoring stack, Azure Database for PostgreSQL (managed) instead of self-hosted, Azure Key Vault for secrets instead of plain Kubernetes Secrets, horizontal scaling tests with k6 or Locust.

## License

MIT - free to use as a portfolio or learning project.
