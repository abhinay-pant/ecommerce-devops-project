"""
Checkout flow.
Wraps everything in a DB transaction + select_for_update to prevent
overselling when two users check out the last unit of a product at once.
"""
import uuid
import logging
from decimal import Decimal
from django.db import transaction
from apps.products.models import Product
from apps.cart.services import CartService
from .models import Order, OrderItem

logger = logging.getLogger(__name__)

FLAT_SHIPPING_RATE = Decimal('10.00')


def generate_order_number():
    return f"ORD-{uuid.uuid4().hex[:10].upper()}"


@transaction.atomic
def checkout(user, shipping_data):
    """
    Converts the user's Redis cart into a persisted Order + OrderItems,
    decrements stock, and clears the cart. Raises ValueError on any
    stock conflict so the view can return a clean 400 response.
    """
    cart = CartService(user.id)
    cart_data = cart.get_cart()

    if not cart_data['items']:
        raise ValueError("Cart is empty.")

    subtotal = Decimal('0.00')
    order_items_to_create = []

    for item in cart_data['items']:
        # select_for_update locks the row until the transaction commits,
        # preventing a race condition where two checkouts both pass the
        # stock check before either decrements it.
        product = Product.objects.select_for_update().get(id=item['product_id'])

        if product.stock < item['quantity']:
            raise ValueError(f"'{product.name}' only has {product.stock} units left in stock.")

        line_total = product.price * item['quantity']
        subtotal += line_total

        order_items_to_create.append({
            'product': product,
            'product_name': product.name,
            'product_sku': product.sku,
            'unit_price': product.price,
            'quantity': item['quantity'],
            'line_total': line_total,
        })

        product.stock -= item['quantity']
        product.save(update_fields=['stock'])

    total = subtotal + FLAT_SHIPPING_RATE

    order = Order.objects.create(
        user=user,
        order_number=generate_order_number(),
        status=Order.Status.PENDING,
        subtotal=subtotal,
        shipping_cost=FLAT_SHIPPING_RATE,
        total=total,
        **shipping_data,
    )

    OrderItem.objects.bulk_create([
        OrderItem(order=order, **data) for data in order_items_to_create
    ])

    cart.clear()
    logger.info(f"Order {order.order_number} created for user {user.email} - total ${total}")

    return order
