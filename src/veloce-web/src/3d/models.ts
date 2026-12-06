// Procedural Three.js models (SPEC §8) — VELOCE v3 "Cinematic Edition".
// Every part is built with real detail, not toy shapes: machined metal,
// carbon weave, anodised finishes, drilled holes, cooling vanes, hex bolts,
// weld beads, engraved-look brass badge plates, stitching and harness slots.
// No external model files. Each builder returns a THREE.Group plus the
// materials whose color should follow the selected finish.
import * as THREE from 'three';
import type { ModelType } from '../data/catalog';

export interface BuiltModel {
  group: THREE.Group;
  /** materials tinted by the selected finish */
  finishMaterials: THREE.MeshStandardMaterial[];
}

const metal = (color: string, metalness = 0.9, roughness = 0.35) =>
  new THREE.MeshStandardMaterial({ color: new THREE.Color(color), metalness, roughness });

/** Procedural carbon-weave texture (canvas-generated, no external files). */
let carbonTex: THREE.CanvasTexture | null = null;
function carbonTexture(): THREE.CanvasTexture {
  if (carbonTex) return carbonTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#17171a';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const horiz = (x + y) % 2 === 0;
      const g = ctx.createLinearGradient(x * 8, y * 8, x * 8 + (horiz ? 8 : 0), y * 8 + (horiz ? 0 : 8));
      g.addColorStop(0, '#2c2c31');
      g.addColorStop(0.5, '#3a3a40');
      g.addColorStop(1, '#1d1d20');
      ctx.fillStyle = g;
      ctx.fillRect(x * 8 + 0.5, y * 8 + 0.5, 7, 7);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  carbonTex = tex;
  return tex;
}
const carbon = () =>
  new THREE.MeshStandardMaterial({ map: carbonTexture(), metalness: 0.55, roughness: 0.42 });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/** Hex-head bolt — the small fastener that makes a part look engineered. */
function bolt(r = 0.06, x = 0, y = 0, z = 0, mat?: THREE.Material) {
  const b = mesh(new THREE.CylinderGeometry(r, r, 0.07, 6), mat ?? metal('#9a9aa0', 0.95, 0.25), x, y, z);
  b.rotation.x = Math.PI / 2;
  return b;
}

/** Thin brass plate — reads as an engraved maker's badge on the part. */
function badge(w: number, h: number, x = 0, y = 0, z = 0) {
  return mesh(new THREE.BoxGeometry(w, h, 0.02), metal('#b08d57', 0.85, 0.3), x, y, z);
}

/** Weld bead: a slightly rough torus ring at a joint. */
function weldBead(r: number, tube: number, x = 0, y = 0, z = 0, mat?: THREE.Material) {
  return mesh(new THREE.TorusGeometry(r, tube, 10, 40), mat ?? metal('#6a6a70', 0.9, 0.55), x, y, z);
}

// ---------------------------------------------------------------- brake ---
function buildBrake(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const discMat = metal('#3a3a3e', 0.85, 0.45);
  const hubMat = metal('#6a6a70', 0.9, 0.3);
  const finishMat = metal(finishColor, 0.55, 0.35);
  const steelMat = metal('#9a9aa0', 0.95, 0.25);
  const disc = mesh(new THREE.TorusGeometry(1.15, 0.16, 24, 72), discMat);
  g.add(disc);
  // Ventilation vanes between the disc faces.
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const vane = mesh(new THREE.BoxGeometry(0.05, 0.3, 0.28), discMat, Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0);
    vane.rotation.z = a + 0.35;
    g.add(vane);
  }
  // Machining grooves on the disc face.
  for (const r of [0.78, 1.0]) {
    const groove = mesh(new THREE.TorusGeometry(r, 0.012, 8, 72), metal('#55555a', 0.9, 0.4), 0, 0, 0.17);
    g.add(groove);
  }
  const hub = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.34, 48), hubMat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  // Hub bolt circle.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(bolt(0.05, Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.19, steelMat));
  }
  // Drilled-hole dots around the disc face.
  const holeMat = metal('#141416', 0.6, 0.6);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dot = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 10), holeMat, Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0);
    dot.rotation.x = Math.PI / 2;
    g.add(dot);
  }
  // Caliper body + bridge, hex bolts, brass maker's badge.
  const caliper = mesh(new THREE.BoxGeometry(0.55, 1.15, 0.5), finishMat, 0.95, 0.55, 0);
  caliper.rotation.z = -0.5;
  g.add(caliper);
  const caliper2 = mesh(new THREE.BoxGeometry(0.4, 0.5, 0.52), finishMat, 0.85, 1.05, 0);
  g.add(caliper2);
  for (const [bx, by] of [[0.78, 0.28], [1.12, 0.82]] as const) {
    g.add(bolt(0.055, bx, by, 0.27, steelMat));
  }
  const plate = badge(0.34, 0.12, 0.95, 0.55, 0.26);
  plate.rotation.z = -0.5;
  g.add(plate);
  // Brake pads peeking from the caliper mouth.
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.28, 0.44), metal('#4a2c22', 0.3, 0.8), 0.62, 0.42, 0));
  return { group: g, finishMaterials: [finishMat] };
}

