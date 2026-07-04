import api from './api';

export const getCategories = () => api.get('/products/categories/');

export const getProducts = (params = {}) => api.get('/products/', { params });

export const getProductDetail = (slug) => api.get(`/products/${slug}/`);
