// Order confirmation + order detail (5-step tracking timeline).
// Signature entrance: the timeline is a JOURNEY — a brass-to-orange progress
// bar with a marker that travels the route as the order moves.
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { OrderDetail } from '../api/client';
import { TRACKING_STEPS } from '../data/catalog';
import { money } from '../data/catalog';
import { BackButton, Reveal } from '../components/ui';
import { useAuth } from '../store/AppContext';

/** The journey bar: a route line with a marker that has travelled as far
 *  as the order has. */
export function JourneyBar({ steps }: { steps: { label: string; done: boolean }[] }) {
  const doneCount = steps.filter((s) => s.done).length;
  const pct = steps.length <= 1 ? 100 : ((doneCount - 1) / (steps.length - 1)) * 100;
  const current = steps.find((s) => !s.done);
  return (
    <div>
      <div className="journey-bar" role="img" aria-label={`${doneCount} of ${steps.length} steps complete`}>
        <motion.div
          className="journey-fill"
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(0, pct)}%` }}
          transition={{ duration: 1, delay: 0.3, ease: 'easeInOut' }}
        />
        <motion.div
          className="journey-marker"
          initial={{ left: '0%' }}
          animate={{ left: `${Math.max(0, pct)}%` }}
          transition={{ duration: 1, delay: 0.3, ease: 'easeInOut' }}
        />
      </div>
      <div className="journey-labels">
        <span>Order placed</span>
        <b>{current ? `Now: ${current.label}` : 'Delivered'}</b>
        <span>Delivered</span>
      </div>
    </div>
  );
}

export function Timeline({ steps }: { steps: { step: number; label: string; at: string | null; done: boolean }[] }) {
  const currentIdx = steps.findIndex((s) => !s.done);
  return (
    <ol className="timeline">
      {steps.map((s, i) => (
        <motion.li
          key={s.label}
          className={s.done ? 'done' : i === currentIdx ? 'current' : ''}
          initial={{ opacity: 0.01, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.12, duration: 0.4 }}
        >
          <span className="dot" />
          <div>
            <b>{s.label}</b>
            <span>{s.done ? (s.at ? new Date(s.at).toLocaleString() : 'Completed') : i === currentIdx ? 'In progress' : 'Pending'}</span>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

function fallbackTimeline(status: string) {
  const idx = TRACKING_STEPS.indexOf(status);
  return TRACKING_STEPS.map((label, i) => ({ step: i + 1, label, at: null, done: i < idx || (idx === -1 ? false : i === idx) }));
}

export function OrderConfirmation() {
  const { id = '' } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const guestNumber = (location.state as { number?: string } | null)?.number ?? null;
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    // Guests have no token: GET /api/orders/{id} would 401. They already get
    // the order number + Track link from the fallback card below, so don't
    // fire a request that is guaranteed to fail.
    if (!user) return;
    api.order(id)
      .then(setOrder)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load the order.'));
  }, [id, user]);

  return (
    <div className="container section-tight" style={{ maxWidth: 760 }}>
      <BackButton to="/account" label="My account" />
      <div className="confirm-hero">
        <motion.div className="check" initial={{ scale: 0.4, opacity: 0.01 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>✓</motion.div>
        <Reveal variant="up">
          <h1 style={{ fontSize: 40 }}>Order placed.</h1>
          <p style={{ fontSize: 18 }}>
            Thank you — your order is in production. A confirmation has been sent to your email.
          </p>
        </Reveal>
      </div>
      {error && !guestNumber && <div className="error-box">{error} Your order number will also be in your confirmation email.</div>}
      {guestNumber && !order && (
        <div className="form-card">
          <div className="summary-row"><span>Order number</span><span><b>{guestNumber}</b></span></div>
          <div className="summary-row" style={{ borderBottom: 0 }}><span>Tracking</span><span><Link to="/track" className="link">Track your order →</Link></span></div>
        </div>
      )}
      {order && (
        <div className="form-card">
          <div className="summary-row"><span>Order number</span><span><b>{order.number}</b></span></div>
          <div className="summary-row"><span>Status</span><span className="status-pill done">{order.status}</span></div>
          <div className="summary-row"><span>Total</span><span className="price">{money(order.total)}</span></div>
          <div className="summary-row" style={{ borderBottom: 0 }}><span>Placed</span><span>{new Date(order.createdAt).toLocaleString()}</span></div>
          <h3 style={{ marginTop: 24 }}>Tracking</h3>
          <JourneyBar steps={order.timeline?.length ? order.timeline : fallbackTimeline(order.status)} />
          <Timeline steps={order.timeline?.length ? order.timeline : fallbackTimeline(order.status)} />
          <div style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap' }}>
            <motion.span whileTap={{ scale: 0.97 }}><Link to={`/orders/${order.id}`} className="btn btn-ghost btn-sm">Track this order</Link></motion.span>
            <motion.span whileTap={{ scale: 0.97 }}><Link to="/shop" className="btn btn-sm">Continue shopping</Link></motion.span>
          </div>
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { id = '' } = useParams();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    api.order(id)
      .then(setOrder)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load the order.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="container section-tight">
        <div className="skeleton" style={{ height: 40, width: '50%', marginBottom: 24 }} />
        <div className="skeleton" style={{ height: 300 }} />
      </div>
    );
  }
  if (error || !order) {
    return (
      <div className="container section-tight">
        <BackButton to="/account" label="My account" />
        <div className="error-box">{error || 'Order not found.'}</div>
      </div>
    );
  }
  return (
    <div className="container section-tight">
      <BackButton to="/account" label="My account" />
      <Reveal variant="up">
        <p className="eyebrow">Order {order.number}</p>
        <h1 style={{ fontSize: 40 }}>Tracking</h1>
      </Reveal>
      <JourneyBar steps={order.timeline?.length ? order.timeline : fallbackTimeline(order.status)} />
      <div className="two-col">
        <div>
          <div className="form-card" style={{ marginBottom: 24 }}>
            <h3>Timeline</h3>
            <Timeline steps={order.timeline?.length ? order.timeline : fallbackTimeline(order.status)} />
          </div>
          {order.shipping && (
            <div className="form-card">
              <h3>Shipping to</h3>
              <p style={{ marginBottom: 0 }}>
                {order.shipping.fullName}<br />
                {order.shipping.addressLine1}<br />
                {order.shipping.city} {order.shipping.postalCode}<br />
                {order.shipping.country}
              </p>
            </div>
          )}
        </div>
        <div className="summary-card">
          <h3>Order summary</h3>
          <div className="summary-row"><span>Status</span><span className="status-pill done">{order.status}</span></div>
          <div className="summary-row"><span>Placed</span><span>{new Date(order.createdAt).toLocaleString()}</span></div>
          {order.items.map((item, i) => (
            <div className="summary-row" key={`${item.productSlug}-${item.finish ?? ''}-${i}`}>
              <span>{item.name}{item.finish ? ` · ${item.finish}` : ''} × {item.qty}</span>
              <span>{money(item.lineTotal)}</span>
            </div>
          ))}
          <div className="summary-row total"><span>Total</span><span>{money(order.total)}</span></div>
        </div>
      </div>
    </div>
  );
}
