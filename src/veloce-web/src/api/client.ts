// Typed API client for the VELOCE ASP.NET Core API (SPEC §5).
// Base URL from VITE_API_URL, default http://localhost:5000.
// Silent refresh on 401; guest token header for anonymous carts.
import type { ProductDetail, ProductSummary } from '../data/catalog';

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:5000';

export interface User { id: string; name: string; email: string; role: string; }
export interface AuthResponse { user: User; token: string; refreshToken: string; }
export interface CartItem {
  id: string; productSlug: string; name: string; finish?: string | null;
  unitPrice: number; qty: number; lineTotal: number; configuration?: unknown;
}
export interface Cart { id: string; items: CartItem[]; subtotal: number; itemCount: number; }
export interface OrderSummary { id: string; number: string; status: string; total: number; itemCount: number; createdAt: string; }
export interface TimelineStep { step: number; label: string; at: string | null; done: boolean; }
export interface OrderDetail extends OrderSummary {
  items: CartItem[];
  timeline: TimelineStep[];
  shipping?: { fullName: string; addressLine1: string; city: string; postalCode: string; country: string; email?: string };
}
export interface WishlistItem { productSlug: string; name: string; price: number; addedAt: string; }
export interface SavedConfig { id: string; name: string; kind: string; payload: unknown; createdAt?: string; }
export interface AdminStats { totalRevenue: number; orderCount: number; productCount: number; lowStock: { slug: string; name: string; stock: number }[]; }
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number; }

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function guestToken(): string {
  let t = localStorage.getItem('veloce-guest-token');
  if (!t) {
    t = crypto.randomUUID();
    localStorage.setItem('veloce-guest-token', t);
  }
  return t;
}

export function getGuestToken(): string { return guestToken(); }

class ApiClient {
  private refreshing: Promise<string | null> | null = null;