// ---------------------------------------------------------------- wheel ---
function buildWheel(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const rimMat = metal(finishColor, 0.9, 0.28);
  const darkMat = metal('#1c1c1f', 0.8, 0.5);
  const steelMat = metal('#9a9aa0', 0.95, 0.25);
  const rim = mesh(new THREE.TorusGeometry(1.25, 0.22, 24, 72), rimMat);
  g.add(rim);
  // Machined rim lip ring.
  const lip = mesh(new THREE.TorusGeometry(1.42, 0.03, 8, 72), steelMat, 0, 0, 0.1);
  g.add(lip);
  const barrel = mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.55, 64, 1, true), darkMat);
  barrel.rotation.x = Math.PI / 2;
  g.add(barrel);
  // Five spokes with a machined face stripe each.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = mesh(new THREE.BoxGeometry(0.34, 1.35, 0.22), rimMat, Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
    spoke.rotation.z = a - Math.PI / 2;
    g.add(spoke);
    const stripe = mesh(new THREE.BoxGeometry(0.08, 1.1, 0.24), steelMat, Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
    stripe.rotation.z = a - Math.PI / 2;
    g.add(stripe);
  }
  const hub = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.4, 32), darkMat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  // Lug nuts around the hub + brass centre cap.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    g.add(bolt(0.06, Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.22, steelMat));
  }
  const cap = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.44, 20), metal('#b08d57', 0.85, 0.3));
  cap.rotation.x = Math.PI / 2;
  g.add(cap);
  // Valve stem.
  const valve = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), steelMat, 1.05, -0.62, 0.12);
  valve.rotation.z = -0.8;
  g.add(valve);
  return { group: g, finishMaterials: [rimMat] };
}

// -------------------------------------------------------------- exhaust ---
function buildExhaust(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const tubeMat = metal(finishColor, 0.95, 0.25);
  const darkMat = metal('#2a2a2e', 0.7, 0.5);
  const tintMat = metal('#3d5a99', 0.9, 0.35);
  const mkTube = (pts: [number, number, number][]) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return mesh(new THREE.TubeGeometry(curve, 40, 0.16, 16), tubeMat);
  };
  g.add(mkTube([[-1.6, 0.55, 0], [-0.9, 0.55, 0], [-0.4, 0.2, 0], [0.1, 0.05, 0]]));
  g.add(mkTube([[-1.6, -0.55, 0], [-0.9, -0.55, 0], [-0.4, -0.2, 0], [0.1, -0.05, 0]]));
  // Weld beads + heat-tint rings where the tubes meet the muffler.
  for (const y of [0.05, -0.05]) {
    const bead = weldBead(0.17, 0.025, 0.1, y, 0);
    bead.rotation.y = Math.PI / 2;
    g.add(bead);
    const tint = mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 32), tintMat, -0.05, y, 0);
    tint.rotation.y = Math.PI / 2;
    g.add(tint);
  }
  const muffler = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 32), darkMat, 0.75, 0, 0);
  muffler.rotation.z = Math.PI / 2;
  g.add(muffler);
  // Muffler end cap + perforated tip.
  const cap = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.06, 32), tubeMat, 1.32, 0, 0);
  cap.rotation.z = Math.PI / 2;
  g.add(cap);
  const tip = mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 24), tubeMat, 1.5, 0, 0);
  tip.rotation.z = Math.PI / 2;
  g.add(tip);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 6), darkMat, 1.5, Math.cos(a) * 0.17, Math.sin(a) * 0.17));
  }
  // Active valve + mounting bracket with bolts.
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 16), darkMat, 0.35, 0.5, 0));
  const bracket = mesh(new THREE.BoxGeometry(0.08, 0.5, 0.3), darkMat, -0.6, 0, 0);
  g.add(bracket);
  g.add(bolt(0.05, -0.6, 0.18, 0.17));
  g.add(bolt(0.05, -0.6, -0.18, 0.17));
  return { group: g, finishMaterials: [tubeMat] };
}

