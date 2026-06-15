import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 60000,
});

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  async err => {
    const cfg = err.config || {};
    const status = err.response?.status;

    // 401 = مش مسجل دخول
    if (status === 401) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') window.location.href = '/login';
      return Promise.reject(err);
    }

    // 502/503/504 = السيرفر بينام (free tier) — نعيد المحاولة مرة واحدة بعد ثواني
    if ((status === 502 || status === 503 || status === 504 || !err.response) && !cfg.__retried) {
      cfg.__retried = true;
      await new Promise(res => setTimeout(res, 4000));
      return api(cfg);
    }

    return Promise.reject(err);
  }
);

export default api;
