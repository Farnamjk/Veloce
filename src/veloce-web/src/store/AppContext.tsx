// App-wide state: auth, cart (with localStorage fallback when the API is
// down), wishlist and toasts.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { api, getGuestToken } from '../api/client';
import type { Cart, CartItem, User } from '../api/client';
import { PRODUCTS } from '../data/catalog';

// ---------- Toasts ----------
export interface Toast { id: number; message: string; kind: 'success' | 'info'; }
const ToastContext = createContext<(message: string, kind?: 'success' | 'info') => void>(() => undefined);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string, kind: 'success' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ---------- Auth ----------
interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}
const AuthContext = createContext<AuthCtx>({ user: null, loading: true, login: async () => undefined, register: async () => undefined, logout: () => undefined });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try { return JSON.parse(localStorage.getItem('veloce-user') || 'null') as User | null; } catch { return null; }
  });
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    const token = localStorage.getItem('veloce-token');
    if (!token) { setLoading(false); return; }
    api.me()
      .then((u) => { setUser(u); localStorage.setItem('veloce-user', JSON.stringify(u)); })
      .catch(() => { /* token invalid/expired — stay signed out, API may be down */ })
      .finally(() => setLoading(false));
  }, []);

  const persist = (u: User, token: string, refreshToken: string) => {
    localStorage.setItem('veloce-token', token);
    localStorage.setItem('veloce-refresh-token', refreshToken);
    localStorage.setItem('veloce-user', JSON.stringify(u));
    setUser(u);
  };

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    persist(res.user, res.token, res.refreshToken);
    // Merge the guest cart into the user cart (SPEC §5).
    try { await api.mergeCart(getGuestToken()); } catch { /* non-fatal */ }
    toast(`Welcome back, ${res.user.name}.`);
  }, [toast]);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await api.register(name, email, password);
    persist(res.user, res.token, res.refreshToken);
    try { await api.mergeCart(getGuestToken()); } catch { /* non-fatal */ }
    toast(`Welcome to VELOCE, ${res.user.name}.`);
  }, [toast]);

  const logout = useCallback(() => {
    api.logout();
    localStorage.removeItem('veloce-token');
    localStorage.removeItem('veloce-refresh-token');
    localStorage.removeItem('veloce-user');
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ---------- Cart ----------
const LOCAL_CART_KEY = 'veloce-local-cart';
function loadLocalCart(): Cart {
  try {
    const raw = localStorage.getItem(LOCAL_CART_KEY);
    if (raw) return JSON.parse(raw) as Cart;
  } catch { /* ignore */ }
  return { id: 'local', items: [], subtotal: 0, itemCount: 0 };
}
function saveLocalCart(c: Cart) {
  try { localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(c)); } catch { /* ignore */ }
}
function totals(items: CartItem[]): Cart {
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  return { id: 'local', items, subtotal, itemCount: items.reduce((s, i) => s + i.qty, 0) };
}

interface CartCtx {
  cart: Cart;
  apiDown: boolean;
  drawerOpen: boolean;
  bump: number;
  setDrawerOpen: (open: boolean) => void;
  addItem: (productSlug: string, finish: string | undefined, qty: number, configuration?: unknown) => Promise<void>;
  updateQty: (itemId: string, qty: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
  refresh: () => Promise<void>;
}
const CartContext = createContext<CartCtx>({
  cart: { id: '', items: [], subtotal: 0, itemCount: 0 }, apiDown: false, drawerOpen: false, bump: 0,
  setDrawerOpen: () => undefined, addItem: async () => undefined, updateQty: async () => undefined,
  removeItem: async () => undefined, clear: async () => undefined, refresh: async () => undefined,
});
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>(() => loadLocalCart());
  const [apiDown, setApiDown] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const toast = useToast();
  const apiDownRef = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const c = await api.getCart();
      setCart(c);
      setApiDown(false);
      apiDownRef.current = false;
      saveLocalCart(c);
    } catch (e) {
      setApiDown(true);
      apiDownRef.current = true;
      setCart(loadLocalCart());
      void e;
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const localAdd = useCallback((productSlug: string, finish: string | undefined, qty: number, configuration?: unknown) => {
    const p = PRODUCTS.find((x) => x.slug === productSlug);
    if (!p) return;
    const f = p.finishes.find((x) => x.name === finish);
    const unitPrice = p.price + (f ? f.delta : 0);
    setCart((prev) => {
      const items = [...prev.items];
      const key = `${productSlug}|${finish ?? ''}|${JSON.stringify(configuration ?? null)}`;
      const idx = items.findIndex((i) => `${i.productSlug}|${i.finish ?? ''}|${JSON.stringify(i.configuration ?? null)}` === key);
      if (idx >= 0) {
        const it = items[idx];
        items[idx] = { ...it, qty: it.qty + qty, lineTotal: (it.qty + qty) * it.unitPrice };
      } else {
        items.push({ id: `local-${Date.now()}`, productSlug, name: p.short, finish: finish ?? null, unitPrice, qty, lineTotal: unitPrice * qty, configuration });
      }
      const next = totals(items);
      saveLocalCart(next);
      return next;
    });
  }, []);

  const addItem = useCallback(async (productSlug: string, finish: string | undefined, qty: number, configuration?: unknown) => {
    try {
      const c = await api.addToCart({ productSlug, finish, qty, configuration });
      setCart(c);
      saveLocalCart(c);
      setApiDown(false);
      apiDownRef.current = false;
    } catch {
      // API down — keep the item locally so nothing is lost.
      localAdd(productSlug, finish, qty, configuration);
      setApiDown(true);
      apiDownRef.current = true;
      toast('API unavailable — item saved in your local cart.', 'info');
    }
    setBump((b) => b + 1);
    setDrawerOpen(true);
  }, [localAdd, toast]);

  const updateQty = useCallback(async (itemId: string, qty: number) => {
    if (apiDownRef.current) {
      setCart((prev) => {
        const items = qty === 0 ? prev.items.filter((i) => i.id !== itemId) : prev.items.map((i) => (i.id === itemId ? { ...i, qty, lineTotal: qty * i.unitPrice } : i));
        const next = totals(items);
        saveLocalCart(next);
        return next;
      });
      return;
    }
    try {
      const c = await api.updateCartItem(itemId, qty);
      setCart(c);
      saveLocalCart(c);
    } catch {
      setApiDown(true);
      apiDownRef.current = true;
    }
  }, []);

  const removeItem = useCallback(async (itemId: string) => {
    if (apiDownRef.current) {
      setCart((prev) => {
        const next = totals(prev.items.filter((i) => i.id !== itemId));
        saveLocalCart(next);
        return next;
      });
      return;
    }
    try {
      const c = await api.removeCartItem(itemId);
      setCart(c);
      saveLocalCart(c);
    } catch {
      setApiDown(true);
      apiDownRef.current = true;
    }
  }, []);

  const clear = useCallback(async () => {
    const empty = totals([]);
    setCart(empty);
    saveLocalCart(empty);
    if (!apiDownRef.current) {
      try { await api.clearCart(); } catch { /* already cleared locally */ }
    }
  }, []);

  const value = useMemo(() => ({ cart, apiDown, drawerOpen, bump, setDrawerOpen, addItem, updateQty, removeItem, clear, refresh }),
    [cart, apiDown, drawerOpen, bump, setDrawerOpen, addItem, updateQty, removeItem, clear, refresh]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// ---------- Wishlist ----------
interface WishCtx {
  slugs: Set<string>;
  toggle: (slug: string) => Promise<void>;
}
const WishContext = createContext<WishCtx>({ slugs: new Set(), toggle: async () => undefined });
export const useWishlist = () => useContext(WishContext);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [slugs, setSlugs] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('veloce-wishlist') || '[]') as string[]); } catch { return new Set(); }
  });

  useEffect(() => {
    if (!user) return;
    api.wishlist()
      .then((items) => {
        const s = new Set(items.map((i) => i.productSlug));
        setSlugs(s);
        localStorage.setItem('veloce-wishlist', JSON.stringify([...s]));
      })
      .catch(() => undefined);
  }, [user]);

  const toggle = useCallback(async (slug: string) => {
    const has = slugs.has(slug);
    const next = new Set(slugs);
    if (has) next.delete(slug); else next.add(slug);
    setSlugs(next);
    localStorage.setItem('veloce-wishlist', JSON.stringify([...next]));
    if (user) {
      try {
        if (has) await api.removeWishlist(slug); else await api.addWishlist(slug);
      } catch { /* local state kept */ }
    }
  }, [slugs, user]);

  const value = useMemo(() => ({ slugs, toggle }), [slugs, toggle]);
  return <WishContext.Provider value={value}>{children}</WishContext.Provider>;
}