// ---------------------------------------------------------------- turbo ---
function buildTurbo(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const housingMat = metal(finishColor, 0.85, 0.3);
  const steelMat = metal('#8f8f96', 0.95, 0.22);
  const darkMat = metal('#2a2a2e', 0.7, 0.5);
  const volute = mesh(new THREE.TorusGeometry(0.85, 0.42, 24, 64), housingMat);
  g.add(volute);
  // Volute vanes on the housing face.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const vane = mesh(new THREE.BoxGeometry(0.06, 0.3, 0.1), darkMat, Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.44);
    vane.rotation.z = a + 0.6;
    g.add(vane);
  }
  // Housing bolt circle.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(bolt(0.05, Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0.2, steelMat));
  }
  const core = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 32), steelMat, 0, 0, 0.35);
  core.rotation.x = Math.PI / 2;
  g.add(core);
  const intake = mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.7, 32), steelMat, 0, 0, 0.9);
  intake.rotation.x = Math.PI / 2;
  g.add(intake);
  // Compressor blades fanning inside the intake mouth.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const blade = mesh(new THREE.BoxGeometry(0.05, 0.42, 0.3), housingMat, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 1.2);
    blade.rotation.z = a + 0.5;
    g.add(blade);
  }
  const pipe = mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.3, 20), housingMat, 0.9, -0.75, 0);
  pipe.rotation.z = 0.6;
  g.add(pipe);
  const flange = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 20), steelMat, 1.22, -1.28, 0);
  flange.rotation.z = 0.6;
  g.add(flange);
  // Oil feed line + wastegate actuator.
  const oilCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.5, 0.3), new THREE.Vector3(0.3, 0.9, 0.3), new THREE.Vector3(0.6, 0.95, 0.2),
  ]);
  g.add(mesh(new THREE.TubeGeometry(oilCurve, 16, 0.04, 8), steelMat));
  g.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.4, 16), darkMat, -0.7, 0.85, 0));
  return { group: g, finishMaterials: [housingMat] };
}

// ------------------------------------------------------------------ wing ---
function buildWing(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const carbonMat = carbon();
  const accentMat = metal(finishColor, 0.7, 0.35);
  const steelMat = metal('#9a9aa0', 0.95, 0.25);
  const plane = mesh(new THREE.BoxGeometry(3.1, 0.1, 0.85), carbonMat, 0, 0.55, 0);
  plane.rotation.x = -0.12;
  g.add(plane);
  const stripe = mesh(new THREE.BoxGeometry(3.12, 0.04, 0.12), accentMat, 0, 0.61, -0.32);
  stripe.rotation.x = -0.12;
  g.add(stripe);
  // Gurney flap on the trailing edge.
  const flap = mesh(new THREE.BoxGeometry(3.1, 0.12, 0.03), accentMat, 0, 0.63, 0.42);
  flap.rotation.x = -0.12;
  g.add(flap);
  for (const x of [-0.95, 0.95]) {
    const mount = mesh(new THREE.BoxGeometry(0.12, 0.9, 0.5), carbonMat, x, 0.05, 0.1);
    mount.rotation.x = 0.25;
    g.add(mount);
    // Adjustment holes down the swan-neck mount.
    for (let i = 0; i < 3; i++) {
      g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 8), steelMat, x, -0.15 + i * 0.28, 0.28));
    }
    g.add(bolt(0.05, x, 0.42, 0.3, steelMat));
  }
  // Endplates with bolt circles.
  for (const x of [-1.58, 1.58]) {
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.55, 0.9), carbonMat, x, 0.55, 0));
    for (const [dy, dz] of [[-0.2, -0.35], [0.2, -0.35], [-0.2, 0.35], [0.2, 0.35]] as const) {
      const b = bolt(0.04, x + (x > 0 ? 0.05 : -0.05), 0.55 + dy, dz, steelMat);
      b.rotation.y = Math.PI / 2;
      g.add(b);
    }
  }
  return { group: g, finishMaterials: [accentMat] };
}

