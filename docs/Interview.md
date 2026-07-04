# Interview Prep

## Five-Minute Project Explanation

"I built a production-style e-commerce application - Django REST Framework backend, React frontend, PostgreSQL for persistent data, and Redis for caching and cart storage. The focus of the project was the DevOps side: I containerized both the frontend and backend with separate multi-stage Dockerfiles, wrote a docker-compose setup for local development, and then wrote the full Kubernetes manifest set - Deployments, Services, ConfigMaps, Secrets, PersistentVolumeClaims, an Ingress, and Horizontal Pod Autoscalers - structured with Kustomize so the same base manifests deploy to either Minikube locally or AKS in the cloud with environment-specific overlays.

For CI/CD I built both a Jenkins pipeline and a GitHub Actions workflow that lint the code, build and push Docker images, and roll out updates to Kubernetes using `kubectl set image`, relying on the Deployment's rolling update strategy for zero-downtime releases.

A few production-minded decisions I made: the shopping cart lives in Redis rather than Postgres since it's high-write and doesn't need ACID durability until checkout; checkout itself uses a database row lock (`select_for_update`) to prevent overselling when two users try to buy the last unit at the same time; and order line items snapshot the product name and price at purchase time so historical orders stay accurate even if a product is later renamed or repriced."

## Architecture & Design Questions

**Q: Why did you split settings into base/production/local instead of one settings.py?**
A: Production and local environments need genuinely different values for security-sensitive settings (HTTPS enforcement, ALLOWED_HOSTS, DEBUG). Keeping them in separate files that both import from a shared `base.py` means there's no risk of a stray `if DEBUG:` branch accidentally shipping to production, and it's immediately obvious which settings module is active from the `DJANGO_SETTINGS_MODULE` env var.

**Q: Why Redis for the cart instead of a database table?**
A: Carts are modified on nearly every page interaction but don't need transactional durability until the user actually checks out. Putting that write volume on Postgres would add unnecessary load to the system of record. Redis gives fast reads/writes and a natural TTL for abandoned-cart expiry.

**Q: How do you prevent overselling when two customers buy the last item simultaneously?**
A: The checkout service wraps the whole operation in a database transaction and uses `select_for_update()` on the Product row, which takes a row-level lock until the transaction commits. The second checkout to reach that row blocks until the first finishes, then sees the updated stock count and fails cleanly if it's no longer sufficient.

**Q: Why use UUIDs as primary keys instead of auto-incrementing integers?**
A: UUIDs are safe to expose in public URLs and API responses without leaking information like total order count or letting someone enumerate IDs sequentially (e.g. guessing `/orders/1235/` after seeing `/orders/1234/`).

## Kubernetes Questions

**Q: What's the difference between a readiness probe and a liveness probe in this project?**
A: The readiness probe hits `/health/`, which checks both database and Redis connectivity - if either is down, the pod is pulled out of the Service's endpoint list so it stops receiving traffic, but it isn't restarted. The liveness probe hits `/ready/`, a lightweight check with no external dependencies - if that fails repeatedly, kubelet restarts the pod. Separating them matters: if liveness also checked the database, a temporary database hiccup could trigger a pointless restart loop across every backend pod simultaneously.

**Q: Why `maxUnavailable: 0` on the rolling update strategy?**
A: It guarantees the Deployment never drops below the desired replica count during an update - old pods are only terminated after new ones pass their readiness probe. Combined with `maxSurge: 1`, updates roll out one pod at a time with zero capacity loss.

**Q: Why is the media PVC ReadWriteMany but the Postgres PVC ReadWriteOnce?**
A: Postgres only ever has one pod (a single-writer database), so RWO is correct and simpler. The media PVC, however, needs to be writable by every backend replica simultaneously when users upload product images or avatars, which requires RWX - a storage class that supports concurrent multi-node mounts (e.g. Azure Files on AKS).

**Q: How does the HPA decide when to scale?**
A: It watches average CPU and memory utilization across all backend pods via the metrics-server, comparing against the 70%/80% targets defined in the HPA spec. Scale-up has no stabilization delay so traffic spikes are absorbed quickly; scale-down waits 5 minutes of sustained low load before removing pods, to avoid flapping if load is noisy.

**Q: Why ConfigMap and Secret both, instead of just one?**
A: ConfigMaps are stored in plaintext and meant for non-sensitive configuration like feature flags or hostnames. Secrets get separate RBAC treatment in Kubernetes and are the conventional place for credentials, even though by default they're only base64-encoded, not encrypted - which is why production clusters typically add envelope encryption at the etcd level or use an external secrets manager like Azure Key Vault.

## DevOps / CI-CD Questions

**Q: Walk me through what happens when you push to main.**
A: GitHub Actions runs lint/sanity-check jobs for both backend and frontend first. If those pass, it builds both Docker images, tags them with both `latest` and the short commit SHA, and pushes to Docker Hub. The deploy job then authenticates kubectl using a kubeconfig stored as a repo secret and runs `kubectl set image` against the backend and frontend Deployments, which triggers Kubernetes' native rolling update.

**Q: How would you roll back a bad deployment?**
A: `kubectl rollout undo deployment/backend -n ecommerce` reverts to the previous ReplicaSet revision. I also wrote a `rollback.sh` helper script that wraps this with a check of `rollout history` first, so you can confirm what you're rolling back to.

**Q: Why separate Dockerfiles and a multi-stage build for the frontend?**
A: The frontend's build stage needs Node and all the npm dependencies, but none of that belongs in the final image - it's pure build-time tooling. The multi-stage build compiles the React app in a `node:20-alpine` stage, then copies only the static build output into a clean `nginx:alpine` stage. This keeps the final image small and removes the entire Node toolchain from the production attack surface.

## Common Follow-Up: "What would you do differently for a real production deployment?"

Honest, specific answer: use a managed Postgres (Azure Database for PostgreSQL) instead of a self-hosted single-pod Deployment; add Redis persistence or move sessions to a managed Redis (Azure Cache for Redis); replace plain Kubernetes Secrets with Azure Key Vault via the CSI driver; add Prometheus/Grafana for real observability instead of just health endpoints; and add an initContainer or readiness gate so the backend doesn't attempt `migrate` against a database that isn't ready yet on first boot.
