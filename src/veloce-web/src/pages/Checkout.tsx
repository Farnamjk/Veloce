// Checkout: shipping form (incl. email), sandbox card form with the 4242
// prefill hint and a clear "Sandbox — no real payment" note, order review,
// place order → confirmation.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError, getGuestToken } from '../api/client';
import { useAuth, useCart, useToast } from '../store/AppContext';
import { money } from '../data/catalog';
import { AsyncButton, Reveal } from '../components/ui';

export default function Checkout() {
  const { cart, clear, refresh } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [fullName, setFullName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardholderName, setCardholderName] = useState(user?.name ?? '');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);

  // Progress choreography: the three steps light up as each part is filled in.
  const shippingDone = fullName.trim() !== '' && email.trim() !== '' && addressLine1.trim() !== '' && city.trim() !== '' && postalCode.trim() !== '' && country.trim() !== '';
  const paymentDone = cardNumber.replace(/\D/g, '').length >= 15 && cardholderName.trim() !== '' && expiry.trim() !== '' && cvc.trim() !== '';
  const currentStep = !shippingDone ? 0 : !paymentDone ? 1 : 2;
  const steps = ['Shipping', 'Payment', 'Review'];

  const placeOrder = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 15) { setError('Enter a card number (sandbox: 4242 4242 4242 4242).'); return; }
    const last4 = digits.slice(-4);
    const cardToken = digits.endsWith('0002') ? 'tok_visa_0002' : 'tok_visa_4242';
    setPlacing(true);
    try {
      const order = await api.checkout({
        shipping: { fullName, email, addressLine1, addressLine2, city, postalCode, country },
        payment: { method: 'sandbox-card', cardLast4: last4, cardholderName, cardToken },
        guestToken: getGuestToken(),
      });
      await clear();
      await refresh();
      toast('Order placed — thank you.');
      navigate(`/order-confirmation/${order.id}`, { state: { number: order.number } });
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setError('Payment declined (sandbox). The test card ending 0002 is always declined — try 4242 4242 4242 4242.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not place the order.');
      }
    } finally {
      setPlacing(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="container section-tight">
        <div className="empty-state">
          <p>Your cart is empty — there is nothing to check out.</p>
          <motion.button className="btn" whileTap={{ scale: 0.97 }} onClick={() => navigate('/shop')}>Browse the collection</motion.button>
        </div>
      </div>
    );
  }

  return (
    <div className="container section-tight" style={{ maxWidth: 760 }}>
      <Reveal variant="up">
        <p className="eyebrow">Checkout</p>
        <h1 style={{ fontSize: 44 }}>Place your order</h1>
        <p style={{ color: 'var(--muted)' }}>One calm column, three steps. Nothing else on the page asks for your attention.</p>
      </Reveal>
      <motion.div
        className="checkout-steps"
        initial={{ opacity: 0.01, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        role="list"
        aria-label="Checkout progress"
      >
        {steps.map((label, i) => (
          <motion.div
            key={label}
            role="listitem"
            className={`checkout-step ${i < currentStep || (i === 2 && shippingDone && paymentDone) ? 'done' : i === currentStep ? 'current' : ''}`}
            initial={{ opacity: 0.01 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 + i * 0.18 }}
          >
            {i + 1}. {label}
          </motion.div>
        ))}
      </motion.div>
      {!user && (
        <div className="info-box">
          You are checking out as a guest. <Link to="/login" className="link">Sign in</Link> to keep this order in your account, or continue below — your email is all we need to track it.
        </div>
      )}
      {error && <div className="error-box">{error}</div>}
      <form onSubmit={(e) => void placeOrder(e)}>
        <motion.div initial={{ opacity: 0.01, y: 24, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.55, delay: 0.1, ease: 'easeOut' }}>
          <div className="form-card" style={{ marginBottom: 24 }}>
            <h3>1 · Shipping {shippingDone && <span style={{ color: 'var(--success)', fontSize: 16 }}>✓ complete</span>}</h3>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="fullName">Full name</label>
                  <input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
                </div>
                <div className="field">
                  <label htmlFor="email">Email</label>
                  <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                  <div className="hint">Used for order tracking and confirmation.</div>
                </div>
              </div>
              <div className="field">
                <label htmlFor="address1">Address line 1</label>
                <input id="address1" required value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} autoComplete="address-line1" />
              </div>
              <div className="field">
                <label htmlFor="address2">Address line 2 (optional)</label>
                <input id="address2" value={addressLine2} onChange={(e) => setAddressLine2(e.target.value)} autoComplete="address-line2" />
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="city">City</label>
                  <input id="city" required value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" />
                </div>
                <div className="field">
                  <label htmlFor="postal">Postal code</label>
                  <input id="postal" required value={postalCode} onChange={(e) => setPostalCode(e.target.value)} autoComplete="postal-code" />
                </div>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="country">Country</label>
                <input id="country" required value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" />
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0.01, y: 24, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.55, delay: 0.25, ease: 'easeOut' }}>
            <div className="form-card" style={{ marginBottom: 24 }}>
              <h3>2 · Payment {paymentDone && <span style={{ color: 'var(--success)', fontSize: 16 }}>✓ complete</span>}</h3>
              <span className="sandbox-note">Sandbox — no real payment. No real money moves; test cards only.</span>
              <div className="field">
                <label htmlFor="card">Card number</label>
                <input
                  id="card"
                  inputMode="numeric"
                  required
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/[^\d ]/g, '').slice(0, 19))}
                  autoComplete="cc-number"
                />
                <div className="hint">Sandbox test card: <b style={{ color: 'var(--ink-2)' }}>4242 4242 4242 4242</b> — approved. A card ending 0002 is declined on purpose.</div>
              </div>
              <div className="field">
                <label htmlFor="cardholder">Cardholder name</label>
                <input id="cardholder" required value={cardholderName} onChange={(e) => setCardholderName(e.target.value)} autoComplete="cc-name" />
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="expiry">Expiry (MM/YY)</label>
                  <input id="expiry" required placeholder="12/28" value={expiry} onChange={(e) => setExpiry(e.target.value.slice(0, 5))} autoComplete="cc-exp" />
                </div>
                <div className="field">
                  <label htmlFor="cvc">CVC</label>
                  <input id="cvc" inputMode="numeric" required placeholder="123" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))} autoComplete="cc-csc" />
                </div>
              </div>
              <p className="muted" style={{ margin: 0 }}>Only the last 4 digits and a sandbox token leave this page — never the full card number.</p>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0.01, y: 24, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.55, delay: 0.4, ease: 'easeOut' }}>
            <div className="form-card" style={{ background: 'var(--green)', borderColor: 'var(--green)' }}>
              <h3 style={{ color: 'var(--green-ink)' }}>3 · Order review</h3>
              {cart.items.map((item) => (
                <div className="summary-row" key={item.id} style={{ borderColor: 'rgba(242,239,233,.16)' }}>
                  <span style={{ color: 'var(--green-ink)' }}>{item.name}{item.finish ? ` · ${item.finish}` : ''} × {item.qty}</span>
                  <span style={{ color: 'var(--green-ink)' }}>{money(item.lineTotal)}</span>
                </div>
              ))}
              <div className="summary-row" style={{ borderColor: 'rgba(242,239,233,.16)' }}><span style={{ color: 'var(--green-muted)' }}>Shipping</span><span style={{ color: 'var(--green-ink)' }}>Free</span></div>
              <div className="summary-row total" style={{ borderBottom: 0 }}><span style={{ color: 'var(--green-ink)' }}>Total</span><motion.span key={cart.subtotal} initial={{ scale: 1.15 }} animate={{ scale: 1 }} style={{ color: 'var(--accent)' }}>{money(cart.subtotal)}</motion.span></div>
              <AsyncButton loading={placing} className="btn-block" style={{ marginTop: 24 }}>
                Place order — {money(cart.subtotal)}
              </AsyncButton>
              <p style={{ color: 'var(--green-muted)', marginTop: 16, marginBottom: 0, fontSize: 14 }}>
                By placing this order you agree to the 5-year warranty and the sandbox terms above.
              </p>
            </div>
          </motion.div>
      </form>
    </div>
  );
}