// ------------------------------------------------------------------ seat ---
function buildSeat(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const shellMat = carbon();
  const trimMat = metal(finishColor, 0.4, 0.6);
  const darkMat = metal('#17171a', 0.5, 0.5);
  const base = mesh(new THREE.BoxGeometry(1.15, 0.22, 1.25), shellMat, 0, -0.35, 0.15);
  g.add(base);
  const back = mesh(new THREE.BoxGeometry(1.1, 1.7, 0.22), shellMat, 0, 0.55, -0.55);
  back.rotation.x = -0.28;
  g.add(back);
  // Harness pass-through slots in the backrest.
  for (const x of [-0.28, 0.28]) {
    const slot = mesh(new THREE.BoxGeometry(0.16, 0.3, 0.26), darkMat, x, 0.95, -0.62);
    slot.rotation.x = -0.28;
    g.add(slot);
  }
  // Bolsters + shoulders with contrast stitching dashes.
  for (const x of [-0.55, 0.55]) {
    const bolster = mesh(new THREE.BoxGeometry(0.18, 0.5, 0.9), trimMat, x, -0.15, 0.15);
    g.add(bolster);
    const shoulder = mesh(new THREE.BoxGeometry(0.16, 0.8, 0.3), trimMat, x, 0.85, -0.42);
    shoulder.rotation.x = -0.28;
    g.add(shoulder);
    for (let i = 0; i < 6; i++) {
      const stitch = mesh(new THREE.BoxGeometry(0.03, 0.05, 0.02), metal('#e8e4da', 0.2, 0.7), x + (x > 0 ? -0.1 : 0.1), -0.32 + i * 0.07, 0.61);
      g.add(stitch);
    }
  }
  const headrest = mesh(new THREE.BoxGeometry(0.6, 0.3, 0.2), trimMat, 0, 1.42, -0.78);
  headrest.rotation.x = -0.28;
  g.add(headrest);
  g.add(badge(0.3, 0.1, 0, 1.42, -0.67));
  // Seat rails underneath.
  for (const x of [-0.4, 0.4]) {
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.12, 1.2), darkMat, x, -0.52, 0.15));
  }
  return { group: g, finishMaterials: [trimMat] };
}

