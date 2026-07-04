# Architecture

## System Overview

```
                              ┌─────────────────────┐
                              │   Ingress Controller │
                              │   (nginx-ingress)    │
                              └──────────┬───────────┘
                                         │
                    ┌────────────────────┼────────────────────┐
                    │ /                  │ /api, /admin, /static
                    ▼                    ▼
          ┌───────────────────┐  ┌───────────────────┐
          │ frontend-service   │  │ backend-service    │
          │ (ClusterIP)        │  │ (ClusterIP)         │
          └─────────┬──────────┘  └─────────┬───────────┘
                    │                        │
          ┌─────────▼──────────┐  ┌─────────▼───────────┐
          │ frontend Deployment │  │ backend Deployment   │
          │ React + Nginx       │  │ Django + Gunicorn    │
          │ replicas: 2 (HPA 2-5)│  │ replicas: 2 (HPA 2-8)│
          └─────────────────────┘  └──────────┬────────────┘
                                                │
                          ┌─────────────────────┼─────────────────────┐
                          ▼                     ▼                     
              ┌───────────────────┐  ┌───────────────────┐
              │ postgres-service   │  │ redis-service      │
              │ (ClusterIP)        │  │ (ClusterIP)         │
              └─────────┬───────────┘  └─────────┬───────────┘
                        ▼                        ▼
              ┌───────────────────┐  ┌───────────────────┐
              │ postgres Deployment│  │ redis Deployment   │
              │ + PVC (5Gi, RWO)   │  │ (no PVC - cache)   │
              └─────────────────────┘  └─────────────────────┘
```

## Component Responsibilities

**Frontend (React + Nginx)** - Single-page application built with Create React App, served as static files by Nginx. Talks to the backend only via `/api/*` through the Ingress, never directly to a pod IP.

**Backend (Django + DRF + Gunicorn)** - Stateless REST API. Stateless by design: any pod can serve any request, which is what makes horizontal scaling and rolling updates safe. Session data lives in Redis, not in-process memory.

**PostgreSQL** - System of record for users, products, categories, orders. Runs as a single-replica Deployment with a PersistentVolumeClaim. Not highly available in this learning setup - a real production system would use Azure Database for PostgreSQL (managed) or a StatefulSet + replication operator.

**Redis** - Two jobs: Django's cache backend (product listings, category trees) and shopping cart storage (`cart:<user_id>` keys). No persistence configured - if Redis restarts, active carts are lost. Acceptable for a learning project; add AOF persistence + a PVC for production cart durability.

## Why a Shopping Cart Lives in Redis, Not PostgreSQL

Carts are high-write, short-lived, and don't need ACID durability the way an order does. Writing every "+1 quantity" click to Postgres would generate unnecessary load and WAL churn on the system of record. Redis gives sub-millisecond writes and a natural TTL for cart expiry. Once checkout happens, the cart's contents are converted into a durable `Order` + `OrderItem` rows in Postgres - that's the durability boundary.

## Why Order Items Snapshot Product Data

`OrderItem` stores `product_name`, `product_sku`, and `unit_price` as plain fields instead of only a foreign key to `Product`. If a product is renamed or repriced six months after a customer bought it, the customer's order history must still show what they actually paid - not today's price. This is a standard e-commerce pattern: orders are immutable historical records, not live views of the catalog.

## Networking

All inter-service communication uses Kubernetes Service DNS names (`postgres-service`, `redis-service`, `backend-service`) rather than pod IPs, which are ephemeral and change on every pod restart. Only the Ingress is exposed outside the cluster; Postgres and Redis are ClusterIP-only and unreachable from outside the cluster network, by design.

## Scaling Model

The backend HPA targets 70% CPU and 80% memory utilization, scaling between 2 and 8 replicas. Scale-up is immediate (stabilizationWindowSeconds: 0) to absorb traffic spikes quickly; scale-down waits 5 minutes of sustained low load to avoid flapping. PostgreSQL is intentionally not scaled horizontally in this design - it's a single point of read/write truth, matching how most real deployments handle it before introducing read replicas.
