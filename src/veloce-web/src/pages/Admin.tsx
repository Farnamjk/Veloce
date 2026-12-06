// Admin dashboard (Admin only): stats, products CRUD, orders + status changer.
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Navigate } from 'react-router-dom';
import { api } from '../api/client';
import type { AdminStats, OrderSummary, Paged } from '../api/client';
import { TRACKING_STEPS, money } from '../data/catalog';
import type { ProductSummary } from '../data/catalog';
import { useAuth, useToast } from '../store/AppContext';
import { AsyncButton, BackButton, Reveal } from '../components/ui';

export default function Admin() {
  const { user, loading } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Paged<ProductSummary> | null>(null);
  const [orders, setOrders] = useState<Paged<OrderSummary> | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [editing, setEditing] = useState<ProductSummary | null>(null);
  const toast = useToast();

  const load = () => {
    api.adminStats().then(setStats).catch(() => setStats(null));
    api.adminProducts().then(setProducts).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load products.'));
    api.adminOrders(statusFilter).then(setOrders).catch(() => setOrders(null));
  };
  useEffect(load, [statusFilter]);

  if (loading) return <div className="container section-tight"><div className="skeleton" style={{ height: 300 }} /></div>;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (user.role !== 'Admin') {
    return (
      <div className="container section-tight">
        <BackButton to="/" label="Home" />
        <div className="error-box">This area is for VELOCE admins only.</div>
      </div>
    );
  }

  const changeStatus = async (id: string, status: string) => {
    setBusy(true);
    try {
      await api.adminUpdateOrderStatus(id, status);
      toast(`Order moved to “${status}”.`);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not change status.', 'info');
    } finally { setBusy(false); }
  };

  const deleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Delete ${name}? Orders that reference it will block the delete.`)) return;
    try {
      await api.adminDeleteProduct(id);
      toast('Product deleted.', 'info');
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete the product.', 'info');
    }
  };

  return (
    <div className="container section-tight">
      <Reveal variant="up">
        <p className="eyebrow">Admin</p>
        <h1 style={{ fontSize: 44 }}>Dashboard</h1>
      </Reveal>
      {error && <div className="error-box">{error}</div>}

      {/* Signature entrance: the four stat tiles tilt up off the desk, one after another. */}
      <div className="admin-grid" style={{ perspective: 800 }}>
        {[
          { value: stats ? money(stats.totalRevenue) : '—', label: 'Total revenue' },
          { value: stats ? String(stats.orderCount) : '—', label: 'Orders' },
          { value: stats ? String(stats.productCount) : '—', label: 'Products' },
          { value: stats ? String(stats.lowStock.length) : '—', label: `Low stock${stats && stats.lowStock.length > 0 ? `: ${stats.lowStock.map((l) => `${l.name} (${l.stock})`).join(', ')}` : ''}` },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            className="admin-stat"
            initial={{ opacity: 0.01, y: 32, rotateX: 18 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.55, delay: 0.1 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <b>{s.value}</b><span>{s.label}</span>
          </motion.div>
        ))}
      </div>

      <div className="section-head">
        <h2 style={{ fontSize: 28, margin: 0 }}>Products</h2>
        <motion.button className="btn btn-sm" whileTap={{ scale: 0.97 }} onClick={() => { setEditing(null); setShowNew((v) => !v); }}>
          {showNew ? 'Cancel' : '+ New product'}
        </motion.button>
      </div>
      {showNew && <ProductForm onDone={() => { setShowNew(false); load(); }} />}
      {editing && <ProductForm product={editing} onDone={() => { setEditing(null); load(); }} />}

      <div className="form-card" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="table">
          <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr></thead>
          <tbody>
            {(products?.items ?? []).map((p) => (
              <tr key={p.id}>
                <td><b>{p.short}</b><br /><span className="muted">{p.sku}</span></td>
                <td>{p.categoryLabel}</td>
                <td>{money(p.price)}</td>
                <td>{p.stock}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <motion.button className="link" style={{ background: 'none', border: 0, padding: 0, marginRight: 16 }} whileTap={{ scale: 0.97 }} onClick={() => { setShowNew(false); setEditing(p); }}>Edit</motion.button>
                  <motion.button style={{ background: 'none', border: 0, padding: 0, color: 'var(--muted)' }} whileTap={{ scale: 0.97 }} onClick={() => void deleteProduct(p.id, p.short)}>Delete</motion.button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products && products.items.length === 0 && <p style={{ padding: 24 }}>No products returned by the API.</p>}
      </div>

      <h2 style={{ fontSize: 28, marginTop: 64 }}>Orders</h2>
      <div className="toolbar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter orders by status">
          <option value="">All statuses</option>
          {TRACKING_STEPS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="form-card" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="table">
          <thead><tr><th>Order</th><th>Status</th><th>Total</th><th>Placed</th><th>Move to</th></tr></thead>
          <tbody>
            {(orders?.items ?? []).map((o) => (
              <tr key={o.id}>
                <td><b>{o.number}</b><br /><span className="muted">{o.itemCount} items</span></td>
                <td><span className="status-pill">{o.status}</span></td>
                <td>{money(o.total)}</td>
                <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                <td>
                  <select
                    value=""
                    disabled={busy}
                    onChange={(e) => { if (e.target.value) void changeStatus(o.id, e.target.value); }}
                    aria-label={`Change status of ${o.number}`}
                  >
                    <option value="">Change…</option>
                    {TRACKING_STEPS.filter((s) => s !== o.status).map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders && orders.items.length === 0 && <p style={{ padding: 24 }}>No orders match.</p>}
      </div>
    </div>
  );
}

function ProductForm({ product, onDone }: { product?: ProductSummary; onDone: () => void }) {
  const [name, setName] = useState(product?.short ?? '');
  const [price, setPrice] = useState(product?.price ?? 1000);
  const [stock, setStock] = useState(product?.stock ?? 10);
  const [category, setCategory] = useState(product?.category ?? 'braking');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = { name, short: name, price, stock, category };
      if (product) await api.adminUpdateProduct(product.id, body);
      else await api.adminCreateProduct(body);
      toast(product ? 'Product updated.' : 'Product created.');
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the product.');
    } finally { setSaving(false); }
  };

  return (
    <form className="form-card" style={{ marginBottom: 24 }} onSubmit={(e) => void submit(e)}>
      <h3>{product ? `Edit ${product.short}` : 'New product'}</h3>
      {error && <div className="error-box">{error}</div>}
      <div className="inline-form">
        <div className="field" style={{ flex: 2, minWidth: 200 }}>
          <label htmlFor="pf-name">Name</label>
          <input id="pf-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field" style={{ flex: 1, minWidth: 120 }}>
          <label htmlFor="pf-price">Price (USD)</label>
          <input id="pf-price" type="number" min={0} required value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        </div>
        <div className="field" style={{ flex: 1, minWidth: 100 }}>
          <label htmlFor="pf-stock">Stock</label>
          <input id="pf-stock" type="number" min={0} required value={stock} onChange={(e) => setStock(Number(e.target.value))} />
        </div>
        <div className="field" style={{ flex: 1, minWidth: 140 }}>
          <label htmlFor="pf-cat">Category</label>
          <select id="pf-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="braking">Braking</option>
            <option value="chassis">Chassis</option>
            <option value="powertrain">Powertrain</option>
            <option value="aero">Aero</option>
            <option value="cockpit">Cockpit</option>
          </select>
        </div>
      </div>
      <p className="muted">Full product editing (finishes, spec stats, overview) is handled through the API seed data; this form covers the fields the admin API exposes for quick edits.</p>
      <AsyncButton loading={saving}>{product ? 'Save changes' : 'Create product'}</AsyncButton>
    </form>
  );
}
