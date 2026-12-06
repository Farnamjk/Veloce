// Account: profile, orders list, wishlist, saved configurations.
// Public tracking page (/track) lives here too.
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Link, Navigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import type { OrderSummary, SavedConfig, WishlistItem } from '../api/client';
import { MODEL_TYPE, PRODUCTS, money } from '../data/catalog';
import { useAuth, useToast, useWishlist } from '../store/AppContext';
import { AsyncButton, Reveal } from '../components/ui';
import { JourneyBar, Timeline } from './Orders';
import ProductViewer from '../components/ProductViewer';
import { TRACKING_STEPS } from '../data/catalog';

export function Account() {
  const { user, loading, logout } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [configs, setConfigs] = useState<SavedConfig[] | null>(null);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const { slugs, toggle } = useWishlist();
  const toast = useToast();

  useEffect(() => {
    if (!user) return;
    api.myOrders().then(setOrders).catch(() => setOrders([]));
    api.configurations().then(setConfigs).catch(() => setConfigs([]));
    api.wishlist().then(setWishlistItems).catch(() => setWishlistItems([]));
  }, [user]);

  if (loading) return <div className="container section-tight"><div className="skeleton" style={{ height: 300 }} /></div>;
  if (!user) return <Navigate to="/login?next=/account" replace />;

  const wishlistProducts = PRODUCTS.filter((p) => slugs.has(p.slug));

  return (
    <div className="container section-tight">
      <Reveal variant="up">
        <p className="eyebrow">My account</p>
        <h1 style={{ fontSize: 44 }}>{user.name}</h1>
        <p>{user.email} · {user.role}</p>
      </Reveal>

      <div className="two-col">
        <div>
          <Reveal variant="left">
            <h2 style={{ fontSize: 26 }}>My orders</h2>
            {orders === null ? (
              <div className="skeleton" style={{ height: 120 }} />
            ) : orders.length === 0 ? (
              <div className="form-card"><p style={{ margin: 0 }}>No orders yet. <Link to="/shop" className="link">Browse the collection →</Link></p></div>
            ) : (
              <div className="form-card" style={{ padding: 0, overflow: 'hidden' }}>
                <table className="table">
                  <thead><tr><th>Order</th><th>Status</th><th>Items</th><th>Total</th><th></th></tr></thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td><b>{o.number}</b><br /><span className="muted">{new Date(o.createdAt).toLocaleDateString()}</span></td>
                        <td><span className="status-pill">{o.status}</span></td>
                        <td>{o.itemCount}</td>
                        <td>{money(o.total)}</td>
                        <td><Link to={`/orders/${o.id}`} className="link">Track →</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Reveal>

          <Reveal variant="left" delay={0.08}>
            <h2 style={{ fontSize: 26, marginTop: 48 }}>Saved configurations</h2>
            {configs === null ? (
              <div className="skeleton" style={{ height: 80 }} />
            ) : configs.length === 0 ? (
              <div className="form-card"><p style={{ margin: 0 }}>No saved configurations yet. Build one in the <Link to="/configure" className="link">Configurator →</Link></p></div>
            ) : (
              configs.map((c) => (
                <div className="form-card" key={c.id} style={{ marginBottom: 12, padding: 20, display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
                  <div><b>{c.name}</b><p className="muted" style={{ margin: 0 }}>{c.kind === 'brake-kit' ? 'CCB—X brake kit' : 'Full kit'}</p></div>
                  <motion.button
                    className="link"
                    style={{ background: 'none', border: 0, padding: 0, color: 'var(--muted)' }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      api.deleteConfiguration(c.id).then(() => {
                        setConfigs((cs) => (cs ?? []).filter((x) => x.id !== c.id));
                        toast('Configuration deleted.', 'info');
                      }).catch((e: unknown) => toast(e instanceof Error ? e.message : 'Could not delete.', 'info'));
                    }}
                  >
                    Delete
                  </motion.button>
                </div>
              ))
            )}
          </Reveal>
        </div>

        <div>
          <Reveal variant="right">
            <h2 style={{ fontSize: 26 }}>Wishlist</h2>
            {wishlistProducts.length === 0 && wishlistItems.length === 0 ? (
              <div className="form-card"><p style={{ margin: 0 }}>Nothing saved yet. Tap ♡ on any product to keep it here.</p></div>
            ) : (
              // Quiet gallery: each saved part gets its own small stage, and
              // the cards drift in slowly, one after another.
              <div className="gallery-grid">
                {wishlistProducts.map((p, i) => (
                  <motion.div
                    key={p.slug}
                    className="gallery-card"
                    initial={{ opacity: 0.01, scale: 0.96, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.15 + i * 0.14, ease: 'easeOut' }}
                    whileHover={{ y: -4 }}
                  >
                    <div className="gallery-visual">
                      <ProductViewer type={MODEL_TYPE[p.slug] ?? 'brake'} finishColor={p.finishes[0]?.color ?? '#232326'} height={150} autoRotate={false} />
                    </div>
                    <div className="gallery-body">
                      <h4 style={{ margin: '0 0 4px', fontSize: 16 }}>{p.short}</h4>
                      <p className="muted" style={{ margin: '0 0 12px' }}>{money(p.price)} / {p.unit}</p>
                      <div style={{ display: 'flex', gap: 16 }}>
                        <Link to={`/product/${p.slug}`} className="link">View →</Link>
                        <motion.button
                          style={{ background: 'none', border: 0, padding: 0, color: 'var(--muted)', fontSize: 14 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => void toggle(p.slug)}
                        >
                          Remove
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
            <motion.button className="btn btn-ghost" style={{ marginTop: 32 }} whileTap={{ scale: 0.97 }} onClick={logout}>
              Sign out
            </motion.button>
          </Reveal>
        </div>
      </div>
    </div>
  );
}

export function Track() {
  const [number, setNumber] = useState('');
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<{ number: string; status: string; timeline: { step: number; label: string; at: string | null; done: boolean }[] } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const r = await api.track(number.trim(), email.trim());
      setResult(r);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404 ? 'No order matches that number and email.' : err instanceof Error ? err.message : 'Could not look up the order.');
    } finally { setLoading(false); }
  };

  return (
    <div className="container section-tight" style={{ maxWidth: 720 }}>
      <Reveal variant="up">
        <p className="eyebrow">Order tracking</p>
        <h1 style={{ fontSize: 44 }}>Track your order</h1>
        <p>Enter your order number (VLC-2026-0001 format) and the email used at checkout.</p>
      </Reveal>
      <form className="form-card" onSubmit={(e) => void submit(e)}>
        {error && <div className="error-box">{error}</div>}
        <div className="field">
          <label htmlFor="track-number">Order number</label>
          <input id="track-number" required placeholder="VLC-2026-0001" value={number} onChange={(e) => setNumber(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="track-email">Email</label>
          <input id="track-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <AsyncButton loading={loading}>Track order</AsyncButton>
      </form>
      {result && (
        <motion.div className="form-card" style={{ marginTop: 24 }} initial={{ opacity: 0.01, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="summary-row"><span>Order</span><span><b>{result.number}</b></span></div>
          <div className="summary-row" style={{ borderBottom: 0 }}><span>Status</span><span className="status-pill done">{result.status}</span></div>
          <h3 style={{ marginTop: 24 }}>The journey</h3>
          <JourneyBar steps={result.timeline?.length ? result.timeline : TRACKING_STEPS.map((label, i) => ({ step: i + 1, label, at: null, done: TRACKING_STEPS.indexOf(result.status) >= i }))} />
          <h3 style={{ marginTop: 24 }}>Timeline</h3>
          <Timeline steps={result.timeline?.length ? result.timeline : TRACKING_STEPS.map((label, i) => ({ step: i + 1, label, at: null, done: TRACKING_STEPS.indexOf(result.status) >= i }))} />
        </motion.div>
      )}
    </div>
  );
}