// -------------------------------------------------------------- coilover ---
function buildCoilover(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const finishMat = metal(finishColor, 0.75, 0.3);
  const steelMat = metal('#8f8f96', 0.95, 0.22);
  const darkMat = metal('#2a2a2e', 0.7, 0.5);
  const body = mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 24), darkMat, 0, 0, 0);
  g.add(body);
  // Machined grooves on the damper body.
  for (const y of [-0.4, 0.1, 0.55]) {
    const ring = mesh(new THREE.TorusGeometry(0.225, 0.012, 8, 32), steelMat, 0, y, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  }
  const shaft = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 16), steelMat, 0, 1.15, 0);
  g.add(shaft);
  // Spring perch adjuster rings with notches.
  for (const y of [-0.72, -0.58]) {
    const perch = mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 24), finishMat, 0, y, 0);
    g.add(perch);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.add(mesh(new THREE.BoxGeometry(0.06, 0.1, 0.06), darkMat, Math.cos(a) * 0.46, y, Math.sin(a) * 0.46));
    }
  }
  const topMount = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 24), finishMat, 0, 1.7, 0);
  g.add(topMount);
  // Top-mount studs.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 8), steelMat, Math.cos(a) * 0.18, 1.8, Math.sin(a) * 0.18));
  }
  const lowerMount = mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.3, 20), finishMat, 0, -0.9, 0);
  g.add(lowerMount);
  g.add(bolt(0.07, 0, -0.9, 0.17, steelMat));
  // Spring helix around the damper.
  const pts: THREE.Vector3[] = [];
  const coils = 7;
  for (let i = 0; i <= coils * 20; i++) {
    const t = i / (coils * 20);
    const a = t * coils * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.42, -0.75 + t * 1.9, Math.sin(a) * 0.42));
  }
  const helix = new THREE.CatmullRomCurve3(pts);
  g.add(mesh(new THREE.TubeGeometry(helix, 300, 0.075, 10), finishMat));
  // Helper spring (shorter, tighter helix at the top).
  const pts2: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const a = t * 3 * Math.PI * 2;
    pts2.push(new THREE.Vector3(Math.cos(a) * 0.34, 1.15 + t * 0.35, Math.sin(a) * 0.34));
  }
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 90, 0.05, 8), steelMat));
  // Remote reservoir + hose + adjuster knob + bracket.
  const reservoir = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 20), steelMat, 0.85, 0.35, 0);
  g.add(reservoir);
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 0.6, 0), new THREE.Vector3(0.55, 0.75, 0), new THREE.Vector3(0.8, 0.62, 0),
  ]);
  g.add(mesh(new THREE.TubeGeometry(hoseCurve, 24, 0.05, 8), darkMat));
  const adjuster = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16), finishMat, 0.85, 0.78, 0);
  g.add(adjuster);
  g.add(mesh(new THREE.BoxGeometry(0.1, 0.5, 0.2), darkMat, 0.85, 0.05, 0));
  g.add(badge(0.24, 0.1, 0.85, 0.35, 0.17));
  // The coilover is tall — scale the whole assembly down so the shaft and
  // top mount stay inside the viewer frame.
  g.scale.setScalar(0.78);
  g.position.y = -0.12;
  return { group: g, finishMaterials: [finishMat] };
}

// -------------------------------------------------------------- steering ---
function buildSteering(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const darkMat = metal('#1b1b1e', 0.4, 0.6);
  const trimMat = metal(finishColor, 0.4, 0.55);
  const steelMat = metal('#8f8f96', 0.9, 0.25);
  const carbonMat = carbon();
  const rim = mesh(new THREE.TorusGeometry(1.15, 0.16, 20, 72), darkMat);
  rim.scale.set(1, 0.92, 1);
  g.add(rim);
  // Stitching dashes around the rim.
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (a > Math.PI * 0.15 && a < Math.PI * 0.85) continue; // keep the top clear for the shift strip
    const stitch = mesh(new THREE.BoxGeometry(0.03, 0.05, 0.02), metal('#e8e4da', 0.2, 0.7), Math.cos(a) * 1.15, Math.sin(a) * 1.06, 0.17);
    stitch.rotation.z = a;
    g.add(stitch);
  }
  // Alcantara grip arcs at 9 and 3 o'clock.
  for (const a of [Math.PI * 0.75, Math.PI * 0.25]) {
    const grip = mesh(new THREE.TorusGeometry(1.15, 0.19, 16, 24, 0.7), trimMat);
    grip.rotation.z = a - 0.35;
    grip.scale.set(1, 0.92, 1);
    g.add(grip);
  }
  // Three carbon spokes + hub.
  for (const a of [Math.PI / 2, Math.PI * 1.25, Math.PI * 1.75]) {
    const spoke = mesh(new THREE.BoxGeometry(0.22, 0.85, 0.14), carbonMat, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0);
    spoke.rotation.z = a - Math.PI / 2;
    g.add(spoke);
  }
  const hub = mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.3, 32), darkMat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(bolt(0.04, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.17, steelMat));
  }
  const badgeM = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 24), trimMat);
  badgeM.rotation.x = Math.PI / 2;
  g.add(badgeM);
  // Shift-light strip at twelve o'clock.
  for (let i = 0; i < 5; i++) {
    const led = mesh(new THREE.BoxGeometry(0.12, 0.05, 0.05),
      metal(i < 2 ? '#E4572E' : i < 4 ? '#FFC400' : '#7BA05B', 0.3, 0.4), -0.28 + i * 0.14, 1.06, 0.1);
    g.add(led);
  }
  // Paddle shifters behind the rim + spoke buttons.
  for (const x of [-0.62, 0.62]) {
    const paddle = mesh(new THREE.BoxGeometry(0.1, 0.5, 0.04), steelMat, x, 0.15, -0.22);
    paddle.rotation.z = x > 0 ? -0.25 : 0.25;
    g.add(paddle);
  }
  for (const [bx, by] of [[-0.32, -0.35], [0.32, -0.35]] as const) {
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), trimMat, bx, by, 0.1));
  }
  // Flat bottom.
  const flat = mesh(new THREE.BoxGeometry(0.85, 0.14, 0.16), darkMat, 0, -1.06, 0);
  g.add(flat);
  return { group: g, finishMaterials: [trimMat] };
}

