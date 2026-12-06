// Site chrome: header (nav + search + animated badges + scroll progress),
// cart drawer (React portal at document-body level, z-index 300+ — ABOVE
// the sticky header and every WebGL canvas), footer, API-down banner.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth, useCart } from '../store/AppContext';
import { money } from '../data/catalog';

const NAV = [
  { to: '/', label: 'Featured', end: true },
  { to: '/shop', label: 'Store' },
  { to: '/configure', label: 'Configure' },
  { to: '/workshop', label: 'Workshop' },
  { to: '/stories', label: 'Field Notes' },
  { to: '/track', label: 'Track order' },
];

export function Header() {
  const { cart, drawerOpen, setDrawerOpen, bump } = useCart();
  const { user, logout } = useAuth();
  const [q, setQ] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  return (
    <header className="header">
      <div className="container header-inner">
        <motion.button
          className="icon-btn mobile-nav-toggle"
          onClick={() => setNavOpen((v) => !v)}
          whileTap={{ scale: 0.97 }}
          aria-label="Toggle navigation"
        >
          ☰
        </motion.button>
        <Link to="/" className="logo">VELOCE<span>.</span></Link>
        <nav className={`nav ${navOpen ? 'open' : ''}`} aria-label="Primary">
          {NAV.map((n) => (
            <motion.span key={n.to} whileTap={{ scale: 0.97 }}>
              <NavLink to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')} onClick={() => setNavOpen(false)}>
                {n.label}
              </NavLink>
            </motion.span>
          ))}
          {user?.role === 'Admin' && (
            <motion.span whileTap={{ scale: 0.97 }}>
              <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>Admin</NavLink>
            </motion.span>
          )}
        </nav>
        <div className="header-actions">
          <form
            className="header-search"
            onSubmit={(e) => { e.preventDefault(); navigate(`/shop?search=${encodeURIComponent(q)}`); }}
          >
            <span aria-hidden="true">⌕</span>
            <input type="search" placeholder="Search parts…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search parts" />
          </form>
          {user ? (
            <>
              <motion.span whileTap={{ scale: 0.97 }}>
                <Link to="/account" className="icon-btn" aria-label="My account" title={user.name}>◉</Link>
              </motion.span>
              <motion.button className="btn btn-ghost btn-sm" whileTap={{ scale: 0.97 }} onClick={logout}>Sign out</motion.button>
            </>
          ) : (
            <motion.span whileTap={{ scale: 0.97 }}>
              <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
            </motion.span>
          )}
          <motion.button
            className="icon-btn"
            whileTap={{ scale: 0.97 }}
            onClick={() => setDrawerOpen(true)}
            aria-label={`Open cart, ${cart.itemCount} items`}
          >
            🛒
            <AnimatePresence>
              {cart.itemCount > 0 && (
                <motion.span
                  key={bump}
                  className="badge"
                  initial={{ scale: 0.4 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                >
                  {cart.itemCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
      <motion.div className="progress-bar" style={{ scaleX: progress, width: '100%' }} />
      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </header>
  );
}

function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { cart, updateQty, removeItem } = useCart();
  const navigate = useNavigate();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  // Rendered via a portal at document-body level so no ancestor stacking
  // context (sticky header backdrop-filter, WebGL canvases) can trap or
  // cover it. Backdrop z-300, panel z-301 — above everything on the page.
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="drawer-backdrop" style={{ zIndex: 300 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            className="drawer"
            style={{ zIndex: 301 }}
            role="dialog"
            aria-label="Shopping cart"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          >
            <div className="drawer-head">
              <h3 style={{ margin: 0 }}>Your cart ({cart.itemCount})</h3>
              <motion.button className="icon-btn" whileTap={{ scale: 0.97 }} onClick={onClose} aria-label="Close cart">✕</motion.button>
            </div>
            <div className="drawer-body">
              {cart.items.length === 0 ? (
                <div className="empty-state">
                  <p>Your cart is empty.</p>
                  <motion.button className="btn btn-ghost btn-sm" whileTap={{ scale: 0.97 }} onClick={() => { onClose(); navigate('/shop'); }}>
                    Browse the collection
                  </motion.button>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div className="cart-line" key={item.id}>
                    <div className="grow">
                      <h4>{item.name}</h4>
                      <p className="muted">{item.finish ? `${item.finish} · ` : ''}{money(item.unitPrice)} each</p>
                      <div className="qty-stepper" style={{ marginTop: 8 }}>
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => void updateQty(item.id, item.qty - 1)} aria-label="Decrease quantity">−</motion.button>
                        <span>{item.qty}</span>
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => void updateQty(item.id, item.qty + 1)} aria-label="Increase quantity">+</motion.button>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="line-total">{money(item.lineTotal)}</div>
                      <motion.button
                        className="link"
                        style={{ background: 'none', border: 0, padding: 0, fontSize: 14, color: 'var(--muted)', marginTop: 8 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => void removeItem(item.id)}
                      >
                        Remove
                      </motion.button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {cart.items.length > 0 && (
              <div className="drawer-foot">
                <div className="summary-row total" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 12, marginBottom: 16 }}>
                  <span>Subtotal</span><span>{money(cart.subtotal)}</span>
                </div>
                <motion.button
                  className="btn btn-block"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { onClose(); navigate('/checkout'); }}
                >
                  Checkout →
                </motion.button>
                <motion.button
                  className="btn btn-ghost btn-block"
                  style={{ marginTop: 12 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { onClose(); navigate('/cart'); }}
                >
                  View full cart
                </motion.button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="logo" style={{ marginBottom: 16 }}>VELOCE<span>.</span></div>
            <p style={{ maxWidth: 360 }}>Precision in motion. Premium automotive components, engineered in the test cell and built to be driven — hard.</p>
          </div>
          <div>
            <h4>Store</h4>
            <ul>
              <li><Link to="/shop">The Collection</Link></li>
              <li><Link to="/configure">Configurator</Link></li>
              <li><Link to="/workshop">Workshop — Backstage</Link></li>
              <li><Link to="/shop?category=braking">Braking</Link></li>
              <li><Link to="/shop?category=aero">Aero</Link></li>
            </ul>
          </div>
          <div>
            <h4>Support</h4>
            <ul>
              <li><Link to="/track">Track your order</Link></li>
              <li><Link to="/stories">Field Notes</Link></li>
              <li><Link to="/stories/fitment-guide">Fitment guide</Link></li>
              <li><Link to="/stories/warranty-5-years">Warranty — 5 years</Link></li>
            </ul>
          </div>
          <div>
            <h4>Account</h4>
            <ul>
              <li><Link to="/account">My account</Link></li>
              <li><Link to="/login">Sign in</Link></li>
              <li><Link to="/register">Create account</Link></li>
              <li><Link to="/cart">Cart</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 VELOCE — a fictional premium automotive parts brand. Demo store; no real payments.</span>
          <span>Numbers first. Opinions later.</span>
        </div>
      </div>
    </footer>
  );
}

export function ApiBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="api-banner">
      The VELOCE API is currently unreachable — showing the built-in catalog and a local cart. Live data will return when the API is running.
    </div>
  );
}
