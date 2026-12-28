// The optimization demo in 3D: the bridge girder with its steel, and the building
// frame, while the search changes them. A part that has just changed lights up, and
// an outline or faint shell shows the size it started from. Sections are to scale.
// The girder's length is drawn at a quarter of it, and its steel a little thicker.
import * as THREE from 'three';
import { FRAME, frame, GIRDER, girder, strands, STRETCHES, stirrups, zone, type Genes } from './optimizer';

const M = 1 / 1000; // millimetres to metres
const SAND = new THREE.Color(0xefe3cc), LEAF = new THREE.Color(0xa9cf76), SUN = new THREE.Color(0xffc400), STEEL = new THREE.Color(0xff7a3d), TIE = new THREE.Color(0x8fd0b4);
const LINES = FRAME.bays + 1, SPAN = FRAME.bays * FRAME.bay * M, RISE = FRAME.height * M, TALL = FRAME.storeys * RISE;

export type Kind = 'girder' | 'frame';

const SHRINK = 0.25; // how much of the girder's length is drawn
const HALF = (GIRDER.span / 2) * M * SHRINK; // from the girder end to mid-span

/** Corners of the girder section, clockwise from the top left, in metres. */
const corners = ([h, bt, tt, tw, bb, tb]: Genes): [number, number][] => {
  const top = h * M, a = (bt * M) / 2, w = (tw * M) / 2, b = (bb * M) / 2, t = top - tt * M, u = tb * M;
  return [[-a, top], [a, top], [a, t], [w, t], [w, u], [b, u], [b, 0], [-b, 0], [-b, u], [-w, u], [-w, t], [-a, t]];
};

/** Lines around both ends of the girder and along its corners. */
function outline(material: THREE.LineBasicMaterial) {
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), material);
  const at = new THREE.BufferAttribute(new Float32Array(12 * 6 * 3), 3);
  lines.geometry.setAttribute('position', at);
  lines.frustumCulled = false;
  const set = (g: Genes) => {
    const c = corners(g), z = HALF / 2;
    let n = 0;
    c.forEach(([x, y], i) => {
      const [p, q] = c[(i + 1) % c.length];
      for (const v of [[x, y, z], [p, q, z], [x, y, -z], [p, q, -z], [x, y, z], [x, y, -z]]) at.setXYZ(n++, v[0], v[1], v[2]);
    });
    at.needsUpdate = true;
  };
  return { lines, set };
}

