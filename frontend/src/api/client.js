const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getStoredToken() {
  try {
    return localStorage.getItem('quickmart_token') || '';
  } catch {
    return '';
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const message = data?.message || data?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  health: () => apiRequest('/health'),
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiRequest('/auth/me'),
  updateProfile: (payload) => apiRequest('/auth/me', { method: 'PUT', body: JSON.stringify(payload) }),

  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/products${suffix}`);
  },
  getProduct: (id) => apiRequest(`/products/${id}`),
  getCategories: () => apiRequest('/categories'),

  getReviews: (productId) => apiRequest(`/reviews/product/${productId}`),
  addReview: (payload) => apiRequest('/reviews', { method: 'POST', body: JSON.stringify(payload) }),

  getCart: () => apiRequest('/cart'),
  addToCart: (productId, quantity = 1) =>
    apiRequest('/cart/items', { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
  updateCartItem: (productId, quantity) =>
    apiRequest(`/cart/items/${productId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  removeCartItem: (productId) => apiRequest(`/cart/items/${productId}`, { method: 'DELETE' }),
  clearCart: () => apiRequest('/cart', { method: 'DELETE' }),
  syncCart: (items) => apiRequest('/cart/sync', { method: 'POST', body: JSON.stringify({ items }) }),

  getWishlist: () => apiRequest('/wishlist'),
  toggleWishlist: (productId) => apiRequest(`/wishlist/toggle/${productId}`, { method: 'POST' }),

  validatePromo: (code, subtotal) =>
    apiRequest('/orders/promo', { method: 'POST', body: JSON.stringify({ code, subtotal }) }),
  placeOrder: (payload) => apiRequest('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: () => apiRequest('/orders'),
  cancelOrder: (id) => apiRequest(`/orders/${id}/cancel`, { method: 'PUT' }),

  adminStats: () => apiRequest('/admin/stats'),
  adminOrders: (status) => apiRequest(`/admin/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  adminUpdateOrderStatus: (id, status) =>
    apiRequest(`/admin/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  adminCreateProduct: (payload) => apiRequest('/products', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateProduct: (id, payload) =>
    apiRequest(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminDeleteProduct: (id) => apiRequest(`/products/${id}`, { method: 'DELETE' }),
};
