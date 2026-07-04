import api from './api';

export const getOrders = () => api.get('/orders/');

export const getOrderDetail = (id) => api.get(`/orders/${id}/`);

export const checkout = (shippingData) => api.post('/orders/checkout/', shippingData);
