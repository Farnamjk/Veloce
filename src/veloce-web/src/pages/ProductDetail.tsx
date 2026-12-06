// Product detail: 3D viewer, finish selector (live price + live material),
// spec stat, overview, stock, qty stepper, add-to-cart animation + toast +
// cart badge bump, wishlist toggle.
// Signature entrance: the model rotates as you SCROLL (scrubbed rotation),
// spec callouts point at real details on the model, and a dark-green
// exploded-view section pulls the part apart as you scroll.
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { MODEL_TYPE, PRODUCTS, VEHICLES, deltaLabel, money } from '../data/catalog';
import type { ProductDetail } from '../data/catalog';
import { useCart, useToast, useWishlist } from '../store/AppContext';
import { AsyncButton, BackButton, Reveal } from '../components/ui';
import ProductViewer from '../components/ProductViewer';
import { gsap, prefersReducedMotion } from '../motion';

/** Spec callouts — each points at a real modelled detail (percent of the
 *  viewer stage). One line of craft per part, not marketing copy. */
const CALLOUTS: Record<string, { x: number; y: number; label: string }[]> = {
  brake: [
    { x: 30, y: 28, label: 'Drilled rotor — 24 holes' },
    { x: 70, y: 24, label: '6-piston monobloc caliper' },
    { x: 44, y: 66, label: 'Ventilation vanes' },
    { x: 50, y: 50, label: 'Hub bolt circle' },
  ],
  wheel: [
    { x: 50, y: 28, label: 'Forged spokes, machined faces' },
    { x: 50, y: 50, label: 'Lug nuts + brass centre cap' },
    { x: 82, y: 50, label: 'Machined rim lip' },
    { x: 72, y: 76, label: 'Valve stem' },
  ],
  exhaust: [
    { x: 28, y: 48, label: 'TIG weld beads' },
    { x: 56, y: 18, label: 'Active valve' },
    { x: 90, y: 50, label: 'Perforated tip' },
  ],
  turbo: [
    { x: 50, y: 50, label: 'Compressor blades' },
    { x: 28, y: 30, label: 'Volute vanes' },
    { x: 66, y: 14, label: 'Oil feed line' },
  ],
  wing: [
    { x: 50, y: 14, label: 'Gurney flap' },
    { x: 30, y: 72, label: 'Swan-neck mounts' },
    { x: 86, y: 50, label: 'Endplate bolts' },
  ],
  seat: [
    { x: 50, y: 24, label: 'Harness pass-throughs' },
    { x: 24, y: 62, label: 'Contrast stitching' },
    { x: 72, y: 62, label: 'Carbon shell' },
  ],
  coilover: [
    { x: 50, y: 50, label: 'Spring helix' },
    { x: 82, y: 28, label: 'Remote reservoir' },
    { x: 50, y: 76, label: 'Perch adjusters' },
  ],
  'steering-wheel': [
    { x: 50, y: 10, label: 'Shift-light strip' },
    { x: 18, y: 56, label: 'Paddle shifters' },
    { x: 82, y: 50, label: 'Alcantara grips' },
  ],
  intercooler: [
    { x: 50, y: 50, label: 'Bar-and-plate fins' },
    { x: 14, y: 50, label: 'Cast end tanks' },
    { x: 32, y: 30, label: 'Weld seams' },
  ],
  manifold: [
    { x: 50, y: 62, label: 'Equal-length runners' },
    { x: 86, y: 24, label: 'Throttle body' },
    { x: 50, y: 30, label: 'Velocity trumpets' },
  ],
  differential: [
    { x: 50, y: 50, label: 'Ring-gear teeth' },
    { x: 50, y: 30, label: 'Clutch plate stack' },
    { x: 50, y: 86, label: 'Pinion gear' },
  ],
  headlight: [
    { x: 50, y: 34, label: 'Matrix LED row — 84 segments' },
    { x: 34, y: 66, label: 'Projector lenses' },
    { x: 50, y: 86, label: 'DRL strip' },
  ],
};

