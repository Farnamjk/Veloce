// Configurator: Brake kit tab (CCB—X, 5 option groups, live total, save,
// add to cart) and Full kit tab (5 kit products, finish pickers, live total
// with 5% bundle discount, add kit to cart).
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../api/client';
import { BRAKE_KIT_BASE, BRAKE_KIT_GROUPS, FINISH_COLOR, KIT_SLUGS, PRODUCTS, deltaLabel, money } from '../data/catalog';
import { useAuth, useCart, useToast } from '../store/AppContext';
import { AsyncButton, Reveal } from '../components/ui';
import ProductViewer from '../components/ProductViewer';

type Tab = 'brake' | 'kit';

export default function Configure() {
  const [tab, setTab] = useState<Tab>('brake');
  return (
    <div className="container section-tight">
      <Reveal variant="up">
        <p className="eyebrow">Configurator</p>
        <h1 style={{ fontSize: 44 }}>Build your complete kit</h1>
        <p style={{ maxWidth: 640 }}>Your car, re-engineered. Configure the brake kit piece by piece, or assemble the full five-system kit and save 5%.</p>
      </Reveal>

      <div className="tabs" role="tablist">
        {([['brake', 'Brake kit'], ['kit', 'Full kit']] as [Tab, string][]).map(([key, label]) => (
          <motion.button
            key={key}
            className={`tab ${tab === key ? 'active' : ''}`}
            whileTap={{ scale: 0.97 }}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
            {tab === key && <motion.span className="tab-underline" layoutId="tab-underline" style={{ left: 0, right: 0 }} />}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0.01, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          {tab === 'brake' ? <BrakeKit /> : <FullKit />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function BrakeKit() {
  const [sel, setSel] = useState<Record<string, string>>({
    finish: 'rosso', rotor: 'r410', pads: 'street', lines: 'steel', service: 'std',
  });
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  // Last-snapped part: the build-up chip that pops as each choice snaps on.
  const [lastSnap, setLastSnap] = useState<string | null>(null);
  const { addItem } = useCart();
  const { user } = useAuth();
  const toast = useToast();

  const pick = (groupKey: string, optKey: string, optName: string) => {
    setSel((s) => ({ ...s, [groupKey]: optKey }));
    setLastSnap(optName);
    window.setTimeout(() => setLastSnap((cur) => (cur === optName ? null : cur)), 1600);
  };

  const total = useMemo(() => {
    let t = BRAKE_KIT_BASE;
    for (const g of BRAKE_KIT_GROUPS) {
      const opt = g.options.find((o) => o.key === sel[g.key]);
      if (opt) t += opt.priceDelta;
    }
    return t;
  }, [sel]);

  const finishColor = FINISH_COLOR[sel.finish] ?? '#D92323';
  const chosen = BRAKE_KIT_GROUPS.map((g) => ({
    group: g.label,
    option: g.options.find((o) => o.key === sel[g.key]),
  }));

  const save = async () => {
    if (!user) { toast('Sign in to save configurations.', 'info'); return; }
    setSaving(true);
    try {
      await api.saveConfiguration('CCB—X Brake Kit', 'brake-kit', { selections: sel, totalPrice: total });
      toast('Configuration saved to your account.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save configuration.', 'info');
    } finally { setSaving(false); }
  };

  const addToCart = async () => {
    setAdding(true);
    try {
      // Try the server-side endpoint first; fall back to a cart line with configuration.
      try {
        await api.request('/api/configurator/brake-kit/add-to-cart', {
          method: 'POST',
          body: JSON.stringify({ ...sel, qty: 1 }),
        });
      } catch {
        const finishName = BRAKE_KIT_GROUPS[0].options.find((o) => o.key === sel.finish)?.name;
        await addItem('ccb-x', finishName, 1, { kind: 'brake-kit', selections: sel, totalPrice: total });
        return;
      }
      toast('Brake kit added to cart.');
    } finally { setAdding(false); }
  };

  return (
    <div className="two-col">
      <div>
        {BRAKE_KIT_GROUPS.map((g, gi) => (
          <Reveal key={g.key} variant={gi % 2 === 0 ? 'left' : 'right'}>
            <div className="opt-group">
              <h3>{g.label}</h3>
              <div className="opt-list">
                {g.options.map((o) => (
                  <motion.button
                    key={o.key}
                    className={`opt-card ${sel[g.key] === o.key ? 'active' : ''}`}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => pick(g.key, o.key, o.name)}
                    aria-pressed={sel[g.key] === o.key}
                  >
                    <span><b>{o.name}</b><span>{o.sub}</span></span>
                    <span className="delta">{deltaLabel(o.priceDelta)}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <div className="summary-card">
        <h3>CCB—X Brake Kit</h3>
        <p className="muted">Base {money(BRAKE_KIT_BASE)} · one axle set</p>
        {/* Live build-up: the brake re-finishes as parts snap on, and a chip
            pops each time a choice snaps into the build. */}
        <div className="build-stage">
          <ProductViewer type="brake" finishColor={finishColor} height={240} autoRotate={false} />
        </div>
        <div style={{ minHeight: 44, marginBottom: 12 }}>
          <AnimatePresence mode="wait">
            {lastSnap && (
              <motion.div
                key={lastSnap}
                initial={{ scale: 0.6, opacity: 0.01, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--green)', color: 'var(--green-ink)', padding: '10px 14px', borderRadius: 'var(--radius)', fontSize: 14, fontWeight: 600 }}
              >
                <span style={{ color: 'var(--accent)', fontSize: 16 }}>✓</span> Snapped on — {lastSnap}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16 }}>
          <span className="swatch" style={{ background: finishColor, width: 28, height: 28 }} />
          <span>{BRAKE_KIT_GROUPS[0].options.find((o) => o.key === sel.finish)?.name}</span>
        </div>
        {chosen.map(({ group, option }) => (
          <div className="summary-row" key={group}>
            <span>{group}</span>
            <span>{option?.name} {option && option.priceDelta !== 0 ? `(${deltaLabel(option.priceDelta)})` : ''}</span>
          </div>
        ))}
        <div className="summary-row total"><span>Total</span><span>{money(total)}</span></div>
        <div style={{ display: 'grid', gap: 12, marginTop: 24 }}>
          <AsyncButton loading={adding} onClick={() => void addToCart()}>Add kit to cart — {money(total)}</AsyncButton>
          <AsyncButton loading={saving} className="btn-ghost" onClick={() => void save()}>Save configuration</AsyncButton>
        </div>
        {!user && <p className="muted" style={{ marginTop: 16, marginBottom: 0 }}>Sign in to save this configuration to your account.</p>}
      </div>
    </div>
  );
}

function FullKit() {
  const kitProducts = KIT_SLUGS.map((s) => PRODUCTS.find((p) => p.slug === s)!).filter(Boolean);
  const [included, setIncluded] = useState<Record<string, boolean>>(() => Object.fromEntries(KIT_SLUGS.map((s) => [s, true])));
  const [finishes, setFinishes] = useState<Record<string, number>>(() => Object.fromEntries(KIT_SLUGS.map((s) => [s, 0])));
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(KIT_SLUGS.map((s) => [s, 1])));
  const [adding, setAdding] = useState(false);
  const { addItem } = useCart();
  const toast = useToast();

  const lines = kitProducts
    .filter((p) => included[p.slug])
    .map((p) => {
      const f = p.finishes[finishes[p.slug] ?? 0] ?? p.finishes[0];
      const unit = p.price + f.delta;
      return { product: p, finish: f, qty: qty[p.slug] ?? 1, unit, lineTotal: unit * (qty[p.slug] ?? 1) };
    });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const allFive = KIT_SLUGS.every((s) => included[s]);
  const discount = allFive ? Math.round(subtotal * 0.05) : 0;
  const total = subtotal - discount;

  const addKit = async () => {
    setAdding(true);
    try {
      // Server-side price check (best effort), then add one line per kit item.
      try {
        await api.kitPrice(lines.map((l) => ({ productSlug: l.product.slug, finish: l.finish.name, qty: l.qty })));
      } catch { /* offline — local math already shown */ }
      for (const l of lines) {
        await addItem(l.product.slug, l.finish.name, l.qty, { kind: 'kit', bundleDiscount: discount > 0 });
      }
      toast(allFive ? `Full kit added — 5% bundle discount applied (${money(discount)} off).` : 'Kit added to cart.');
    } finally { setAdding(false); }
  };

  return (
    <div className="two-col">
      <div>
        {kitProducts.map((p, i) => (
          <Reveal key={p.slug} variant={i % 2 === 0 ? 'left' : 'right'}>
            <div className={`kit-item ${!included[p.slug] ? 'off' : ''}`}>
              <input
                type="checkbox"
                className="checkbox"
                checked={included[p.slug]}
                onChange={(e) => setIncluded((s) => ({ ...s, [p.slug]: e.target.checked }))}
                aria-label={`Include ${p.short}`}
              />
              <div className="grow">
                <b>{p.short}</b>
                <p className="muted" style={{ margin: '4px 0 0' }}>{p.desc}</p>
              </div>
              <select
                value={finishes[p.slug] ?? 0}
                onChange={(e) => setFinishes((s) => ({ ...s, [p.slug]: Number(e.target.value) }))}
                aria-label={`Finish for ${p.short}`}
                disabled={!included[p.slug]}
              >
                {p.finishes.map((f, fi) => (
                  <option key={f.name} value={fi}>{f.name} {f.delta !== 0 ? `(${deltaLabel(f.delta)})` : ''}</option>
                ))}
              </select>
              <div className="qty-stepper">
                <motion.button whileTap={{ scale: 0.9 }} onClick={() => setQty((s) => ({ ...s, [p.slug]: Math.max(1, (s[p.slug] ?? 1) - 1) }))} aria-label="Decrease quantity">−</motion.button>
                <span>{qty[p.slug] ?? 1}</span>
                <motion.button whileTap={{ scale: 0.9 }} onClick={() => setQty((s) => ({ ...s, [p.slug]: (s[p.slug] ?? 1) + 1 }))} aria-label="Increase quantity">+</motion.button>
              </div>
              <b className="price">{money((p.price + (p.finishes[finishes[p.slug] ?? 0]?.delta ?? 0)) * (qty[p.slug] ?? 1))}</b>
            </div>
          </Reveal>
        ))}
      </div>
      <div className="summary-card">
        <h3>Your full kit</h3>
        <p className="muted">{lines.length} of 5 systems selected{allFive ? ' — bundle discount applies' : ' — add all five for 5% off'}</p>
        {lines.map((l) => (
          <div className="summary-row" key={l.product.slug}>
            <span>{l.product.short} · {l.finish.name} × {l.qty}</span>
            <span>{money(l.lineTotal)}</span>
          </div>
        ))}
        <div className="summary-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
        {discount > 0 && <div className="summary-row"><span>Bundle discount (5%)</span><span>−{money(discount)}</span></div>}
        <div className="summary-row total"><span>Total</span><motion.span key={total} initial={{ scale: 1.2, color: 'var(--brass)' }} animate={{ scale: 1, color: 'var(--accent)' }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>{money(total)}</motion.span></div>
        <AsyncButton loading={adding} className="btn-block" disabled={lines.length === 0} onClick={() => void addKit()} style={{ marginTop: 24 }}>
          Add kit to cart — {money(total)}
        </AsyncButton>
      </div>
    </div>
  );
}
