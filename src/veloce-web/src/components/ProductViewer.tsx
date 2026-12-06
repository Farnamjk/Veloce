// Real Three.js product viewer (SPEC §8): OrbitControls, auto-rotate until
// first interaction, finish change animates material color, soft studio
// lighting on a warm-paper stage. Respects prefers-reduced-motion.
// Optional scroll choreography: `scrub` drives group rotation Y from scroll
// progress (0..1), `explode` separates parts along their offset as you scroll.
//
// WebGL context discipline (why this file looks the way it does):
// Chrome allows ~16 concurrent WebGL contexts per page. The home page alone
// used to mount 16 viewers at once (hero + chapter stage + featured + 12
// collection cards), and dev StrictMode double-mounts every effect — so
// contexts were silently lost mid-scroll and viewers went blank until a
// refresh. This viewer therefore:
//   1. lazy-mounts: the renderer is only created while the viewer is near
//      the viewport (IntersectionObserver, 600px margin) and torn down when
//      it scrolls far away, so only a handful of contexts are ever live;
//   2. force-loses the context on teardown (THREE's dispose() alone does
//      NOT release the GL context — it lingers until GC);
//   3. recovers from `webglcontextlost` by re-initialising;
//   4. tracks its real size with a ResizeObserver instead of measuring once
//      at mount (the mount can happen mid-reveal-animation, when the size
//      is still settling, or at width 0 — init is deferred until width > 0).
import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildModel } from '../3d/models';
import type { ModelType } from '../data/catalog';

interface Props {
  type: ModelType;
  finishColor: string;
  height?: number;
  autoRotate?: boolean;
  /** scroll progress 0..1 — drives rotation Y when present */
  scrub?: RefObject<number>;
  /** scroll progress 0..1 — drives exploded-view separation when present */
  explode?: RefObject<number>;
}

export const STAGE_BG = '#EDE9DF';

export default function ProductViewer({ type, finishColor, height = 480, autoRotate = true, scrub, explode }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const finishRef = useRef(finishColor);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [nearView, setNearView] = useState(false);
  const [hasSize, setHasSize] = useState(false);
  const [epoch, setEpoch] = useState(0);
  finishRef.current = finishColor;

  // 1. Only create a WebGL context while the viewer is near the viewport.
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNearView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => setNearView(!!entries[0]?.isIntersecting),
      { rootMargin: '600px', threshold: 0 },
    );
    io.observe(mount);
    return () => io.disconnect();
  }, []);

  // 4. Track the mount's real width; init waits until it is laid out (> 0).
  // hasSize only ever flips false -> true; later size changes are handled
  // in place by the resize listener inside the init effect (no re-init).
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    if (mount.clientWidth > 0) {
      setHasSize(true);
      return;
    }
    if (typeof ResizeObserver === 'undefined') {
      setHasSize(true);
      return;
    }
    const ro = new ResizeObserver(() => {
      if (mount.clientWidth > 0) setHasSize(true);
    });
    ro.observe(mount);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!nearView || !hasSize) return;
    const mount = mountRef.current;
    if (!mount || mount.clientWidth === 0) return;
    const width = mount.clientWidth;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let disposed = false;
    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(STAGE_BG);
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(2.6, 1.6, 3.4);
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      mount.appendChild(renderer.domElement);

      // 3. A lost context paints the stage blank forever unless we recover.
      // Re-initialise (a fresh renderer) instead of trusting the restore.
      const canvas = renderer.domElement;
      const onContextLost = (e: Event) => {
        e.preventDefault();
        if (!disposed) setEpoch((n) => n + 1);
      };
      canvas.addEventListener('webglcontextlost', onContextLost);

      // Soft studio lighting on the paper stage: key + rim + warm fill.
      scene.add(new THREE.AmbientLight(0xffffff, 0.75));
      const key = new THREE.DirectionalLight(0xffffff, 1.5);
      key.position.set(4, 6, 5);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xf2efe9, 0.8);
      rim.position.set(-5, 3, -4);
      scene.add(rim);
      const fill = new THREE.PointLight(0xe4572e, 4, 12);
      fill.position.set(-2, -1, 3);
      scene.add(fill);

      const { group, finishMaterials } = buildModel(type, finishColor);
      scene.add(group);
      // Remember each child's base position so explode can separate parts.
      const basePositions = group.children.map((c) => c.position.clone());
      const target = new THREE.Color(finishColor);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 2.2;
      controls.maxDistance = 8;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      controls.autoRotate = autoRotate && !reduced && !scrub;
      controls.autoRotateSpeed = 1.1;
      const stopAuto = () => { controls.autoRotate = false; };
      controls.addEventListener('start', stopAuto);

      const onResize = () => {
        const w = mount.clientWidth;
        if (w > 0) {
          camera.aspect = w / height;
          camera.updateProjectionMatrix();
          renderer?.setSize(w, height);
        }
      };
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();
      const animate = () => {
        if (disposed) return;
        raf = requestAnimationFrame(animate);
        // Lerp finish materials toward the selected color.
        target.set(finishRef.current);
        for (const m of finishMaterials) m.color.lerp(target, 0.12);
        // Scroll-scrubbed rotation (overrides auto-rotate while scrolling).
        if (scrub && scrub.current != null && !reduced) {
          group.rotation.y = scrub.current * Math.PI * 2;
        }
        // Exploded view: push each part outward along its base offset.
        if (explode && explode.current != null) {
          const f = reduced ? (explode.current > 0.5 ? 1 : 0) : explode.current;
          group.children.forEach((child, i) => {
            const base = basePositions[i];
            if (!base) return;
            child.position.set(base.x * (1 + f * 0.9), base.y * (1 + f * 0.9), base.z * (1 + f * 0.9));
          });
        }
        // Gentle idle float (skipped with reduced motion / scrub control).
        if (!reduced && !scrub) group.position.y = Math.sin(clock.getElapsedTime() * 0.8) * 0.03;
        controls.update();
        renderer?.render(scene, camera);
      };
      animate();
      setReady(true);

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', onResize);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        controls.removeEventListener('start', stopAuto);
        controls.dispose();
        scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          const mat = m.material as THREE.Material | THREE.Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else if (mat) mat.dispose();
        });
        // 2. dispose() alone does NOT free the GL context — force-lose it so
        // the slot is released immediately instead of lingering until GC.
        renderer?.dispose();
        renderer?.forceContextLoss();
        if (renderer && mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
        setReady(false);
      };
    } catch {
      setFailed(true);
    }
    return () => { disposed = true; cancelAnimationFrame(raf); };
    // Rebuild when the model type changes; finish changes lerp in place.
    // Re-init when the viewer re-enters view, when it is first laid out, or
    // after a context loss (epoch).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearView, hasSize, type, height, epoch]);

  return (
    <div ref={mountRef} style={{ height, position: 'relative', background: STAGE_BG }} aria-label="Interactive 3D product viewer">
      {!ready && !failed && <div className="viewer-loading">Loading 3D viewer…</div>}
      {failed && <div className="viewer-loading">3D viewer unavailable in this browser.</div>}
      {ready && <div className="viewer-hint">Drag to rotate · Scroll to zoom</div>}
    </div>
  );
}
