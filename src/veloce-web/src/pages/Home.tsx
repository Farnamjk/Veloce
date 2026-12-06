// Home — VELOCE v3 "Cinematic Edition".
// Signature entrance: short branded preloader (first load per session),
// masked headline lines, then a chapter journey — five pinned ScrollTrigger
// chapters (Braking / Power / Air / Grip / Control) scrubbing one sticky 3D
// stage that rotates as you scroll and swaps part + mood per chapter.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { FIELD_NOTES, MODEL_TYPE, PRODUCTS, TEST_CELL_STATS, money } from '../data/catalog';
import type { ModelType, ProductSummary } from '../data/catalog';
import { ProductCard, Reveal, Stagger, staggerItem } from '../components/ui';
import ProductViewer from '../components/ProductViewer';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../motion';

interface Chapter {
  num: string;
  title: string;
  text: string;
  statValue: string;
  statLabel: string;
  slug: string;
  finish: string;
  mood: string;
  moodLabel: string;
}

const CHAPTERS: Chapter[] = [
  {
    num: 'Chapter 01', title: 'Braking', text: 'Forty stops from 300 km/h. No fade, 0.3 mm of pad wear. The CCB—X rotor is cast, machined and balanced as one piece — then paired with a caliper milled from a single billet.',
    statValue: '1,150 °C', statLabel: 'Thermal ceiling', slug: 'ccb-x', finish: '#D92323', mood: '#D92323', moodLabel: 'Rosso Veloce',
  },
  {
    num: 'Chapter 02', title: 'Power', text: 'A twin-scroll housing keeps exhaust pulses divided all the way to the Inconel wheel, so boost builds from 2,100 rpm instead of 3,400. The billet compressor wheel is cut to a 0.02 mm tolerance.',
    statValue: '+18%', statLabel: 'Low-end torque', slug: 't-works', finish: '#C9C9CE', mood: '#C9C9CE', moodLabel: 'Polished housing',
  },
  {
    num: 'Chapter 03', title: 'Air', text: 'Shaped over 214 wind-tunnel hours until the wake stopped arguing. Swan-neck mounts keep the working underside clean; three indexed positions change with two bolts in four minutes.',
    statValue: '412 kg', statLabel: 'Downforce at 250 km/h', slug: 'aero-gt', finish: '#2A2A2E', mood: '#B08D57', moodLabel: 'Dry carbon',
  },
  {
    num: 'Chapter 04', title: 'Grip', text: 'The COIL—X reads the road eight milliseconds at a time. A remote reservoir keeps the oil cool through a full session, and the adjusters move in clicks you can feel with gloves on.',
    statValue: '8 ms', statLabel: 'Damper sampling', slug: 'coil-x', finish: '#0C2E26', mood: '#0C2E26', moodLabel: 'Racing Green Anodise',
  },
  {
    num: 'Chapter 05', title: 'Control', text: 'Alcantara where your palms sit, carbon where your thumbs rest, and a shift-light strip at twelve o\u2019clock that you see without ever looking down. The last thing between you and the road.',
    statValue: '−42%', statLabel: 'Weight vs. OEM wheel', slug: 'sw-1', finish: '#232326', mood: '#E4572E', moodLabel: 'Nero Alcantara',
  },
];

function Preloader({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 1100);
    return () => window.clearTimeout(t);
  }, [onDone]);
  return (
    <motion.div
      className="preloader"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -40 }}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
      aria-hidden="true"
    >
      <motion.div
        initial={{ opacity: 0.01, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="logo">VELOCE<span>.</span></div>
      </motion.div>
      <div className="preloader-bar">
        <motion.i initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 0.95, ease: 'easeInOut' }} />
      </div>
      <motion.p
        style={{ color: 'var(--green-muted)', margin: 0, fontSize: 14, letterSpacing: '0.18em', textTransform: 'uppercase' }}
        initial={{ opacity: 0.01 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25 }}
      >
        Precision in motion
      </motion.p>
    </motion.div>
  );
}

