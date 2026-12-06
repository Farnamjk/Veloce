// Workshop / Backstage — how parts are engineered and tested.
// Signature entrance: a backstage reveal — every section wipes in with a
// clip-path curtain, like the lights coming up on the test floor.
// Hidden easter egg: a small unlabelled brass rivet hides in the wind-tunnel
// card. Find it and tap it.
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Reveal, WipeReveal } from '../components/ui';
import ProductViewer from '../components/ProductViewer';

const CELLS = [
  {
    num: 'Cell 01', title: 'The brake dyno', body: 'Forty consecutive stops from 300 km/h, back to back. We measure fade, pad wear and pedal travel — and the rotor comes off the dyno only when stop forty feels like stop one.',
    stat: '0.3 mm', statLabel: 'Total pad wear, 40 stops',
  },
  {
    num: 'Cell 02', title: 'The engine dyno', body: 'Every turbo, manifold and intercooler runs a full heat cycle before it is boxed: cold start, full boost, heat soak, cool-down. If a weld is going to complain, it complains here, not on your car.',
    stat: '1,150 °C', statLabel: 'Thermal soak ceiling',
  },
  {
    num: 'Cell 03', title: 'The wind tunnel', body: '214 hours shaped the Aero GT wing, and the CFD never stopped arguing until the wake went quiet. The swan-neck mounts exist because the underside of a wing does the work — and nothing may stand in its way.',
    stat: '412 kg', statLabel: 'Downforce at 250 km/h',
  },
  {
    num: 'Cell 04', title: 'The shaker rig', body: 'One million cycles of everything the road can throw at a damper — potholes, kerbs, corrugations — compressed into a week. The COIL—X leaves this room only when its damping curve has not moved a millimetre.',
    stat: '1,000,000', statLabel: 'Fatigue cycles',
  },
];

const BIRTH_STEPS = [
  { n: '01', title: 'Billet', text: 'It starts as a single billet — aluminium, titanium or carbon pre-preg. No castings where a forging will do.' },
  { n: '02', title: 'Machine', text: 'Five-axis mills cut to 0.02 mm. The spoke faces are machined last, so they catch light the way they do.' },
  { n: '03', title: 'Test', text: 'Dyno, tunnel, shaker rig. Every part earns its numbers here, in the cells below.' },
  { n: '04', title: 'Sign-off', text: 'One engineer signs the part. Their name is inside the box, on the card, next to the test sheet.' },
];

export default function Workshop() {
  const [eggFound, setEggFound] = useState(false);
  const [eggTaps, setEggTaps] = useState(0);

  const tapEgg = () => {
    const next = eggTaps + 1;
    setEggTaps(next);
    if (next >= 1) setEggFound(true);
  };

  return (
    <>
      <section className="workshop-hero">
        <div className="container">
          <WipeReveal>
            <p className="eyebrow">Workshop · Backstage</p>
            <h1 style={{ fontSize: 52 }}>Behind the curtain.</h1>
            <p style={{ fontSize: 19, maxWidth: 620 }}>
              No showroom, no spotlights — just the test floor where every VELOCE part
              earns its numbers. This is where the parts live before they meet your car.
            </p>
          </WipeReveal>
        </div>
      </section>

      <section className="section container">
        <Reveal variant="up">
          <p className="eyebrow">How a part is born</p>
          <h2>Four steps. No shortcuts.</h2>
        </Reveal>
        <div className="grid grid-2" style={{ marginTop: 40 }}>
          {BIRTH_STEPS.map((s, i) => (
            <WipeReveal key={s.n} delay={i * 0.12}>
              <div className="test-cell-card" style={{ height: '100%' }}>
                <span style={{ fontSize: 40, fontWeight: 700, color: 'var(--brass)', letterSpacing: '-0.02em' }}>{s.n}</span>
                <h3 style={{ marginTop: 8 }}>{s.title}</h3>
                <p style={{ marginBottom: 0 }}>{s.text}</p>
              </div>
            </WipeReveal>
          ))}
        </div>
      </section>

      <hr className="divider" />
      <section className="section container">
        <Reveal variant="up">
          <p className="eyebrow">The test cells</p>
          <h2>Four rooms that never lie.</h2>
          <p style={{ maxWidth: 640 }}>
            Each cell has one job and one verdict. A part either passes here or it
            never leaves the building. <span style={{ color: 'var(--muted)' }}>Somewhere in this room, something is out of place.</span>
          </p>
        </Reveal>
        <div className="test-cell" style={{ marginTop: 40 }}>
          {CELLS.map((c, i) => (
            <WipeReveal key={c.num} delay={i * 0.1}>
              <div className="test-cell-card">
                <span className="cell-num">{c.num}</span>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
                <div style={{ borderTop: '1px solid var(--line)', paddingTop: 16, marginTop: 8 }}>
                  <b style={{ fontSize: 26 }}>{c.stat}</b>
                  <span className="muted" style={{ marginLeft: 10 }}>{c.statLabel}</span>
                </div>
                {i === 2 && (
                  // The easter egg: an unlabelled brass rivet in the corner of
                  // the wind-tunnel card. Nothing points at it.
                  <button
                    className="easter-egg-dot"
                    style={{ right: 14, bottom: 14 }}
                    onClick={tapEgg}
                    aria-label="A small brass rivet"
                    title=""
                  />
                )}
              </div>
            </WipeReveal>
          ))}
        </div>

        <AnimatePresence>
          {eggFound && (
            <motion.div
              className="egg-panel"
              initial={{ opacity: 0.01, scale: 0.96, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            >
              <p className="eyebrow" style={{ color: 'var(--brass)' }}>You found it</p>
              <h3>The thirteenth part.</h3>
              <p>
                Every test cell has a spare rivet that belongs to nothing — the fitters call it
                the ghost of Cell 03. Legend says the first VELOCE prototype was held together
                by one, and the car still stopped from 300 km/h. Keep this code; the studio
                honours it for anyone who finds the rivet.
              </p>
              <span className="egg-code">VELOCE-BACKSTAGE</span>
              <p style={{ marginTop: 16, marginBottom: 0, fontSize: 14 }}>
                One rivet, one code, one story to tell. <Link to="/stories" style={{ color: 'var(--green-ink)', textDecoration: 'underline' }}>Read the Field Notes →</Link>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <section className="section container" style={{ paddingTop: 0 }}>
        <div className="two-col" style={{ alignItems: 'center' }}>
          <WipeReveal>
            <p className="eyebrow">From the bench</p>
            <h2>Meet the part that started it.</h2>
            <p>
              The CCB—X brake system is still the benchmark everything else is measured
              against — the first part to survive forty stops from 300 km/h without a
              measurable change in the pedal.
            </p>
            <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} style={{ display: 'inline-block', marginTop: 8 }}>
              <Link to="/product/ccb-x" className="btn">See the CCB—X →</Link>
            </motion.span>
          </WipeReveal>
          <Reveal variant="scale">
            <div className="viewer-wrap" style={{ position: 'static' }}>
              <ProductViewer type="brake" finishColor="#D92323" height={360} />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