// ------------------------------------------------------------ intercooler ---
function buildIntercooler(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const coreMat = metal('#b9babf', 0.9, 0.3);
  const tankMat = metal(finishColor, 0.8, 0.3);
  const darkMat = metal('#2a2a2e', 0.7, 0.5);
  const steelMat = metal('#9a9aa0', 0.95, 0.25);
  g.add(mesh(new THREE.BoxGeometry(2.6, 1.0, 0.5), coreMat, 0, 0, 0));
  // Cooling fins: thin vertical plates across the core face.
  for (let i = 0; i < 13; i++) {
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.96, 0.52), darkMat, -1.2 + i * 0.2, 0, 0));
  }
  // Horizontal louvre lines across the core.
  for (let i = 0; i < 5; i++) {
    g.add(mesh(new THREE.BoxGeometry(2.56, 0.03, 0.52), steelMat, 0, -0.4 + i * 0.2, 0));
  }
  // End tanks + weld beads along the tank seams.
  const tankL = mesh(new THREE.BoxGeometry(0.45, 0.85, 0.55), tankMat, -1.5, 0, 0);
  g.add(tankL);
  const tankR = mesh(new THREE.BoxGeometry(0.45, 0.85, 0.55), tankMat, 1.5, 0, 0);
  g.add(tankR);
  for (const x of [-1.28, 1.28]) {
    const bead = weldBead(0.42, 0.02, x, 0, 0, tankMat);
    bead.rotation.y = Math.PI / 2;
    bead.scale.set(1, 1, 1);
    g.add(bead);
  }
  // Inlet/outlet pipes with bead rings.
  const pipeL = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 20), tankMat, -1.75, 0.35, 0);
  pipeL.rotation.z = 0.7;
  g.add(pipeL);
  const pipeR = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 20), tankMat, 1.75, -0.35, 0);
  pipeR.rotation.z = 0.7;
  g.add(pipeR);
  for (const [px, py] of [[-1.95, 0.55], [1.95, -0.55]] as const) {
    const ring = mesh(new THREE.TorusGeometry(0.21, 0.025, 8, 24), steelMat, px, py, 0);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.y = 0.7;
    g.add(ring);
  }
  // Mounting tabs with bolt holes + maker's badge.
  for (const x of [-0.9, 0.9]) {
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.12, 0.5), darkMat, x, 0.56, 0));
    g.add(bolt(0.045, x, 0.63, 0, steelMat));
  }
  g.add(badge(0.5, 0.14, 0, 0, 0.27));
  return { group: g, finishMaterials: [tankMat] };
}

