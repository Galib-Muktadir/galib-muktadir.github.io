// The optimization demo in 3D: the bridge beam and the building frame, drawn to
// scale while the search changes them. A part that has just changed lights up, and
// a faint shell shows the size it started from.
import * as THREE from 'three';
import { FRAME, frame, SOLID, zone, type Genes } from './optimizer';

const M = 1 / 1000; // millimetres to metres
const SAND = new THREE.Color(0xefe3cc), LEAF = new THREE.Color(0xa9cf76), SUN = new THREE.Color(0xffc400);
const LINES = FRAME.bays + 1, SPAN = FRAME.bays * FRAME.bay * M, RISE = FRAME.height * M, TALL = FRAME.storeys * RISE;
const LENGTH = 3.4; // metres of beam shown

export type Kind = 'beam' | 'frame';

/** Corners of the beam section, clockwise from the top left, in metres. */
const corners = ([bt, tt, tw, bb, tb]: Genes): [number, number][] => {
  const h = SOLID.h * M, a = (bt * M) / 2, w = (tw * M) / 2, b = (bb * M) / 2, t = h - tt * M, u = tb * M;
  return [[-a, h], [a, h], [a, t], [w, t], [w, u], [b, u], [b, 0], [-b, 0], [-b, u], [-w, u], [-w, t], [-a, t]];
};

function makeBeam() {
  const root = new THREE.Group();
  // Three blocks (top flange, web, bottom flange), so that each can light up.
  const box = new THREE.BoxGeometry(1, 1, 1);
  const parts = [0, 1, 2].map(() => new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: SAND, roughness: 0.85 })));
  const edge = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x5e6a55 }));
  edge.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3 * 6), 3));
  edge.frustumCulled = false;
  const solid = new THREE.BoxGeometry(SOLID.b * M, SOLID.h * M, LENGTH + 0.02);
  const shell = new THREE.Mesh(solid, new THREE.MeshBasicMaterial({ color: 0x9cc4ae, transparent: true, opacity: 0.2, depthWrite: false }));
  const rim = new THREE.LineSegments(new THREE.EdgesGeometry(solid), new THREE.LineDashedMaterial({ color: 0xbfe0cd, dashSize: 0.07, gapSize: 0.05 }));
  rim.computeLineDistances();
  shell.position.y = rim.position.y = (SOLID.h * M) / 2;
  root.add(...parts, edge, shell, rim);
  // Gene index -> the block it shapes
  const owner = [0, 0, 1, 2, 2];
  return {
    root, owner, glow: [0, 0, 0], view: { width: 2.95, height: 2.3, middle: 0.6, lift: 0.36 },
    build(g: Genes, glow: number[]) {
      const h = SOLID.h, sizes = [[g[0], g[1], h - g[1] / 2], [g[2], h - g[1] - g[4], g[4] + (h - g[1] - g[4]) / 2], [g[3], g[4], g[4] / 2]];
      sizes.forEach(([w, t, y], i) => {
        parts[i].scale.set(w * M, t * M, LENGTH);
        parts[i].position.y = y * M;
        parts[i].material.color.lerpColors(SAND, SUN, glow[i]);
      });
      const c = corners(g), at = edge.geometry.getAttribute('position') as THREE.BufferAttribute, z = LENGTH / 2 + 0.004;
      let n = 0;
      c.forEach(([x, y], i) => {
        const [p, q] = c[(i + 1) % c.length];
        for (const v of [[x, y, z], [p, q, z], [x, y, -z], [p, q, -z], [x, y, z], [x, y, -z]]) at.setXYZ(n++, v[0], v[1], v[2]);
      });
      at.needsUpdate = true;
    },
  };
}

