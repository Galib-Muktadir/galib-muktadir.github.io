// "Inside a prestressed girder": one girder, four stages. Bending is exaggerated
// and applied in the vertex shader, so concrete, strands and truck move together.
import * as THREE from 'three';

const L = 34;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Stage { camber: number; clear: number; strands: number; force: number; truck: number }
const STAGES: Stage[] = [
  { camber: 0, clear: 0, strands: 0, force: 0, truck: 0 },
  { camber: 0, clear: 1, strands: 1, force: 0, truck: 0 },
  { camber: 1.5, clear: 1, strands: 1, force: 1, truck: 0 },
  { camber: 0.25, clear: 1, strands: 1, force: 1, truck: 1 },
];

export function mountGirder(host: HTMLElement) {
  const canvas = host.querySelector('canvas')!;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x35604a, 1.9));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.6);
  key.position.set(-20, 26, 30);
  scene.add(key);

  const camber = { value: 0 };
  const bend = <T extends THREE.Material>(m: T) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uCamber = camber;
      s.vertexShader = 'uniform float uCamber;\n' + s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\ntransformed.y += uCamber * (1.0 - pow(2.0 * position.x / ${L.toFixed(1)}, 2.0));`,
      );
    };
    return m;
  };

  const root = new THREE.Group();
  scene.add(root);

  // Concrete
  const outline: [number, number][] = [
    [-2.1, 4], [2.1, 4], [2.1, 3.55], [0.55, 3.1], [0.45, 1.5], [1.35, 0.95], [1.35, 0],
    [-1.35, 0], [-1.35, 0.95], [-0.45, 1.5], [-0.55, 3.1], [-2.1, 3.55],
  ];
  const shape = new THREE.Shape();
  outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: L, steps: 48, bevelEnabled: false });
  geo.translate(0, 0, -L / 2);
  geo.rotateY(Math.PI / 2);
  const concrete = bend(new THREE.MeshStandardMaterial({ color: 0xefe3cc, roughness: 0.85, transparent: true, side: THREE.DoubleSide }));
  const body = new THREE.Mesh(geo, concrete);
  body.renderOrder = 2;
  root.add(body);
  // Outline drawn with many points along the length so that it can bend too.
  const pts: number[] = [];
  outline.forEach(([z, y], i) => {
    for (let k = 0; k < 48; k++) pts.push(-L / 2 + (k * L) / 48, y, z, -L / 2 + ((k + 1) * L) / 48, y, z);
    const [z2, y2] = outline[(i + 1) % outline.length];
    for (const x of [-L / 2, L / 2]) pts.push(x, y, z, x, y2, z2);
  });
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
    bend(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })),
  );
  root.add(lines);

  // Strands: straight in the bottom flange, two pairs harped up through the web
  const steel = bend(new THREE.MeshStandardMaterial({ color: 0xfdd835, roughness: 0.4, metalness: 0.15, emissive: 0x6b5200, transparent: true }));
  const strand = (z: number, y: number, harp: number) => {
    const p = Array.from({ length: 41 }, (_, i) => {
      const x = -L / 2 - 0.9 + (i * (L + 1.8)) / 40;
      const out = Math.max(0, (Math.abs(x) - L * 0.12) / (L * 0.38));
      return new THREE.Vector3(x, y + harp * out, z);
    });
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 80, 0.085, 7), steel);
    root.add(m);
  };
  for (const z of [-0.95, -0.55, 0.55, 0.95]) for (const y of [0.3, 0.65]) strand(z, y, 0);
  for (const z of [-0.18, 0.18]) for (const y of [0.35, 0.75]) strand(z, y, 2.35);

  // Prestress arrows push inwards at both ends
  const arrowMat = new THREE.MeshStandardMaterial({ color: 0xfdd835, emissive: 0x6b5200, transparent: true });
  const arrows = [-1, 1].map((side) => {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 24).rotateZ((side * Math.PI) / 2), arrowMat);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.5, 16).rotateZ(Math.PI / 2), arrowMat);
    shaft.position.x = side * 1.4;
    g.add(cone, shaft);
    g.position.set(side * (L / 2 + 1.8), 1.2, 0);
    root.add(g);
    return g;
  });

  // Supports and truck
  for (const side of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 4.6), new THREE.MeshStandardMaterial({ color: 0x6fa36f, roughness: 0.9 }));
    s.position.set(side * (L / 2 - 1), -0.92, 0);
    root.add(s);
  }
  const truckMat = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: true });
  const mats = [truckMat(0xfbf6ea), truckMat(0x79a948), truckMat(0x0d2219)];
  const truck = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    truck.add(o);
  };
  add(new THREE.BoxGeometry(7, 2.6, 2.6), mats[0], -0.8, 2.2);
  add(new THREE.BoxGeometry(1.9, 2, 2.5), mats[1], 3.9, 1.9);
  for (const x of [-3.2, -1.9, 3.7]) for (const z of [-1.15, 1.15])
    add(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 18).rotateX(Math.PI / 2), mats[2], x, 0.55, z);
  root.add(truck);

  const now: Stage = { ...STAGES[0] };
  let goal = STAGES[0];
  const apply = () => {
    camber.value = now.camber;
    concrete.opacity = 1 - now.clear * 0.74;
    concrete.depthWrite = now.clear < 0.05;
    lines.material.opacity = 0.15 + now.clear * 0.6;
    steel.opacity = now.strands;
    arrowMat.opacity = now.force;
    arrows.forEach((g, i) => { g.visible = now.force > 0.02; g.position.x = (i ? 1 : -1) * (L / 2 + 1.8 + (1 - now.force) * 2); });
    mats.forEach((m) => (m.opacity = now.truck));
    truck.visible = now.truck > 0.02;
    truck.position.set(0, 4 + now.camber + (1 - now.truck) * 4, 0);
  };

  let yaw = -0.46, drag: number | null = null, yaw0 = 0, dist = 60;
  const draw = () => {
    camera.position.set(Math.sin(yaw) * dist, 13, Math.cos(yaw) * dist);
    camera.lookAt(0, 2.8, 0);
    renderer.render(scene, camera);
  };
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    dist = Math.max(48, 84 / camera.aspect);
    camera.updateProjectionMatrix();
    draw();
  };

  let raf = 0, last = 0;
  const tick = (ms: number) => {
    const k = 1 - Math.exp(-Math.min((ms - last) / 1000, 0.05) * 4.5);
    last = ms;
    let moving = false;
    for (const p of Object.keys(now) as (keyof Stage)[]) {
      const d = goal[p] - now[p];
      if (Math.abs(d) > 0.002) { now[p] += d * k; moving = true; } else now[p] = goal[p];
    }
    apply();
    draw();
    raf = moving ? requestAnimationFrame(tick) : 0;
  };

  const show = (i: number) => {
    goal = STAGES[i];
    if (reduced) { Object.assign(now, goal); apply(); draw(); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };

  canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; yaw0 = yaw; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag === null) return;
    yaw = THREE.MathUtils.clamp(yaw0 - (e.clientX - drag) * 0.006, -1.35, 1.35);
    if (!raf) draw();
  });
  const end = () => (drag = null);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  apply();
  new ResizeObserver(resize).observe(host);
  return show;
}
