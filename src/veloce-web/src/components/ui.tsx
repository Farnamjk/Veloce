// Shared motion primitives + product card + skeletons.
// Reveals never block content: opacity animates from 0.01, once: true,
// content stays mounted.
import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ProductSummary } from '../data/catalog';
import { MODEL_TYPE, money } from '../data/catalog';
import ProductViewer from './ProductViewer';

export function Reveal({ children, variant = 'up', delay = 0, className }: {
  children: ReactNode;
  variant?: 'up' | 'left' | 'right' | 'scale' | 'fade';
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const initial =
    variant === 'left' ? { opacity: 0.01, x: -36 } :
    variant === 'right' ? { opacity: 0.01, x: 36 } :
    variant === 'scale' ? { opacity: 0.01, scale: 0.96 } :
    variant === 'fade' ? { opacity: 0.01 } :
    { opacity: 0.01, y: 28 };
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-40px' }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
    >
      {children}
    </motion.div>
  );
}

export const staggerItem = {
  hidden: { opacity: 0.01, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

export function ProductCard({ product, index = 0 }: { product: ProductSummary; index?: number }) {
  return (
    <motion.div variants={staggerItem} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }} custom={index}>
      <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.97 }} transition={{ duration: 0.2 }}>
        <Link to={`/product/${product.slug}`} className="product-card" aria-label={product.name}>
          <div className="card-visual">
            <ProductViewer type={MODEL_TYPE[product.slug] ?? 'brake'} finishColor={product.finishes[0]?.color ?? '#232326'} height={220} autoRotate={false} />
          </div>
          <span className="card-cat">{product.categoryLabel} · {product.system}</span>
          <h3 className="card-name">{product.short}</h3>
          <p className="card-desc">{product.desc}</p>
          <div className="swatches" aria-label="Available finishes">
            {product.finishes.slice(0, 5).map((f) => (
              <span key={f.name} className="swatch" style={{ background: f.color }} title={f.name} />
            ))}
          </div>
          <div className="card-foot">
            <span className="price">{money(product.price)} <small>/ {product.unit}</small></span>
            <span className="muted">{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span>
          </div>
        </Link>
      </motion.div>
    </motion.div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="product-card" aria-hidden="true">
      <div className="skeleton" style={{ height: 220 }} />
      <div className="skeleton" style={{ height: 16, width: '40%' }} />
      <div className="skeleton" style={{ height: 24, width: '80%' }} />
      <div className="skeleton" style={{ height: 44, width: '100%' }} />
      <div className="skeleton" style={{ height: 24, width: '55%' }} />
    </div>
  );
}

// ---------- Signature entrances (VELOCE v3) ----------
// Every route opens with its OWN entrance choreography — never the shared
// fade. These primitives are the per-route signatures.

/** The designed back control — a brass-ringed circular arrow whose chevron
 *  slides on hover. Used everywhere a back action exists, never a plain
 *  text link. */
export function BackButton({ to, label }: { to: string; label: string }) {
  return (
    <motion.div
      initial={{ opacity: 0.01, x: -18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      style={{ marginBottom: 28 }}
    >
      <Link to={to} className="back-btn" aria-label={`Back to ${label}`}>
        <motion.span className="back-btn-ring" whileHover={{ scale: 1.08, rotate: -8 }} whileTap={{ scale: 0.94 }}>
          <motion.span className="back-btn-arrow" whileHover={{ x: -3 }}>←</motion.span>
        </motion.span>
        <span className="back-btn-label">{label}</span>
      </Link>
    </motion.div>
  );
}

/** Shop "parts wall": cards tumble in with a tactile 3D tilt + rise,
 *  staggered like parts being racked on a wall. */
export function WallStagger({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-40px' }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
    >
      {children}
    </motion.div>
  );
}

export const wallItem = {
  hidden: { opacity: 0.01, y: 44, rotateX: 14, scale: 0.96 },
  show: { opacity: 1, y: 0, rotateX: 0, scale: 1, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
};

/** Backstage / story wipe: a clip-path curtain pulls away left-to-right. */
export function WipeReveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0.01, clipPath: 'inset(0 100% 0 0)' }}
      whileInView={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function AsyncButton({ loading, children, className = '', style, onClick, disabled, type = 'submit' }: {
  loading?: boolean;
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
}) {
  return (
    <motion.button
      type={type}
      whileHover={loading ? undefined : { y: -2 }}
      whileTap={loading ? undefined : { scale: 0.97 }}
      className={`btn ${className}`}
      style={style}
      disabled={loading || disabled}
      onClick={onClick}
    >
      {loading && <span className="spinner" aria-hidden="true" />}
      {children}
    </motion.button>
  );
}
