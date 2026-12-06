// Cinematic motion system (VELOCE v3): Lenis smooth scroll + GSAP
// ScrollTrigger choreography, framer-motion for route transitions and
// micro-interactions. Everything here respects prefers-reduced-motion.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Start Lenis smooth scrolling, driven by GSAP's ticker. No-op (and no
 *  Lenis instance) when the user prefers reduced motion. Returns cleanup. */
export function initSmoothScroll(): () => void {
  if (prefersReducedMotion()) return () => undefined;
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time: number) => { lenis.raf(time * 1000); };
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

export { gsap, ScrollTrigger };
