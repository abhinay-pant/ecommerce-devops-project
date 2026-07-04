import api from './api';

export const getCart = () => api.get('/cart/');

export const addToCart = (productId, quantity = 1) =>
  api.post('/cart/add/', { product_id: productId, quantity });

export const updateCartItem = (productId, quantity) =>
  api.patch(`/cart/items/${productId}/`, { quantity });

export const removeCartItem = (productId) =>
  api.delete(`/cart/items/${productId}/`);

export const clearCart = () => api.delete('/cart/clear/');