function MaskedHeadline({ lines }: { lines: string[] }) {
  const reduced = useReducedMotion();
  return (
    <h1>
      {lines.map((line, i) => (
        <span key={line} className="mask-line">
          <motion.span
            initial={reduced ? false : { y: '110%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.7, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

export default function Home() {
  const [featured, setFeatured] = useState<ProductSummary[]>(PRODUCTS);
  const [showPreloader, setShowPreloader] = useState(() => {
    try { return !sessionStorage.getItem('veloce-preloader-shown'); } catch { return true; }
  });
  const [activeChapter, setActiveChapter] = useState(0);
  // Stable callback: the preloader's 1.1s timer must not reset on re-render.
  const dismissPreloader = useCallback(() => setShowPreloader(false), []);
  const journeyRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    api.products({ pageSize: 12 }).then((p) => setFeatured(p.items)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (showPreloader) {
      try { sessionStorage.setItem('veloce-preloader-shown', '1'); } catch { /* ignore */ }
    }
  }, [showPreloader]);

  // Chapter journey: one ScrollTrigger scrubs the sticky 3D stage's rotation
  // across all five chapters; each chapter sets the active part + mood.
  useEffect(() => {
    if (prefersReducedMotion() || !journeyRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(scrubRef, {
        current: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: journeyRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
        },
      });
      const chapterEls = gsap.utils.toArray<HTMLElement>('.chapter');
      chapterEls.forEach((el, i) => {
        gsap.fromTo(el, { opacity: 0.35 }, {
          opacity: 1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 70%', end: 'top 30%', scrub: true },
        });
        ScrollTrigger.create({
          trigger: el,
          start: 'top 55%',
          end: 'bottom 45%',
          onToggle: (self) => { if (self.isActive) setActiveChapter(i); },
        });
      });
    }, journeyRef);
    return () => ctx.revert();
  }, []);

  const ccb = featured.find((p) => p.slug === 'ccb-x') ?? PRODUCTS[0];
  const chapter = CHAPTERS[activeChapter];
  const chapterType: ModelType = MODEL_TYPE[chapter.slug] ?? 'brake';

  return (
    <>
      <AnimatePresence>{showPreloader && <Preloader onDone={dismissPreloader} />}</AnimatePresence>

      <section className="hero">
        <motion.div className="hero-inner container">
          <motion.div initial={{ opacity: 0.01 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
            <p className="eyebrow">VELOCE · Premium Automotive Components</p>
            <MaskedHeadline lines={['Precision', 'in motion.']} />
            <motion.p
              className="lede"
              initial={{ opacity: 0.01, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45, ease: 'easeOut' }}
            >
              Carbon-ceramic brakes, forged wheels, titanium exhausts — twelve systems, engineered
              in the test cell and built to be driven hard. Numbers first. Opinions later.
            </motion.p>
            <motion.div
              className="hero-ctas"
              initial={{ opacity: 0.01, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55, ease: 'easeOut' }}
            >
              <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link to="/shop" className="btn">Shop the collection →</Link>
              </motion.span>
              <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link to="/configure" className="btn btn-ghost">Build yours — Configurator</Link>
              </motion.span>
            </motion.div>
            <motion.div
              className="hero-stats"
              initial={{ opacity: 0.01 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.7 }}
            >
              <div><b>1,150 °C</b><span>Thermal ceiling</span></div>
              <div><b>214</b><span>Hand TIG welds</span></div>
              <div><b>−38%</b><span>Unsprung mass</span></div>
              <div><b>5 years</b><span>Warranty</span></div>
            </motion.div>
          </motion.div>
        </motion.div>
        <div className="hero-3d" aria-hidden="true">
          <ProductViewer type="brake" finishColor="#D92323" height={560} autoRotate />
        </div>
      </section>

      {/* The chapter journey — dark racing-green chapters, sticky scrubbed 3D. */}
      <section className="chapter-journey" ref={journeyRef} aria-label="The VELOCE story, in five chapters">
        <div className="container" style={{ paddingTop: 96, paddingBottom: 96 }}>
          <p className="eyebrow">Five chapters · One standard</p>
          <h2 style={{ marginBottom: 8 }}>The journey, part by part.</h2>
          <p style={{ maxWidth: 560 }}>Scroll — the part on the bench turns with you, and each chapter takes its own colour.</p>
          <div className="chapter-grid" style={{ marginTop: 48 }}>
            <div className="chapter-stage">
              <div className="chapter-stage-label">
                <span>{chapter.num} — {chapter.title}</span>
                <b><span className="chapter-mood" style={{ background: chapter.mood }} />{chapter.moodLabel}</b>
              </div>
              <ProductViewer key={chapter.slug} type={chapterType} finishColor={chapter.finish} height={520} autoRotate={false} scrub={reduced ? undefined : scrubRef} />
            </div>
            <div>
              {CHAPTERS.map((c, i) => (
                <article className="chapter" key={c.num}>
                  <div className="chapter-num">{c.num} / 05</div>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                  <div className="chapter-stat">
                    <b>{c.statValue}</b>
                    <span>{c.statLabel}</span>
                  </div>
                  <div style={{ marginTop: 24 }}>
                    <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} style={{ display: 'inline-block' }}>
                      <Link to={`/product/${c.slug}`} className="btn btn-ghost" style={{ borderColor: 'rgba(242,239,233,.4)', color: 'var(--green-ink)' }}>
                        See the {c.title.toLowerCase()} part →
                      </Link>
                    </motion.span>
                  </div>
                  <span style={{ display: 'none' }}>{i}</span>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section container">
        <Reveal variant="left">
          <div className="section-head">
            <div>
              <p className="eyebrow">Featured · SYS.01</p>
              <h2>{ccb.short}</h2>
            </div>
            <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link to={`/product/${ccb.slug}`} className="btn btn-ghost">View the system →</Link>
            </motion.span>
          </div>
        </Reveal>
        <div className="two-col">
          <Reveal variant="scale">
            <div className="viewer-wrap" style={{ position: 'static' }}>
              <ProductViewer type="brake" finishColor="#D92323" height={420} />
            </div>
          </Reveal>
          <Reveal variant="right" delay={0.1}>
            <p style={{ fontSize: 18 }}>{ccb.desc}</p>
            <div className="spec-stat" style={{ margin: '24px 0' }}>
              <b>{ccb.specStat.value} <i>{ccb.specStat.unit}</i></b>
              <span>{ccb.specStat.label}</span>
            </div>
            <p className="price" style={{ fontSize: 26 }}>{money(ccb.price)} <small>/ {ccb.unit}</small></p>
            <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} style={{ display: 'inline-block' }}>
              <Link to="/configure" className="btn">Configure this brake kit →</Link>
            </motion.span>
          </Reveal>
        </div>
      </section>

      <hr className="divider" />
      <section className="section container">
        <Reveal variant="up">
          <div className="section-head">
            <div>
              <p className="eyebrow">Twelve systems, one standard</p>
              <h2>The Collection</h2>
            </div>
            <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link to="/shop" className="link" style={{ fontWeight: 600 }}>Shop all →</Link>
            </motion.span>
          </div>
        </Reveal>
        <Stagger className="grid grid-3">
          {featured.map((p, i) => (
            <motion.div key={p.slug} variants={staggerItem}>
              <ProductCard product={p} index={i} />
            </motion.div>
          ))}
        </Stagger>
      </section>

      <section className="section-tight container">
        <Reveal variant="fade">
          <p className="eyebrow">From the test cell</p>
          <h2 style={{ marginBottom: 32 }}>Numbers first. Opinions later.</h2>
        </Reveal>
        <Stagger className="stat-strip">
          {TEST_CELL_STATS.map((s) => (
            <motion.div key={s.label} variants={staggerItem} className="stat">
              <b>{s.value}</b>
              <span>{s.label}</span>
            </motion.div>
          ))}
        </Stagger>
      </section>

      <section className="section container">
        <div className="two-col" style={{ alignItems: 'center' }}>
          <Reveal variant="left">
            <p className="eyebrow">Configurator</p>
            <h2>Your car, re-engineered.</h2>
            <p>
              Start with the CCB—X brake kit — rotor, pads, lines, fluid — or build your
              complete kit across all five systems and save 5% on the bundle.
            </p>
            <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} style={{ display: 'inline-block', marginTop: 8 }}>
              <Link to="/configure" className="btn">Build your complete kit →</Link>
            </motion.span>
          </Reveal>
          <Reveal variant="right" delay={0.1}>
            <div className="viewer-wrap" style={{ position: 'static' }}>
              <ProductViewer type="wheel" finishColor="#8C6A3F" height={360} />
            </div>
          </Reveal>
        </div>
      </section>

      <hr className="divider" />
      <section className="section container">
        <Reveal variant="up">
          <div className="section-head">
            <div>
              <p className="eyebrow">From the studio</p>
              <h2>Field Notes</h2>
            </div>
            <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link to="/stories" className="link" style={{ fontWeight: 600 }}>All notes →</Link>
            </motion.span>
          </div>
        </Reveal>
        <Stagger className="grid grid-3">
          {FIELD_NOTES.slice(0, 3).map((n) => (
            <motion.div key={n.slug} variants={staggerItem}>
              <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.97 }}>
                <Link to={`/stories/${n.slug}`} className="story-card" style={{ display: 'block' }}>
                  <h3>{n.title}</h3>
                  <p style={{ margin: 0 }}>{n.standfirst}</p>
                </Link>
              </motion.div>
            </motion.div>
          ))}
        </Stagger>
      </section>
    </>
  );
}
