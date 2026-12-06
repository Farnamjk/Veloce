// Field Notes (stories): list + article view, static content from SPEC §2.
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useParams } from 'react-router-dom';
import { FIELD_NOTES } from '../data/catalog';
import { BackButton, Reveal, WipeReveal } from '../components/ui';

export function Stories() {
  return (
    <div className="container section-tight">
      <Reveal variant="up">
        <p className="eyebrow">From the studio</p>
        <h1 style={{ fontSize: 44 }}>Field Notes</h1>
        <p style={{ maxWidth: 640 }}>Notes from the test cell and the workshop — how the parts are made, how they fit, and what the warranty really covers.</p>
      </Reveal>
      <div className="grid grid-2">
        {FIELD_NOTES.map((n, i) => (
          <WipeReveal key={n.slug} delay={i * 0.1}>
            <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.97 }} style={{ height: '100%' }}>
              <Link to={`/stories/${n.slug}`} className="story-card" style={{ display: 'block', height: '100%' }}>
                <h3>{n.title}</h3>
                <p style={{ margin: 0 }}>{n.standfirst}</p>
                <p className="link" style={{ margin: '16px 0 0', fontWeight: 600 }}>Read the note →</p>
              </Link>
            </motion.div>
          </WipeReveal>
        ))}
      </div>
    </div>
  );
}

export function StoryDetail() {
  const { slug = '' } = useParams();
  const note = FIELD_NOTES.find((n) => n.slug === slug);
  const [open, setOpen] = useState<string | null>(null);

  if (!note) {
    return (
      <div className="container section-tight">
        <BackButton to="/stories" label="Field Notes" />
        <div className="error-box">That Field Note does not exist.</div>
      </div>
    );
  }
  const others = FIELD_NOTES.filter((n) => n.slug !== slug);
  return (
    <div className="container section-tight" style={{ maxWidth: 780 }}>
      <BackButton to="/stories" label="Field Notes" />
      <Reveal variant="up">
        <p className="eyebrow">Field Notes</p>
        <h1 style={{ fontSize: 44 }}>{note.title}</h1>
        <p style={{ fontSize: 19 }}>{note.standfirst}</p>
      </Reveal>
      <div className="story-body">
        {note.body.map((para, i) => (
          <Reveal key={i} variant={i % 2 === 0 ? 'left' : 'right'}>
            <p>{para}</p>
            {i === 0 && note.body.length > 1 && (
              <p className="story-pull">{note.standfirst}</p>
            )}
          </Reveal>
        ))}
      </div>

      <h2 style={{ fontSize: 26, marginTop: 56 }}>More Field Notes</h2>
      {others.slice(0, 3).map((o) => (
        <div key={o.slug} style={{ borderTop: '1px solid var(--line)' }}>
          <motion.button
            style={{ width: '100%', textAlign: 'left', background: 'none', border: 0, color: 'var(--ink)', padding: '18px 0', fontSize: 17, fontWeight: 600, display: 'flex', justifyContent: 'space-between', gap: 16 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => setOpen(open === o.slug ? null : o.slug)}
            aria-expanded={open === o.slug}
          >
            {o.title}
            <span style={{ color: 'var(--muted)' }}>{open === o.slug ? '−' : '+'}</span>
          </motion.button>
          <motion.div
            initial={false}
            animate={{ height: open === o.slug ? 'auto' : 0, opacity: open === o.slug ? 1 : 0 }}
            style={{ overflow: 'hidden' }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <p>{o.standfirst}</p>
            <p><Link to={`/stories/${o.slug}`} className="link">Read the note →</Link></p>
          </motion.div>
        </div>
      ))}
    </div>
  );
}