function makeFrame() {
  const root = new THREE.Group();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const count = { columns: LINES * LINES * FRAME.storeys, beams: 2 * LINES * FRAME.storeys };
  const pair = (material: () => THREE.Material) => [count.columns, count.beams].map((n) => {
    const mesh = new THREE.InstancedMesh(box, material(), n);
    mesh.frustumCulled = false;
    return mesh;
  });
  const real = pair(() => new THREE.MeshStandardMaterial({ roughness: 0.9 }));
  const shell = pair(() => new THREE.MeshBasicMaterial({ color: 0xbfe0cd, transparent: true, opacity: 0.2, depthWrite: false }));
  const base = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0x2d5444, roughness: 1 }));
  base.scale.set(SPAN + 4, 0.4, SPAN + 4);
  base.position.y = -0.2;
  root.add(...real, ...shell, base);

  const at = new THREE.Matrix4(), tint = new THREE.Color(), line = (i: number) => i * FRAME.bay * M - SPAN / 2;
  const fill = ([columns, beams]: THREE.InstancedMesh[], g: Genes, glow?: number[]) => {
    let c = 0, b = 0;
    const put = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
      mesh.setMatrixAt(i, at.makeScale(w, h, d).setPosition(x, y, z));
    for (let s = 0; s < FRAME.storeys; s++) {
      const k = zone(s), size = g[k] * M, wide = g[3] * M, deep = g[4 + k] * M, top = (s + 1) * RISE;
      for (let i = 0; i < LINES; i++) {
        for (let j = 0; j < LINES; j++) {
          if (glow) columns.setColorAt(c, tint.lerpColors(SAND, SUN, glow[k]));
          put(columns, c++, line(i), top - RISE / 2, line(j), size, RISE, size);
        }
        for (const along of [true, false]) {
          if (glow) beams.setColorAt(b, tint.lerpColors(LEAF, SUN, glow[3 + k]));
          put(beams, b++, along ? 0 : line(i), top - deep / 2, along ? line(i) : 0, along ? SPAN : wide, deep, along ? wide : SPAN);
        }
      }
    }
    for (const mesh of [columns, beams]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  };
  fill(shell, frame.start.map((v) => v + 10));
  return {
    root, glow: [0, 0, 0, 0, 0, 0], view: { width: 23, height: TALL + 6.5, middle: TALL / 2 - 0.9, lift: 0.26 },
    // Column thirds light parts 0 to 2, beam depths 3 to 5. Beam width lights all beams.
    owner: [0, 1, 2, -1, 3, 4, 5],
    build: (g: Genes, glow: number[]) => fill(real, g, glow),
  };
}

export function mountModel(canvas: HTMLCanvasElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x35604a, 1.7));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.6);
  key.position.set(-14, 22, 30);
  scene.add(key);
  const models = { beam: makeBeam(), frame: makeFrame() };
  scene.add(models.beam.root, models.frame.root);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let kind: Kind = 'beam', now: Genes | undefined, goal: Genes = [];
  let time = 0, drag = 0, grabbed: number | undefined, visible = false, raf = 0, last = 0;

  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !now) return;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const model = models[kind], { width, height, middle, lift } = model.view;
    models.beam.root.visible = kind === 'beam';
    models.frame.root.visible = kind === 'frame';
    model.build(now, model.glow);
    const reach = Math.max(width / camera.aspect, height) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(0, middle + reach * lift, reach);
    camera.lookAt(0, middle, 0);
    // The beam swings gently so that its section stays in view; the building goes around.
    model.root.rotation.y = drag + (kind === 'beam' ? -0.6 + Math.sin(time * 0.35) * 0.2 : 0.5 + time * 0.1);
    renderer.render(scene, camera);
  };
  const tick = (t: number) => {
    raf = visible ? requestAnimationFrame(tick) : 0;
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (!still && grabbed === undefined) time += dt;
    const k = still ? 1 : 1 - Math.exp(-dt * 7);
    if (now) now = now.map((v, i) => v + (goal[i] - v) * k);
    const glow = models[kind].glow;
    glow.forEach((v, i) => (glow[i] = v * Math.exp(-dt * 2.4)));
    draw();
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(tick);
  }).observe(canvas);
  canvas.addEventListener('pointerdown', (e) => { grabbed = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (grabbed !== undefined) { drag += (e.clientX - grabbed) * 0.01; grabbed = e.clientX; } });
  for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, () => { grabbed = undefined; });

  /** Show a design. With jump, start there at once instead of easing toward it. */
  return (next: Kind, genes: Genes, jump = false) => {
    const model = models[next];
    if (jump || next !== kind || !now) {
      now = [...genes];
      model.glow.fill(0);
    } else {
      genes.forEach((v, i) => {
        if (Math.abs(v - goal[i]) < (next === 'beam' ? 12 : 1)) return;
        const part = model.owner[i];
        if (part >= 0) model.glow[part] = 1;
        else for (let p = 3; p < 6; p++) model.glow[p] = 1;
      });
    }
    kind = next;
    goal = [...genes];
  };
}
