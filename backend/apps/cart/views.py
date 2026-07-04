"""
Cart API - all endpoints scoped to the authenticated user.
Cart lives in Redis (see services.py), not PostgreSQL.
"""
import logging
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from apps.products.models import Product
from .services import CartService
from .serializers import AddCartItemSerializer, UpdateCartItemSerializer

logger = logging.getLogger(__name__)


class CartView(APIView):
    """GET /api/cart/ - return current user's cart."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart = CartService(request.user.id)
        return Response(cart.get_cart())


class CartAddItemView(APIView):
    """POST /api/cart/add/  body: {product_id, quantity}"""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = AddCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = CartService(request.user.id)
        try:
            result = cart.add_item(
                serializer.validated_data['product_id'],
                serializer.validated_data['quantity']
            )
        except Product.DoesNotExist:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(result, status=status.HTTP_200_OK)


class CartItemDetailView(APIView):
    """
    PATCH  /api/cart/items/<product_id>/  body: {quantity}
    DELETE /api/cart/items/<product_id>/
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, product_id):
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = CartService(request.user.id)
        try:
            result = cart.update_item(product_id, serializer.validated_data['quantity'])
        except Product.DoesNotExist:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(result, status=status.HTTP_200_OK)

    def delete(self, request, product_id):
        cart = CartService(request.user.id)
        result = cart.remove_item(product_id)
        return Response(result, status=status.HTTP_200_OK)


class CartClearView(APIView):
    """DELETE /api/cart/clear/"""
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        cart = CartService(request.user.id)
        cart.clear()
        return Response({"detail": "Cart cleared."}, status=status.HTTP_200_OK)
