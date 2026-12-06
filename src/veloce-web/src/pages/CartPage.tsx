// Cart page (the drawer covers the site-wide mini cart).
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../store/AppContext';
import { money } from '../data/catalog';
import { BackButton, Reveal } from '../components/ui';

export default function CartPage() {
  const { cart, updateQty, removeItem, clear } = useCart();
  const navigate = useNavigate();
  return (
    <div className="container section-tight">
      <BackButton to="/shop" label="The Collection" />
      <Reveal variant="up">
        <p className="eyebrow">Your cart</p>
        <h1 style={{ fontSize: 44 }}>Cart</h1>
      </Reveal>
      {cart.items.length === 0 ? (
        <div className="empty-state">
          <p>Your cart is empty.</p>
          <motion.button className="btn" whileTap={{ scale: 0.97 }} onClick={() => navigate('/shop')}>Browse the collection</motion.button>
        </div>
      ) : (
        <div className="two-col">
          <div>
            {cart.items.map((item, i) => (
              // Lines slide in from the right, like the drawer they came from.
              <motion.div key={item.id} layout initial={{ opacity: 0.01, x: 64 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, delay: i * 0.08, ease: 'easeOut' }}>
                <div className="cart-line">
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
              </motion.div>
            ))}
            <motion.button
              className="link"
              style={{ background: 'none', border: 0, padding: 0, marginTop: 20, fontSize: 15 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => void clear()}
            >
              Clear cart
            </motion.button>
          </div>
          <div className="summary-card">
            <h3>Order summary</h3>
            <div className="summary-row"><span>Items</span><span>{cart.itemCount}</span></div>
            <div className="summary-row"><span>Shipping</span><span>Calculated at checkout</span></div>
            <div className="summary-row total"><span>Subtotal</span><span>{money(cart.subtotal)}</span></div>
            <motion.button className="btn btn-block" style={{ marginTop: 24 }} whileTap={{ scale: 0.97 }} onClick={() => navigate('/checkout')}>
              Proceed to checkout →
            </motion.button>
            <p className="muted" style={{ marginTop: 16, marginBottom: 0 }}>
              <Link to="/shop" className="link">Continue shopping</Link>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
