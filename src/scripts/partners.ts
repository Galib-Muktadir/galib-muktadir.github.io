// Partnership on the About page: a university, a works and a public office share ideas,
// and a better bridge stands between them.
import * as THREE from 'three';
import { adder, bake, cube, hash, makeStage, mat, rising, step } from './stage';

const SITES: [number, number][] = [[-1, -8.6], [-8.4, 5.2], [8.6, 4.4]]; // academic, industrial, public
const TOPS = [7.6, 7.4, 8.2];

export function mountPartners(canvas: HTMLCanvasElement, label: (i: number, left: number, top: number) => void) {
  const stage = makeStage(canvas, { x: 0, y: 1.4, z: 0, yaw: 0.6, pitch: 0.66, width: 37, height: 31 }, 24);
  if (!stage) return;
  const { scene, add } = stage;
  const sand = mat(0xefe3cc), stone = mat(0xdccba9), dark = mat(0x33372f), glass = mat(0x39584d), grass = mat(0x8ab558), roof = mat(0x4a8a45), sun = mat(0xfdd835), road = mat(0x6d7468);
  add(new THREE.CylinderGeometry(14.4, 13.2, 3.4, 48), mat(0x9b835f), 0, -2, 0);
  add(new THREE.CylinderGeometry(14.5, 14.5, 0.5, 48), grass, 0, -0.25, 0);
  add(new THREE.CylinderGeometry(4.9, 4.9, 0.1, 40), mat(0x7fb3a8, { flatShading: false }), 0, 0.03, 0.4).castShadow = false;
  // Paths between the partners
  SITES.forEach(([x, z], i) => {
    const [x2, z2] = SITES[(i + 1) % 3], p = add(cube(1.1, 0.06, Math.hypot(x2 - x, z2 - z)), road, (x + x2) / 2, 0.05, (z + z2) / 2);
    p.rotation.y = Math.atan2(x2 - x, z2 - z);
    p.castShadow = false;
  });
  const site = ([x, z]: [number, number], turn: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); return { g, put: adder(g) }; };

  // University: steps, columns and a pediment
  const a = site(SITES[0], 0.3);
  a.put(rising(8.2, 0.4, 5.2), stone, 0, 0, 0);
  a.put(rising(7.4, 0.4, 4.6), stone, 0, 0.4, 0);
  a.put(rising(6.6, 3.3, 3), sand, 0, 0.8, -0.5);
  for (let i = 0; i < 6; i++) a.put(new THREE.CylinderGeometry(0.24, 0.27, 3.3, 12).translate(0, 1.65, 0), sand, -2.9 + i * 1.16, 0.8, 1.6);
  a.put(cube(7.2, 0.5, 4.5), stone, 0, 4.3, 0);
  const gable = new THREE.Shape().moveTo(-3.6, 0).lineTo(3.6, 0).lineTo(0, 1.7).closePath();
  a.put(new THREE.ExtrudeGeometry(gable, { depth: 4.5, bevelEnabled: false }), roof, 0, 4.55, -2.25);
  for (const x of [-4.9, 4.9]) a.put(rising(2.6, 2.6, 3), sand, x, 0, -0.6);
  for (const x of [-4.9, 4.9]) { a.put(cube(2.66, 0.8, 3.06), glass, x, 1.5, -0.6); a.put(cube(2.8, 0.3, 3.2), roof, x, 2.7, -0.6); }

  // Works: a saw-tooth hall, two stacks and girders ready to go
  const b = site(SITES[1], 0.5);
  b.put(rising(7, 2.6, 4.6), stone, 0, 0, 0);
  b.put(cube(7.06, 0.7, 4.66), glass, 0, 1.5, 0);
  const tooth = new THREE.Shape().moveTo(0, 0).lineTo(2.33, 0).lineTo(0, 1.35).closePath();
  for (let i = 0; i < 3; i++) b.put(new THREE.ExtrudeGeometry(tooth, { depth: 4.6, bevelEnabled: false }), i % 2 ? roof : mat(0x5f9c50), -3.5 + i * 2.33, 2.6, -2.3);
  for (const x of [-2.6, -1.1]) { b.put(new THREE.CylinderGeometry(0.36, 0.46, 6.2, 14).translate(0, 3.1, 0), sand, x, 0, -3.1); b.put(new THREE.CylinderGeometry(0.4, 0.41, 0.6, 14), mat(0xd97b4a), x, 5.5, -3.1); }
  for (let i = 0; i < 3; i++) for (const [w, h, y] of [[0.75, 0.16, 0.92], [0.2, 0.6, 0.55], [0.55, 0.2, 0.18]]) b.put(cube(4.6, h, w), sand, 0.6, y, 3.4 + i * 1);

  // Public office: wings, columns and a dome with a flag
  const d = site(SITES[2], 0.9);
  d.put(rising(7.8, 0.4, 4.8), stone, 0, 0, 0);
  d.put(rising(7.2, 2.5, 3.6), sand, 0, 0.4, 0);
  for (const y of [1.2, 2.2]) d.put(cube(7.26, 0.45, 3.66), glass, 0, y, 0);
  d.put(cube(7.5, 0.3, 3.9), stone, 0, 3, 0);
  for (let i = 0; i < 4; i++) d.put(new THREE.CylinderGeometry(0.2, 0.22, 2.6, 10).translate(0, 1.3, 0), sand, -1.35 + i * 0.9, 0.4, 2.1);
  d.put(cube(3.6, 0.35, 1), stone, 0, 3.1, 2);
  d.put(new THREE.CylinderGeometry(1.5, 1.6, 1.1, 24), sand, 0, 3.7, 0);
  d.put(new THREE.SphereGeometry(1.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x79a948, { flatShading: false }), 0, 4.2, 0);
  d.put(rising(0.08, 1.9, 0.08), dark, 0, 5.7, 0);
  [a, b, d].forEach((o) => bake(o.g));
  const flag = add(cube(1.1, 0.6, 0.05).translate(0.55, 0, 0), sun, SITES[2][0], 7.25, SITES[2][1]);

  // The bridge they make together
  const bridge = new THREE.Group(), put = adder(bridge);
  put(cube(12, 0.34, 2), sand, 0, 1.5, 0);
  for (const z of [-0.6, 0.6]) put(cube(11, 0.6, 0.3), stone, 0, 1.06, z);
  for (const x of [-2, 2]) put(rising(0.55, 0.95, 1.7), stone, x, -0.1, 0);
  for (const x of [-5.5, 5.5]) put(rising(1.1, 1.35, 2.3), stone, x, 0, 0);
  for (const z of [-0.95, 0.95]) put(cube(12, 0.4, 0.12), sand, 0, 1.8, z);
  put(cube(12, 0.04, 0.14), sun, 0, 1.7, 0);
  bridge.position.set(0, 0, 0.4);
  bridge.rotation.y = -0.15;
  bake(bridge);
  scene.add(bridge);

  const clear = (x: number, z: number) => SITES.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > 6.3) && Math.hypot(x, z) > 7 && Math.hypot(x, z) < 13.4;
  const spots = Array.from({ length: 240 }, (_, i) => [(hash(i + 1) - 0.5) * 28, (hash(i + 301) - 0.5) * 28, 0.7 + hash(i + 7) * 0.5]).filter(([x, z]) => clear(x, z)).slice(0, 42);
  const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0xffffff), Math.max(1, spots.length)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
  spots.forEach(([x, z, k], i) => { trees.setMatrixAt(i, M.compose(new THREE.Vector3(x, k, z), Q, new THREE.Vector3(k, k * 1.25, k))); trees.setColorAt(i, c.setHex([0x2f6b3f, 0x4a8a45, 0x79a948][i % 3])); });
  trees.castShadow = true;
  scene.add(trees);

  // Ideas travel both ways along arcs between every pair
  const arcs = SITES.map(([x, z], i) => {
    const [x2, z2] = SITES[(i + 1) % 3];
    return new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, TOPS[i] - 1.4, z), new THREE.Vector3((x + x2) * 0.62, 14.5, (z + z2) * 0.62), new THREE.Vector3(x2, TOPS[(i + 1) % 3] - 1.4, z2));
  });
  for (const arc of arcs) {
    const line = new THREE.Mesh(new THREE.TubeGeometry(arc, 40, 0.09, 6), new THREE.MeshLambertMaterial({ color: 0x2f6b3f }));
    scene.add(line);
  }
  const ideas = Array.from({ length: 12 }, (_, i) => add(new THREE.SphereGeometry(0.42, 14, 10), i % 2 ? mat(0xff7a3d) : sun, 0, 0, 0));
  const place = () => SITES.forEach(([x, z], i) => { const p = i === 2 ? stage.spot(x + 2, 0, z + 8.4) : stage.spot(x, TOPS[i] + (i ? 2 : 1), z); label(i, p.left, p.top); });
  stage.run((_, time) => {
    ideas.forEach((o, i) => {
      const u = (time * 0.11 + Math.floor(i / 6) * 0.5 + (i % 3) * 0.17) % 1;
      arcs[i % 3].getPoint(i % 2 ? 1 - u : u, o.position);
      o.scale.setScalar(Math.max(0.001, step(u, 0, 0.1) * (1 - step(u, 0.9, 1))));
    });
    flag.rotation.y = 0.5 + Math.sin(time * 1.6) * 0.25;
  });
  place();
  new ResizeObserver(place).observe(canvas);
  return true;
}