// ----------------------------------------------------------------- intake ---
function buildIntake(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const bodyMat = metal(finishColor, 0.8, 0.3);
  const steelMat = metal('#8f8f96', 0.95, 0.22);
  const darkMat = metal('#2a2a2e', 0.7, 0.5);
  const plenum = mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.4, 24), bodyMat, 0, 0.55, 0);
  plenum.rotation.z = Math.PI / 2;
  g.add(plenum);
  // Cast texture ribs along the plenum.
  for (let i = 0; i < 6; i++) {
    const rib = mesh(new THREE.TorusGeometry(0.43, 0.015, 8, 32), darkMat, -1.0 + i * 0.4, 0.55, 0);
    rib.rotation.y = Math.PI / 2;
    g.add(rib);
  }
  // Four runners with weld beads at the plenum joint + trumpet mouths.
  for (let i = 0; i < 4; i++) {
    const x = -0.9 + i * 0.6;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0.3, 0),
      new THREE.Vector3(x, -0.15, 0.18),
      new THREE.Vector3(x, -0.55, 0.35),
    ]);
    g.add(mesh(new THREE.TubeGeometry(curve, 20, 0.14, 12), bodyMat));
    const bead = weldBead(0.15, 0.02, x, 0.28, 0);
    bead.rotation.x = Math.PI / 2;
    g.add(bead);
    const trumpet = mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.12, 16), steelMat, x, 0.32, 0);
    g.add(trumpet);
  }
  // Flange plate + bolt circle.
  g.add(mesh(new THREE.BoxGeometry(2.3, 0.12, 0.5), darkMat, 0, -0.62, 0.35));
  for (let i = 0; i < 8; i++) {
    const x = -1.05 + i * 0.3;
    g.add(bolt(0.045, x, -0.55, 0.6, steelMat));
  }
  // Throttle body + butterfly disc + linkage arm.
  const throttle = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 24), steelMat, 1.5, 0.55, 0);
  throttle.rotation.z = Math.PI / 2;
  g.add(throttle);
  const butterfly = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 24), darkMat, 1.5, 0.55, 0);
  butterfly.rotation.x = Math.PI / 2;
  butterfly.rotation.y = 0.5;
  g.add(butterfly);
  g.add(mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), steelMat, 1.5, 0.9, 0.1));
  // Vacuum nipples + maker's badge.
  for (const x of [-0.4, 0.4]) {
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 10), steelMat, x, 0.95, 0));
  }
  g.add(badge(0.5, 0.14, 0, 0.55, 0.44));
  return { group: g, finishMaterials: [bodyMat] };
}

// -------------------------------------------------------------------- diff ---
function buildDiff(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const steelMat = metal('#8f8f96', 0.95, 0.22);
  const plateMat = metal(finishColor, 0.8, 0.3);
  const darkMat = metal('#2a2a2e', 0.7, 0.5);
  // Ring gear: toothed disc.
  const ring = mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.28, 48), steelMat);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const tooth = mesh(new THREE.BoxGeometry(0.14, 0.3, 0.14), steelMat, Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0);
    tooth.rotation.z = a;
    g.add(tooth);
  }
  // Bolt circle on the ring gear face.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 10), darkMat, Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0));
  }
  // Housing: open carrier shell with reinforcing ribs.
  const housing = mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.5, 32, 1, true), plateMat, 0, 0, -0.4);
  housing.rotation.x = Math.PI / 2;
  g.add(housing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = mesh(new THREE.BoxGeometry(0.08, 1.5, 0.1), plateMat, Math.cos(a) * 0.86, Math.sin(a) * 0.86, -0.4);
    rib.rotation.z = a;
    g.add(rib);
  }
  // Pinion gear with its own teeth + shaft.
  const pinion = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 20), steelMat, 0, -1.05, -0.15);
  pinion.rotation.x = 0.5;
  g.add(pinion);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tooth = mesh(new THREE.BoxGeometry(0.09, 0.5, 0.08), steelMat, Math.cos(a) * 0.32, -1.05 + Math.sin(a) * 0.32, -0.15);
    tooth.rotation.z = a;
    tooth.rotation.x = 0.5;
    g.add(tooth);
  }
  const shaft = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.1, 14), steelMat, 0, -1.5, -0.35);
  shaft.rotation.x = 0.5;
  g.add(shaft);
  // Clutch plate stack.
  for (let i = 0; i < 3; i++) {
    const plate = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 28), plateMat, 0, 0, 0.2 + i * 0.09);
    plate.rotation.x = Math.PI / 2;
    g.add(plate);
  }
  // Fill plug + bearing caps.
  g.add(bolt(0.09, 0.7, 0.5, -0.4, steelMat));
  for (const x of [-0.5, 0.5]) {
    g.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 16), darkMat, x, 0, -0.68));
  }
  return { group: g, finishMaterials: [plateMat] };
}

