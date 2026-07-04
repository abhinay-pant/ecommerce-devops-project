"""
Cart stored in Redis as a hash: cart:<user_id> -> {product_id: quantity}
Why Redis instead of a DB table? Carts are high-write, ephemeral, and don't
need durability guarantees - Redis is the right tool, and it keeps load off
PostgreSQL for something users modify constantly.
"""
import json
import logging
from decimal import Decimal
from django.core.cache import cache
from apps.products.models import Product

logger = logging.getLogger(__name__)

CART_TTL = 60 * 60 * 24 * 7  # carts expire after 7 days of inactivity


class CartService:
    def __init__(self, user_id):
        self.key = f"cart:{user_id}"

    def _get_raw(self):
        data = cache.get(self.key)
        return json.loads(data) if data else {}

    def _save_raw(self, data):
        cache.set(self.key, json.dumps(data), timeout=CART_TTL)

    def add_item(self, product_id, quantity=1):
        product = Product.objects.get(id=product_id, is_active=True, is_deleted=False)
        if product.stock < quantity:
            raise ValueError(f"Only {product.stock} units of '{product.name}' available.")
        data = self._get_raw()
        current_qty = data.get(str(product_id), 0)
        new_qty = current_qty + quantity
        if new_qty > product.stock:
            raise ValueError(f"Cannot add {quantity} more - only {product.stock - current_qty} left in stock.")
        data[str(product_id)] = new_qty
        self._save_raw(data)
        return self.get_cart()

    def update_item(self, product_id, quantity):
        data = self._get_raw()
        if quantity <= 0:
            data.pop(str(product_id), None)
        else:
            product = Product.objects.get(id=product_id)
            if quantity > product.stock:
                raise ValueError(f"Only {product.stock} units of '{product.name}' available.")
            data[str(product_id)] = quantity
        self._save_raw(data)
        return self.get_cart()

    def remove_item(self, product_id):
        data = self._get_raw()
        data.pop(str(product_id), None)
        self._save_raw(data)
        return self.get_cart()

    def clear(self):
        cache.delete(self.key)

    def get_cart(self):
        """Returns full cart with live product data + computed totals."""
        data = self._get_raw()
        items = []
        subtotal = Decimal('0.00')

        if data:
            products = Product.objects.filter(id__in=data.keys()).select_related('category')
            product_map = {str(p.id): p for p in products}

            for product_id, quantity in list(data.items()):
                product = product_map.get(product_id)
                if not product or not product.is_active or product.is_deleted:
                    # Product was removed/deactivated since being added to cart
                    data.pop(product_id, None)
                    continue
                line_total = product.price * quantity
                subtotal += line_total
                items.append({
                    "product_id": product_id,
                    "name": product.name,
                    "slug": product.slug,
                    "sku": product.sku,
                    "price": str(product.price),
                    "quantity": quantity,
                    "line_total": str(line_total),
                    "in_stock": product.stock >= quantity,
                    "available_stock": product.stock,
                })
            self._save_raw(data)  # persist any cleanup

        return {
            "items": items,
            "item_count": sum(i["quantity"] for i in items),
            "subtotal": str(subtotal),
        }