export default function ProductDetailPage() {
  const { slug = '' } = useParams();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [finishIdx, setFinishIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const { addItem } = useCart();
  const { slugs, toggle } = useWishlist();
  const toast = useToast();
  const [activeCallout, setActiveCallout] = useState<number | null>(null);
  const scrubRef = useRef(0);
  const explodeRef = useRef(0);
  const pdpRef = useRef<HTMLDivElement>(null);
  const explodeRef2 = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    setFinishIdx(0);
    setQty(1);
    api.product(slug)
      .then((p) => { setProduct(p); setLoading(false); })
      .catch((e: unknown) => {
        const local = PRODUCTS.find((p) => p.slug === slug);
        if (local) { setProduct(local); setLoading(false); return; }
        setError(e instanceof ApiError && e.status === 404 ? 'That product does not exist.' : e instanceof Error ? e.message : 'Could not load the product.');
        setLoading(false);
      });
  }, [slug]);

  // Scroll choreography: the main model rotates as the page scrolls, and
  // the exploded-view section pulls the part apart as it enters.
  useEffect(() => {
    if (loading || !product || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      if (pdpRef.current) {
        gsap.to(scrubRef, {
          current: 1, ease: 'none',
          scrollTrigger: { trigger: pdpRef.current, start: 'top 15%', end: 'bottom 25%', scrub: 0.6 },
        });
      }
      if (explodeRef2.current) {
        gsap.to(explodeRef, {
          current: 1, ease: 'none',
          scrollTrigger: { trigger: explodeRef2.current, start: 'top 85%', end: 'bottom 40%', scrub: 0.6 },
        });
      }
    });
    return () => ctx.revert();
  }, [loading, product]);

  if (loading) {
    return (
      <div className="container section-tight">
        <div className="pdp">
          <div className="skeleton" style={{ height: 480 }} />
          <div>
            <div className="skeleton" style={{ height: 20, width: '30%', marginBottom: 16 }} />
            <div className="skeleton" style={{ height: 44, width: '80%', marginBottom: 16 }} />
            <div className="skeleton" style={{ height: 90, width: '100%', marginBottom: 16 }} />
            <div className="skeleton" style={{ height: 52, width: '60%' }} />
          </div>
        </div>
      </div>
    );
  }
  if (error || !product) {
    return (
      <div className="container section-tight">
        <div className="error-box">{error || 'Product not found.'}</div>
        <Link to="/shop" className="link">← Back to the collection</Link>
      </div>
    );
  }

  const finish = product.finishes[finishIdx] ?? product.finishes[0];
  const unitPrice = product.price + (finish?.delta ?? 0);
  const wished = slugs.has(product.slug);
  const inStock = product.stock > 0;
  const lowStock = inStock && product.stock <= 8;

  const addToCart = async () => {
    setAdding(true);
    try {
      await addItem(product.slug, finish?.name, qty);
      toast(`${product.short} added to cart.`);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="container section-tight">
      <BackButton to="/shop" label="The Collection" />
      <div className="pdp" ref={pdpRef}>
        <Reveal variant="scale">
          <div className="viewer-wrap">
            <div className="viewer-stage">
              <ProductViewer type={MODEL_TYPE[product.slug] ?? 'brake'} finishColor={finish?.color ?? '#232326'} height={480} scrub={scrubRef} />
              {/* Spec callouts — tap a dot to name the detail it points at. */}
              {(CALLOUTS[MODEL_TYPE[product.slug] ?? 'brake'] ?? []).map((c, i) => (
                <motion.button
                  key={c.label}
                  className="callout-dot"
                  style={{ left: `${c.x}%`, top: `${c.y}%` }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5 + i * 0.12, type: 'spring', stiffness: 300, damping: 16 }}
                  whileHover={{ scale: 1.25 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setActiveCallout(activeCallout === i ? null : i)}
                  aria-label={c.label}
                >
                  <span className="callout-pulse" />
                  {activeCallout === i && <span className="callout-label">{c.label}</span>}
                </motion.button>
              ))}
            </div>
            <div style={{ padding: 20, borderTop: '1px solid var(--line)' }}>
              <p className="muted" style={{ margin: 0 }}>Live 3D — scroll to turn it, drag to rotate, scroll to zoom. Tap the dots to name the details. The model re-finishes itself as you pick below.</p>
            </div>
          </div>
        </Reveal>

        <Reveal variant="right" delay={0.08}>
          <p className="eyebrow">{product.sku}</p>
          <h1 style={{ fontSize: 40 }}>{product.name}</h1>
          <p style={{ fontSize: 18 }}>{product.desc}</p>

          <div className="spec-stat">
            <b>{product.specStat.value} <i>{product.specStat.unit}</i></b>
            <span>{product.specStat.label}<br /><span className="muted">vs. {product.compareAgainst}</span></span>
          </div>

          <h3 style={{ marginTop: 32 }}>Finish — {finish?.name}</h3>
          <div className="finish-row" role="radiogroup" aria-label="Finish">
            {product.finishes.map((f, i) => (
              <motion.button
                key={f.name}
                className={`finish-opt ${i === finishIdx ? 'active' : ''}`}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setFinishIdx(i)}
                role="radio"
                aria-checked={i === finishIdx}
              >
                <span className="swatch" style={{ background: f.color }} />
                {f.name} · {deltaLabel(f.delta)}
              </motion.button>
            ))}
          </div>

          <p style={{ marginTop: 24 }}>
            <span className="price" style={{ fontSize: 30 }}>{money(unitPrice)}</span>
            <span className="muted"> / {product.unit}{finish && finish.delta !== 0 ? ` · includes ${deltaLabel(finish.delta)} finish` : ''}</span>
          </p>
          <p className={`stock ${lowStock ? 'low' : 'in'}`}>
            {inStock ? (lowStock ? `Only ${product.stock} left in stock` : `${product.stock} in stock`) : 'Out of stock'}
          </p>

          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', margin: '20px 0' }}>
            <div className="qty-stepper">
              <motion.button whileTap={{ scale: 0.9 }} onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</motion.button>
              <motion.span key={qty} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>{qty}</motion.span>
              <motion.button whileTap={{ scale: 0.9 }} onClick={() => setQty((q) => Math.min(product.stock || 99, q + 1))} aria-label="Increase quantity">+</motion.button>
            </div>
            <AsyncButton loading={adding} disabled={!inStock} onClick={() => void addToCart()}>
              Add to cart — {money(unitPrice * qty)}
            </AsyncButton>
            <motion.button
              className="btn btn-ghost"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { void toggle(product.slug); toast(wished ? 'Removed from wishlist.' : 'Saved to your wishlist.', 'info'); }}
              aria-pressed={wished}
            >
              {wished ? '♥ Saved' : '♡ Wishlist'}
            </motion.button>
          </div>

          <h3>Overview</h3>
          <p>{product.overview}</p>

          <table className="meta-table">
            <tbody>
              <tr><td>SKU</td><td>{product.sku}</td></tr>
              <tr><td>System</td><td>{product.system}</td></tr>
              <tr><td>Material</td><td>{product.material}</td></tr>
              <tr><td>Weight</td><td>{product.weightKg} kg</td></tr>
              <tr><td>Unit</td><td>{product.unit}</td></tr>
              <tr><td>Fits</td><td>{product.vehicles.map((v) => VEHICLES.find((x) => x.slug === v)?.name ?? v).join(' · ')}</td></tr>
            </tbody>
          </table>
        </Reveal>
      </div>

      {/* Exploded view — the part pulls itself apart as you scroll. */}
      <section className="explode-section" ref={explodeRef2} aria-label="Exploded view">
        <Reveal variant="left">
          <p className="eyebrow" style={{ color: 'var(--brass)' }}>Inside the part</p>
          <h2>Pull it apart.</h2>
          <p style={{ maxWidth: 560 }}>Keep scrolling — every piece of the {product.short} separates along the axis it was assembled on, the way it comes apart on the bench.</p>
        </Reveal>
        <div className="explode-grid" style={{ marginTop: 40 }}>
          <div className="explode-stage">
            <ProductViewer type={MODEL_TYPE[product.slug] ?? 'brake'} finishColor={finish?.color ?? '#232326'} height={420} autoRotate={false} explode={explodeRef} />
          </div>
          <div>
            <h3 style={{ marginBottom: 16 }}>What comes apart</h3>
            {(CALLOUTS[MODEL_TYPE[product.slug] ?? 'brake'] ?? []).map((c) => (
              <div key={c.label} style={{ display: 'flex', gap: 12, alignItems: 'baseline', padding: '10px 0', borderBottom: '1px solid rgba(242,239,233,.16)' }}>
                <span style={{ color: 'var(--accent)', fontWeight: 700 }}>—</span>
                <span style={{ color: 'var(--green-ink)', fontSize: 16 }}>{c.label}</span>
              </div>
            ))}
            <p style={{ marginTop: 24 }}>Every piece is machined, fastened or welded by hand — nothing is glued, nothing is hidden.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
