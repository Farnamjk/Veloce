// Shop: category pills, price range, finish + vehicle filters, search,
// sort, pagination, skeletons, staggered grid. Falls back to the built-in
// catalog when the API is down.
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { CATEGORIES, PRODUCTS, VEHICLES, money } from '../data/catalog';
import type { ProductSummary } from '../data/catalog';
import { ProductCard, ProductCardSkeleton, Reveal, WallStagger, wallItem } from '../components/ui';

const PAGE_SIZE = 6;

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const search = params.get('search') || '';
  const [sort, setSort] = useState('featured');
  const [maxPrice, setMaxPrice] = useState(9000);
  const [finish, setFinish] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<ProductSummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [apiDown, setApiDown] = useState(false);
  const [error, setError] = useState('');

  const finishOptions = useMemo(() => {
    const names = new Set<string>();
    PRODUCTS.forEach((p) => p.finishes.forEach((f) => names.add(f.name)));
    return [...names];
  }, []);

  useEffect(() => { setPage(1); }, [category, search, sort, maxPrice, finish, vehicle]);

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    setError('');
    api.products({ search, category, maxPrice, finish, sort, page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (cancelled) return;
        let list = res.items;
        if (vehicle) list = list.filter((p) => (PRODUCTS.find((x) => x.slug === p.slug)?.vehicles ?? []).includes(vehicle));
        setItems(list);
        setTotal(res.total);
        setApiDown(false);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 0) {
          // Offline fallback: filter the built-in catalog client-side.
          setApiDown(true);
          let list = [...PRODUCTS];
          if (category) list = list.filter((p) => p.category === category);
          if (search) list = list.filter((p) => (p.name + ' ' + p.short + ' ' + p.desc).toLowerCase().includes(search.toLowerCase()));
          if (finish) list = list.filter((p) => p.finishes.some((f) => f.name === finish));
          if (vehicle) list = list.filter((p) => p.vehicles.includes(vehicle));
          list = list.filter((p) => p.price <= maxPrice);
          if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
          if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
          if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
          setTotal(list.length);
          setItems(list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
        } else {
          setError(e instanceof Error ? e.message : 'Could not load products.');
          setItems([]);
        }
      });
    return () => { cancelled = true; };
  }, [search, category, sort, maxPrice, finish, vehicle, page]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next);
  };

  return (
    <div className="container section-tight">
      <Reveal variant="up">
        <p className="eyebrow">Store</p>
        <h1 style={{ fontSize: 44 }}>The Collection</h1>
        <p style={{ maxWidth: 640 }}>Twelve systems. One standard. Filter by car, finish and budget — every part fits every VELOCE vehicle.</p>
      </Reveal>

      {apiDown && (
        <div className="info-box">Showing the built-in catalog — the API is unreachable right now, so live stock and prices may differ.</div>
      )}
      {error && <div className="error-box">{error}</div>}

      <motion.div className="pills" initial={{ opacity: 0.01, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <motion.button className={`pill ${!category ? 'active' : ''}`} whileTap={{ scale: 0.97 }} onClick={() => setParam('category', '')}>All</motion.button>
        {CATEGORIES.map((c) => (
          <motion.button key={c.slug} className={`pill ${category === c.slug ? 'active' : ''}`} whileTap={{ scale: 0.97 }} onClick={() => setParam('category', c.slug)}>
            {c.name}
          </motion.button>
        ))}
      </motion.div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search parts…"
          value={search}
          onChange={(e) => setParam('search', e.target.value)}
          aria-label="Search parts"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
          <option value="featured">Featured</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="name">Name A–Z</option>
        </select>
        <select value={finish} onChange={(e) => setFinish(e.target.value)} aria-label="Filter by finish">
          <option value="">All finishes</option>
          {finishOptions.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
        <select value={vehicle} onChange={(e) => setVehicle(e.target.value)} aria-label="Filter by vehicle">
          <option value="">All vehicles</option>
          {VEHICLES.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}
        </select>
        <label className="range-row">
          Max {money(maxPrice)}
          <input type="range" min={1000} max={9000} step={250} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} aria-label="Maximum price" />
        </label>
      </div>

      <p className="muted">{items ? `${total} product${total === 1 ? '' : 's'}` : 'Loading…'}</p>

      {items === null ? (
        <div className="grid grid-3" style={{ marginTop: 24 }}>
          {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p>No products match those filters.</p>
          <motion.button className="btn btn-ghost btn-sm" whileTap={{ scale: 0.97 }} onClick={() => { setParams({}); setFinish(''); setVehicle(''); setMaxPrice(9000); setSort('featured'); }}>
            Clear all filters
          </motion.button>
        </div>
      ) : (
        <WallStagger className="grid grid-3 parts-wall" key={`${category}-${page}-${sort}`}>
          {items.map((p, i) => (
            <motion.div key={p.slug} variants={wallItem}>
              <ProductCard product={p} index={i} />
            </motion.div>
          ))}
        </WallStagger>
      )}

      {pages > 1 && (
        <div className="pagination">
          <motion.button className="page-btn" whileTap={{ scale: 0.97 }} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Prev</motion.button>
          {Array.from({ length: pages }).map((_, i) => (
            <motion.button key={i} className={`page-btn ${page === i + 1 ? 'active' : ''}`} whileTap={{ scale: 0.97 }} onClick={() => setPage(i + 1)}>
              {i + 1}
            </motion.button>
          ))}
          <motion.button className="page-btn" whileTap={{ scale: 0.97 }} disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next →</motion.button>
        </div>
      )}
    </div>
  );
}
