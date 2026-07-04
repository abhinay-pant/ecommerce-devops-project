# API Documentation

Base URL: `/api`

All authenticated endpoints require header: `Authorization: Bearer <access_token>`

## Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register/` | No | Create a new user account |
| POST | `/auth/login/` | No | Returns `{access, refresh}` JWT tokens |
| POST | `/auth/token/refresh/` | No | Exchange refresh token for new access token |
| POST | `/auth/logout/` | Yes | Blacklists the refresh token |
| GET | `/auth/profile/` | Yes | Get current user's profile |
| PATCH | `/auth/profile/` | Yes | Update current user's profile |

**Register example:**
```bash
curl -X POST /api/auth/register/ -H "Content-Type: application/json" -d '{
  "username": "jane",
  "email": "jane@example.com",
  "password": "SecurePass123",
  "password2": "SecurePass123",
  "first_name": "Jane",
  "last_name": "Doe"
}'
```

**Login example:**
```bash
curl -X POST /api/auth/login/ -H "Content-Type: application/json" -d '{
  "username": "jane", "password": "SecurePass123"
}'
# -> {"access": "...", "refresh": "..."}
```

## Products

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/products/categories/` | No | List top-level categories (with nested children) |
| GET | `/products/` | No | List products. Supports filters below |
| GET | `/products/<slug>/` | No | Single product detail |

**Query parameters on `/products/`:**

| Param | Example | Effect |
|---|---|---|
| `search` | `?search=phone` | Full-text search across name, description, SKU, category |
| `category` | `?category=electronics` | Filter by category slug |
| `min_price` / `max_price` | `?min_price=100&max_price=500` | Price range |
| `in_stock` | `?in_stock=true` | Only items with stock > 0 |
| `is_featured` | `?is_featured=true` | Only featured products |
| `ordering` | `?ordering=-price` | Sort by `price`, `created_at`, `name` (prefix `-` for descending) |
| `page` | `?page=2` | Pagination (20 items per page) |

## Cart

All cart endpoints require authentication. Cart is per-user, stored in Redis.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/cart/` | Get current cart with live totals |
| POST | `/cart/add/` | Add item: `{"product_id": "...", "quantity": 1}` |
| PATCH | `/cart/items/<product_id>/` | Update quantity: `{"quantity": 3}` (0 removes it) |
| DELETE | `/cart/items/<product_id>/` | Remove a single item |
| DELETE | `/cart/clear/` | Empty the cart |

## Orders

All order endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/orders/` | List current user's order history |
| GET | `/orders/<id>/` | Single order detail with line items |
| POST | `/orders/checkout/` | Convert current cart into an order |

**Checkout example:**
```bash
curl -X POST /api/orders/checkout/ \
  -H "Authorization: Bearer <access>" \
  -H "Content-Type: application/json" -d '{
    "shipping_address_line1": "123 Main St",
    "shipping_city": "Springfield",
    "shipping_state": "IL",
    "shipping_postal_code": "62701",
    "shipping_country": "US"
  }'
```

Checkout validates stock under a database row lock, decrements inventory, creates an `Order` + `OrderItem` records with price/name snapshots, and clears the cart - all inside one atomic transaction.

## Health Checks (used by Kubernetes probes)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health/` | Checks DB + Redis connectivity. Used by `readinessProbe` |
| GET | `/ready/` | Lightweight process check, no dependencies. Used by `livenessProbe` |

## Admin Panel

Django's built-in admin is available at `/admin/` for staff users (`is_staff=True`). Manage products, categories, orders, and users from there.
