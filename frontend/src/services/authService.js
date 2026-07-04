import api from './api';

export const register = (data) => api.post('/auth/register/', data);

export const login = async (username, password) => {
  const { data } = await api.post('/auth/login/', { username, password });
  localStorage.setItem('access_token', data.access);
  localStorage.setItem('refresh_token', data.refresh);
  return data;
};

export const logout = async () => {
  const refresh = localStorage.getItem('refresh_token');
  try {
    if (refresh) await api.post('/auth/logout/', { refresh });
  } finally {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }
};

export const getProfile = () => api.get('/auth/profile/');
export const updateProfile = (data) => api.patch('/auth/profile/', data);