function makeGirder() {
  const root = new THREE.Group();
  // See-through concrete in three blocks (top flange, web, bottom flange), so that each can light up.
  const box = new THREE.BoxGeometry(1, 1, 1);
  const parts = [0, 1, 2].map(() => new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: SAND, roughness: 0.9, transparent: true, opacity: 0.3, depthWrite: false })));
  const edge = outline(new THREE.LineBasicMaterial({ color: 0xf3f7ee, transparent: true, opacity: 0.85 }));
  const first = outline(new THREE.LineDashedMaterial({ color: 0x9cc4ae, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.75 }));
  first.set(girder.start);
  first.lines.computeLineDistances();

  const steel = new THREE.MeshStandardMaterial({ color: STEEL, roughness: 0.5 }), raisedSteel = steel.clone();
  const rod = new THREE.CylinderGeometry(0.0125, 0.0125, 1, 7);
  const straight = new THREE.InstancedMesh(rod, steel, girder.high[6]), raised = new THREE.InstancedMesh(rod, raisedSteel, girder.high[7] * 2);
  const ties = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: TIE }));
  const tieAt = new THREE.BufferAttribute(new Float32Array((GIRDER.span / 2 / 50) * 8 * 3), 3);
  ties.geometry.setAttribute('position', tieAt);
  for (const mesh of [straight, raised, ties]) mesh.frustumCulled = false;
  root.add(...parts, first.lines, edge.lines, straight, raised, ties);

  const from = new THREE.Vector3(), to = new THREE.Vector3(), way = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3(1, 1, 1);
  /** Distance from the girder end, in millimetres, to the drawing. The end faces the viewer. */
  const along = (mm: number) => HALF / 2 - mm * M * SHRINK;
  const bar = (mesh: THREE.InstancedMesh, i: number, x: number, y1: number, z1: number, y2: number, z2: number) => {
    from.set(x, y1, z1); to.set(x, y2, z2);
    way.subVectors(to, from);
    size.y = way.length();
    mesh.setMatrixAt(i, at.compose(from.add(to).multiplyScalar(0.5), turn.setFromUnitVectors(up, way.normalize()), size));
  };
  return {
    // Concrete blocks 0 to 2, straight strands 3, raised strands 4, stirrups 5
    root, owner: [[1, 5], [0], [0], [1], [2], [2], [3], [4]], glow: [0, 0, 0, 0, 0, 0],
    view: { width: 3.25, height: 2.5, middle: 0.72, lift: 0.34 },
    build(g: Genes, glow: number[], goal: Genes) {
      const [h, bt, tt, tw, bb, tb] = g;
      [[bt, tt, h - tt / 2], [tw, h - tt - tb, tb + (h - tt - tb) / 2], [bb, tb, tb / 2]].forEach(([w, t, y], i) => {
        parts[i].scale.set(w * M, t * M, HALF);
        parts[i].position.y = y * M;
        parts[i].material.color.lerpColors(SAND, SUN, glow[i]);
        parts[i].material.opacity = 0.3 + glow[i] * 0.2;
      });
      edge.set(g);

      const pattern = strands(goal), end = along(0), middle = along(GIRDER.span / 2), harp = along(GIRDER.harp);
      pattern.straight.forEach(([x, y], i) => bar(straight, i, x * M, y * M, end, y * M, middle));
      pattern.raised.forEach(([x, low, high], i) => {
        bar(raised, i * 2, x * M, (high + h - goal[0]) * M, end, low * M, harp);
        bar(raised, i * 2 + 1, x * M, low * M, harp, low * M, middle);
      });
      straight.count = pattern.straight.length;
      raised.count = pattern.raised.length * 2;
      straight.instanceMatrix.needsUpdate = raised.instanceMatrix.needsUpdate = true;
      steel.color.lerpColors(STEEL, SUN, glow[3]);
      raisedSteel.color.lerpColors(STEEL, SUN, glow[4]);

      const spacing = stirrups(goal), w = (tw / 2 - 28) * M, low = 35 * M, high = (h - 35) * M;
      let n = 0;
      STRETCHES.forEach((start, i) => {
        const stop = STRETCHES[i + 1] ?? GIRDER.span / 2;
        for (let mm = start + spacing[i] / 2; mm < stop; mm += Math.max(spacing[i], 50)) {
          const z = along(mm);
          for (const [x, y] of [[-w, low], [-w, high], [-w, high], [w, high], [w, high], [w, low], [w, low], [-w, low]]) tieAt.setXYZ(n++, x, y, z);
        }
      });
      ties.geometry.setDrawRange(0, n);
      tieAt.needsUpdate = true;
      ties.material.color.lerpColors(TIE, SUN, glow[5]);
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
    owner: [[0], [1], [2], [3, 4, 5], [3], [4], [5]],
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
  const models = { girder: makeGirder(), frame: makeFrame() };
  scene.add(models.girder.root, models.frame.root);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let kind: Kind = 'girder', now: Genes | undefined, goal: Genes = [];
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
    models.girder.root.visible = kind === 'girder';
    models.frame.root.visible = kind === 'frame';
    model.build(now, model.glow, goal);
    const reach = Math.max(width / camera.aspect, height) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(0, middle + reach * lift, reach);
    camera.lookAt(0, middle, 0);
    // The girder swings gently so that its end stays in view; the building goes around.
    model.root.rotation.y = drag + (kind === 'girder' ? -0.8 + Math.sin(time * 0.35) * 0.22 : 0.5 + time * 0.1);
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
        if (Math.abs(v - goal[i]) >= 1) for (const part of model.owner[i]) model.glow[part] = 1;
      });
    }
    kind = next;
    goal = [...genes];
  };
}