// -------------------------------------------------------------- headlight ---
function buildHeadlight(finishColor: string): BuiltModel {
  const g = new THREE.Group();
  const housingMat = metal('#1b1b1e', 0.5, 0.4);
  const accentMat = metal(finishColor, 0.6, 0.35);
  const steelMat = metal('#9a9aa0', 0.95, 0.25);
  const lensMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#cfd6dd'), metalness: 0.1, roughness: 0.15, transparent: true, opacity: 0.55 });
  const housing = mesh(new THREE.BoxGeometry(2.4, 0.7, 0.9), housingMat, 0, 0, 0);
  g.add(housing);
  // Cooling fins on the back of the housing.
  for (let i = 0; i < 8; i++) {
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.6, 0.5), housingMat, -0.9 + i * 0.26, 0, -0.55));
  }
  const brow = mesh(new THREE.BoxGeometry(2.42, 0.12, 0.92), accentMat, 0, 0.38, 0);
  g.add(brow);
  const lens = mesh(new THREE.BoxGeometry(2.3, 0.55, 0.1), lensMat, 0, 0, 0.46);
  g.add(lens);
  // Lens retaining clips along the top edge.
  for (let i = 0; i < 5; i++) {
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.1, 0.12), steelMat, -0.9 + i * 0.45, 0.32, 0.46));
  }
  // LED segment row: 7 emissive blocks.
  for (let i = 0; i < 7; i++) {
    const led = mesh(new THREE.BoxGeometry(0.2, 0.16, 0.08),
      new THREE.MeshStandardMaterial({ color: new THREE.Color('#fff4d6'), emissive: new THREE.Color('#ffe9a8'), emissiveIntensity: 1.6, metalness: 0.2, roughness: 0.3 }),
      -0.9 + i * 0.3, 0.08, 0.42);
    g.add(led);
  }
  // Amber indicator segment at the outer edge.
  g.add(mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#ff9a3d'), emissive: new THREE.Color('#ff8c1a'), emissiveIntensity: 1.4 }), 1.08, 0.08, 0.42));
  // Projector lenses.
  for (const x of [-0.55, 0.55]) {
    const proj = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 24), accentMat, x, -0.18, 0.44);
    proj.rotation.x = Math.PI / 2;
    g.add(proj);
    const glass = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: new THREE.Color('#9fc4e8'), metalness: 0.4, roughness: 0.1 }), x, -0.18, 0.46);
    glass.rotation.x = Math.PI / 2;
    g.add(glass);
  }
  // DRL strip along the bottom edge.
  g.add(mesh(new THREE.BoxGeometry(2.2, 0.05, 0.06),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#ffffff'), emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.2 }), 0, -0.32, 0.47));
  // Mounting brackets + bolts.
  for (const x of [-1.0, 1.0]) {
    g.add(mesh(new THREE.BoxGeometry(0.25, 0.12, 0.4), steelMat, x, -0.42, -0.2));
    g.add(bolt(0.05, x, -0.35, -0.2, steelMat));
  }
  return { group: g, finishMaterials: [accentMat] };
}

export function buildModel(type: ModelType, finishColor: string): BuiltModel {
  switch (type) {
    case 'brake': return buildBrake(finishColor);
    case 'wheel': return buildWheel(finishColor);
    case 'exhaust': return buildExhaust(finishColor);
    case 'turbo': return buildTurbo(finishColor);
    case 'wing': return buildWing(finishColor);
    case 'seat': return buildSeat(finishColor);
    case 'coilover': return buildCoilover(finishColor);
    case 'steering-wheel': return buildSteering(finishColor);
    case 'intercooler': return buildIntercooler(finishColor);
    case 'manifold': return buildIntake(finishColor);
    case 'differential': return buildDiff(finishColor);
    case 'headlight': return buildHeadlight(finishColor);
  }
}