  private async refreshToken(): Promise<string | null> {
    if (this.refreshing) return this.refreshing;
    this.refreshing = (async () => {
      const rt = localStorage.getItem('veloce-refresh-token');
      if (!rt) return null;
      try {
        const res = await fetch(`${API_URL}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: rt }),
        });
        if (!res.ok) return null;
        const data = await res.json() as { token: string; refreshToken: string };
        localStorage.setItem('veloce-token', data.token);
        localStorage.setItem('veloce-refresh-token', data.refreshToken);
        return data.token;
      } catch {
        return null;
      } finally {
        this.refreshing = null;
      }
    })();
    return this.refreshing;
  }

  async request<T>(path: string, opts: RequestInit = {}, retry = true): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(opts.headers as Record<string, string> | undefined),
    };
    const token = localStorage.getItem('veloce-token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (path.startsWith('/api/cart') || path.startsWith('/api/orders/checkout')) {
      headers['X-Guest-Token'] = guestToken();
    }
    let res: Response;
    try {
      res = await fetch(`${API_URL}${path}`, { ...opts, headers });
    } catch {
      throw new ApiError(0, 'The VELOCE API is unreachable. Check that the API is running on ' + API_URL + '.');
    }
    if (res.status === 401 && retry && token) {
      const fresh = await this.refreshToken();
      if (fresh) return this.request<T>(path, opts, false);
      localStorage.removeItem('veloce-token');
      localStorage.removeItem('veloce-refresh-token');
      localStorage.removeItem('veloce-user');
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    }
    if (res.status === 204) return undefined as T;
    let data: unknown = null;
    try { data = await res.json(); } catch { /* empty body */ }
    if (!res.ok) {
      const msg = (data as { title?: string; detail?: string; message?: string } | null)?.detail
        || (data as { title?: string } | null)?.title
        || (data as { message?: string } | null)?.message
        || `Request failed (${res.status})`;
      throw new ApiError(res.status, msg);
    }
    return data as T;
  }

  // Auth
  login(email: string, password: string) {
    return this.request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  }
  register(name: string, email: string, password: string) {
    return this.request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
  }
  logout() {
    const rt = localStorage.getItem('veloce-refresh-token');
    if (rt) this.request('/api/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: rt }) }).catch(() => undefined);
  }
  me() { return this.request<User>('/api/auth/me'); }

  // Catalog
  products(params: Record<string, string | number> = {}) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== '' && v !== undefined) q.set(k, String(v));
    const s = q.toString();
    return this.request<Paged<ProductSummary>>(`/api/products${s ? '?' + s : ''}`);
  }
  product(slug: string) { return this.request<ProductDetail>(`/api/products/${slug}`); }
  categories() { return this.request<{ slug: string; name: string; productCount: number }[]>('/api/categories'); }
  vehicles() { return this.request<{ slug: string; name: string }[]>('/api/vehicles'); }

  // Configurator
  brakeKit() {
    return this.request<{ basePrice: number; productSlug: string; groups: { key: string; label: string; options: { key: string; name: string; sub: string; priceDelta: number; code?: string }[] }[] }>('/api/configurator/brake-kit');
  }
  brakeKitPrice(selections: Record<string, string>) {
    return this.request<{ basePrice: number; selections: { group: string; option: string; priceDelta: number }[]; totalPrice: number }>('/api/configurator/brake-kit/price', { method: 'POST', body: JSON.stringify(selections) });
  }
  kitPrice(items: { productSlug: string; finish: string; qty: number }[]) {
    return this.request<{ lines: { productSlug: string; name: string; finish: string; qty: number; unitPrice: number; lineTotal: number }[]; subtotal: number; discount: number; total: number }>('/api/configurator/kit/price', { method: 'POST', body: JSON.stringify({ items }) });
  }

  // Cart
  getCart() { return this.request<Cart>('/api/cart'); }
  addToCart(body: { productSlug: string; finish?: string; qty?: number; configuration?: unknown }) {
    return this.request<Cart>('/api/cart/items', { method: 'POST', body: JSON.stringify(body) });
  }
  updateCartItem(itemId: string, qty: number) {
    return this.request<Cart>(`/api/cart/items/${itemId}`, { method: 'PUT', body: JSON.stringify({ qty }) });
  }
  removeCartItem(itemId: string) {
    return this.request<Cart>(`/api/cart/items/${itemId}`, { method: 'DELETE' });
  }
  clearCart() { return this.request('/api/cart', { method: 'DELETE' }); }
  mergeCart(gt: string) {
    return this.request<Cart>('/api/cart/merge', { method: 'POST', body: JSON.stringify({ guestToken: gt }) });
  }

  // Orders
  checkout(body: unknown) {
    return this.request<OrderDetail>('/api/orders/checkout', { method: 'POST', body: JSON.stringify(body) });
  }
  myOrders() { return this.request<OrderSummary[]>('/api/orders'); }
  order(id: string) { return this.request<OrderDetail>(`/api/orders/${id}`); }
  track(number: string, email: string) {
    return this.request<{ number: string; status: string; timeline: TimelineStep[] }>(`/api/orders/track/${encodeURIComponent(number)}?email=${encodeURIComponent(email)}`);
  }

  // Wishlist
  wishlist() { return this.request<WishlistItem[]>('/api/wishlist'); }
  addWishlist(productSlug: string) {
    return this.request('/api/wishlist', { method: 'POST', body: JSON.stringify({ productSlug }) });
  }
  removeWishlist(productSlug: string) {
    return this.request(`/api/wishlist/${productSlug}`, { method: 'DELETE' });
  }

  // Saved configurations
  configurations() { return this.request<SavedConfig[]>('/api/configurations'); }
  saveConfiguration(name: string, kind: 'brake-kit' | 'kit', payload: unknown) {
    return this.request<SavedConfig>('/api/configurations', { method: 'POST', body: JSON.stringify({ name, kind, payload }) });
  }
  deleteConfiguration(id: string) {
    return this.request(`/api/configurations/${id}`, { method: 'DELETE' });
  }

  // Admin
  adminStats() { return this.request<AdminStats>('/api/admin/stats'); }
  adminProducts(page = 1, pageSize = 50) {
    return this.request<Paged<ProductSummary>>(`/api/admin/products?page=${page}&pageSize=${pageSize}`);
  }
  adminCreateProduct(body: unknown) {
    return this.request<ProductDetail>('/api/admin/products', { method: 'POST', body: JSON.stringify(body) });
  }
  adminUpdateProduct(id: string, body: unknown) {
    return this.request(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) });
  }
  adminDeleteProduct(id: string) {
    return this.request(`/api/admin/products/${id}`, { method: 'DELETE' });
  }
  adminOrders(status = '', page = 1, pageSize = 50) {
    const q = status ? `?status=${encodeURIComponent(status)}&` : '?';
    return this.request<Paged<OrderSummary>>(`/api/admin/orders${q}page=${page}&pageSize=${pageSize}`);
  }
  adminUpdateOrderStatus(id: string, status: string) {
    return this.request(`/api/admin/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
  }
}

export const api = new ApiClient();
