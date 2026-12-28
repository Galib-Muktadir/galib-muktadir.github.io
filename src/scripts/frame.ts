// The building frame from the optimization demo in 3D. Member sizes are to scale.
import * as THREE from 'three';
import { FRAME, zone, type Genes } from './optimizer';

const M = 1 / 1000; // millimetres to metres
const LINES = FRAME.bays + 1, SPAN = (FRAME.bays * FRAME.bay) * M, RISE = FRAME.height * M;

export function mountFrame(canvas: HTMLCanvasElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x35604a, 1.7));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.8);
  key.position.set(-20, 30, 34);
  scene.add(key);
  const root = new THREE.Group();
  scene.add(root);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const columns = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0xefe3cc, roughness: 0.9 }), LINES * LINES * FRAME.storeys);
  const beams = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0xa9cf76, roughness: 0.9 }), 2 * LINES * FRAME.storeys);
  const base = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0x2d5444, roughness: 1 }));
  base.scale.set(SPAN + 5, 0.5, SPAN + 5);
  base.position.y = -0.25;
  for (const mesh of [columns, beams]) mesh.frustumCulled = false;
  root.add(columns, beams, base);

  const at = new THREE.Matrix4(), line = (i: number) => i * FRAME.bay * M - SPAN / 2;
  const place = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    mesh.setMatrixAt(i, at.makeScale(w, h, d).setPosition(x, y, z));

  let now: Genes | undefined, goal: Genes | undefined, turn = 0.62, visible = false, raf = 0, last = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const build = (g: Genes) => {
    let c = 0, b = 0;
    for (let s = 0; s < FRAME.storeys; s++) {
      const size = g[zone(s)] * M, wide = g[3] * M, deep = g[4 + zone(s)] * M, top = (s + 1) * RISE;
      for (let i = 0; i < LINES; i++) {
        for (let k = 0; k < LINES; k++) place(columns, c++, line(i), top - RISE / 2, line(k), size, RISE, size);
        place(beams, b++, 0, top - deep / 2, line(i), SPAN, deep, wide);
        place(beams, b++, line(i), top - deep / 2, 0, wide, deep, SPAN);
      }
    }
    columns.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true;
  };
  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    // Far enough back for the whole building to fit the narrower side.
    const reach = Math.max(36 / camera.aspect, 38) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(0, 14 + reach * 0.3, reach * 0.96);
    camera.lookAt(0, 13.2, 0);
    root.rotation.y = turn;
    renderer.render(scene, camera);
  };
  const tick = (t: number) => {
    raf = visible ? requestAnimationFrame(tick) : 0;
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (!still) turn += dt * 0.12;
    if (now && goal) {
      const k = still ? 1 : 1 - Math.exp(-dt * 9);
      now = now.map((v, i) => v + (goal![i] - v) * k);
      build(now);
    }
    draw();
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(tick);
  }).observe(canvas);

  return (g: Genes, jump = false) => {
    goal = g;
    if (jump || !now) { now = [...g]; build(now); }
  };
}
