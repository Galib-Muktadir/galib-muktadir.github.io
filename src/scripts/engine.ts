// "How computational intelligence helps" as one machine, from left to right: records,
// a model that learns from them, a search over designs, and an engineer who chooses.
import * as THREE from 'three';
import { adder, bake, cube, hash, makeStage, mat, person, reduced, rising, step } from './stage';

const AT = [-22.5, -7.5, 7.5, 22.5]; // the four stations
const TURN = 5; // seconds for each
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();

export function mountEngine(canvas: HTMLCanvasElement, tell: (stationNow: number) => void) {
  const narrow = () => canvas.clientWidth < 700;
  const stage = makeStage(canvas, { x: narrow() ? AT[0] : 0, y: 3, z: 0, yaw: 0.14, pitch: 0.5, width: narrow() ? 17.5 : 63, height: 15 }, 36);
  if (!stage) return;
  const { scene, add, view, hemi } = stage;
  hemi.intensity = 1.9;
  const plate = mat(0x1d4a39), edge = mat(0x28604a), leaf = mat(0x8fca55), sun = mat(0xfdd835), sand = mat(0xefe3cc), dark = mat(0x0c281e), steel = mat(0xa9c4b5), paper = mat(0xfbf6ea), orange = mat(0xff7a3d);
  const glow = new THREE.MeshBasicMaterial({ color: 0xfdd835 });
  const pads = AT.map((x) => {
    add(cube(13.4, 0.8, 11), plate, x, -0.4, -0.6);
    const ring = add(cube(13.8, 0.26, 11.4), edge.clone(), x, -0.72, -0.6);
    return ring.material as THREE.MeshLambertMaterial;
  });
  // The belt that joins the stations
  add(cube(58, 0.5, 2), dark, 0, 0.35, 3.3);
  for (const z of [2.3, 4.3]) add(cube(58, 0.3, 0.16), steel, 0, 0.55, z);
  const ribs = new THREE.InstancedMesh(cube(0.14, 0.04, 1.8), mat(0x3b7a60), 58);
  ribs.frustumCulled = false;
  scene.add(ribs);

  // 1. Where records come from: a bridge with sensors, a weather mast and a test press
  const source = new THREE.Group(), put = adder(source);
  source.position.x = AT[0];
  put(cube(5.4, 0.3, 1.7), sand, -3.1, 2, -3.6);
  put(cube(5.4, 0.5, 0.7), mat(0xdccba9), -3.1, 1.6, -3.6);
  for (const x of [-5.2, -1]) put(rising(0.6, 1.4, 1.5), sand, x, 0, -3.6);
  for (const x of [-4.4, -3.1, -1.8]) put(new THREE.SphereGeometry(0.2, 10, 8), sun, x, 2.35, -3);
  put(rising(0.16, 6.4, 0.16), steel, 1.3, 0, -4);
  const vane = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; add(cube(0.9, 0.07, 0.07).translate(0.45, 0, 0), steel, 0, 0, 0, vane).rotation.y = a; add(new THREE.SphereGeometry(0.2, 10, 8), orange, Math.cos(a) * 0.95, 0, -Math.sin(a) * 0.95, vane); }
  vane.position.set(1.3, 6.5, -4);
  source.add(vane);
  for (const x of [3.3, 5.9]) put(rising(0.34, 4.6, 0.6), steel, x, 0, -3.4);
  put(cube(3.2, 0.6, 1), steel, 4.6, 4.6, -3.4);
  put(rising(3.2, 0.5, 1.4), steel, 4.6, 0, -3.4);
  put(rising(0.95, 1.9, 0.95), sand, 4.6, 0.5, -3.4);
  const ram = put(rising(0.5, 1.5, 0.5), orange, 4.6, 2.6, -3.4);
  bake(source, [ram]);
  scene.add(source);
  const sheets = Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.Group();
    add(cube(0.95, 0.06, 1.25), paper, 0, 0, 0, g);
    for (let k = 0; k < 3; k++) add(cube(0.6 - k * 0.12, 0.03, 0.1), k === i % 3 ? orange : leaf, -0.06, 0.05, -0.35 + k * 0.32, g);
    bake(g);
    scene.add(g);
    return g;
  });

  // 2. The model: layers of nodes, with signals passing through
  const LAYERS = [3, 5, 5, 2], nodes: THREE.Vector3[][] = LAYERS.map((n, l) => Array.from({ length: n }, (_, i) => new THREE.Vector3(AT[1] - 4.2 + l * 2.8, 4.3 + (i - (n - 1) / 2) * 1.5, -2.4 + (l % 2) * 0.5)));
  const ball = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x24473a }), LAYERS.reduce((a, b) => a + b));
  ball.castShadow = true;
  const wires: THREE.Vector3[][] = [];
  for (let l = 0; l < LAYERS.length - 1; l++) for (const a of nodes[l]) for (const b of nodes[l + 1]) wires.push([a, b]);
  scene.add(ball, new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires.flat()), new THREE.LineBasicMaterial({ color: 0x6fae8f, transparent: true, opacity: 0.6 })));
  const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), glow, 26);
  sparks.frustumCulled = false;
  scene.add(sparks);
  add(rising(11, 0.3, 2.6), edge, AT[1], 0, -2.2);

  // 3. The search: every spot is a design, and the lowest ground is the best one
  const G = 17, CELL = 0.64, bowl = (x: number, z: number) => 0.5 + ((x - 1.1) ** 2 + (z + 0.3) ** 2 * 1.25) * 0.075 + Math.sin(x * 1.3) * Math.cos(z * 1.2) * 0.34 + 0.35;
  const field = new THREE.InstancedMesh(rising(CELL, 1, CELL), mat(0xffffff), G * (G - 5)), c = new THREE.Color(), low = new THREE.Color(0x8fca55), high = new THREE.Color(0xe9d9b8);
  for (let i = 0; i < G * (G - 5); i++) {
    const x = ((i % G) - (G - 1) / 2) * CELL, z = (Math.floor(i / G) - (G - 6) / 2) * CELL, h = bowl(x, z);
    field.setMatrixAt(i, M.compose(V.set(AT[2] + x, 0, z - 2), Q, S.set(1, h, 1)));
    field.setColorAt(i, c.copy(low).lerp(high, step(h, 0.9, 2.9)));
  }
  field.castShadow = field.receiveShadow = true;
  scene.add(field);
  const seekers = Array.from({ length: 12 }, (_, i) => ({ o: add(new THREE.SphereGeometry(0.3, 14, 10), i ? orange : sun, 0, 0, 0), x: (hash(i + 4) - 0.5) * 10, z: (hash(i + 44) - 0.5) * 6.6 }));
  const flag = new THREE.Group();
  add(rising(0.09, 2.6, 0.09), paper, 0, 0, 0, flag);
  add(cube(1.1, 0.65, 0.06), sun, 0.58, 2.25, 0, flag);
  flag.position.set(AT[2] + 0.75, bowl(0.75, -0.3), -2.3);
  scene.add(flag);

  // 4. The decision: three good designs, one engineer
  const small = (kind: number, parent: THREE.Object3D, m: THREE.Material) => {
    const g = new THREE.Group();
    if (kind === 1) { add(cube(2.1, 0.2, 0.9), m, 0, 0.95, 0, g); add(cube(2.1, 0.26, 0.22), m, 0, 0.72, 0, g); for (const x of [-0.65, 0.65]) add(rising(0.24, 0.7, 0.7), m, x, 0, 0, g); }
    else { const n = kind ? 3 : 4, r = 0.62; for (let y = 1; y <= n; y++) add(cube(1.3, 0.11, 1.1), m, 0, y * r, 0, g); for (const x of [-0.52, 0.52]) for (const z of [-0.42, 0.42]) add(rising(0.15, n * r, 0.15), m, x, 0, z, g); }
    bake(g);
    parent.add(g);
    return g;
  };
  const options = [0, 1, 2].map((i) => {
    const x = AT[3] - 3.9 + i * 3.5, skin = mat(0xefe3cc);
    add(rising(2.7, 1.1, 2.2), edge, x, 0, -3);
    const g = small(i, scene, skin);
    g.position.set(x, 1.1, -3);
    return { g, skin };
  });
  const engineer = person(0x2f8f6b, scene, 1.6);
  engineer.position.set(AT[3] + 5.3, 0, 0.3);
  engineer.rotation.y = -1.9;
  const tick = new THREE.Group();
  add(cube(0.24, 0.85, 0.24), glow, -0.36, 0.18, 0, tick).rotation.z = 0.8;
  add(cube(0.24, 1.6, 0.24), glow, 0.34, 0.45, 0, tick).rotation.z = -0.62;
  tick.rotation.y = 0.3;
  scene.add(tick);
  const riding = Array.from({ length: 4 }, (_, i) => { const g = small(i % 3, scene, i === 1 ? sun : leaf); return g; });
  const cubes = Array.from({ length: 5 }, () => add(cube(0.62, 0.62, 0.62), glow, 0, 0, 0));

  let chosen = -1, held = 0, told = -1;
  stage.run((dt, time) => {
    const clock = reduced ? 3 * TURN + 3 : time;
    let now = Math.floor(clock / TURN) % 4;
    if (chosen >= 0) { now = chosen; held -= dt; if (held < 0) chosen = -1; }
    if (now !== told) tell((told = now));
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.5);
    // Narrow screens visit one station at a time. Wide ones show the whole machine.
    const close = narrow();
    view.width = close ? 17.5 : 63;
    view.x += ((close ? AT[now] : 0) - view.x) * (dt ? k : 1);
    pads.forEach((m, i) => m.color.lerp(c.setHex(i === now ? 0xfdd835 : 0x28604a), dt ? k : 1));

    for (let i = 0; i < ribs.count; i++) ribs.setMatrixAt(i, M.makeTranslation(-29 + ((i + time * 1.4) % 58), 0.62, 3.3));
    ribs.instanceMatrix.needsUpdate = true;
    vane.rotation.y = time * 2.4;
    ram.position.y = 2.42 + Math.sin(time * 1.4) * 0.18;
    // Sheets fly from the sources to the belt and ride to the model
    sheets.forEach((g, i) => {
      const u = (clock * 0.1 + i / sheets.length) % 1, fly = step(u, 0, 0.3), from = AT[0] + [-3.1, 1.3, 4.6][i % 3], ride = Math.max(0, u - 0.3) / 0.7, x0 = AT[0] - 1 + (i % 3) * 2.4;
      g.position.set(from + (x0 - from) * fly + ride * (AT[1] - 3 - x0), 2.8 - 2.1 * fly + Math.sin(fly * Math.PI) * 2.4, -3 + 6.3 * fly);
      g.rotation.set((1 - fly) * 1.1, 0, (1 - fly) * 0.5);
      g.scale.setScalar(Math.max(0.001, step(u, 0, 0.06) * (1 - step(u, 0.93, 1))));
    });
    let n = 0;
    nodes.forEach((layer, l) => layer.forEach((p, i) => {
      const beat = 0.5 + 0.5 * Math.sin(clock * 2.6 - l * 1.5 + hash(i + l * 9) * 2);
      ball.setMatrixAt(n, M.compose(p, Q, S.setScalar(0.9 + beat * 0.25)));
      ball.setColorAt(n++, c.setHex(0x5f9c80).lerp(low.clone().setHex(0xfdd835), beat * 0.8));
    }));
    ball.instanceMatrix.needsUpdate = ball.instanceColor!.needsUpdate = true;
    for (let i = 0; i < sparks.count; i++) {
      const u = clock * 0.55 + hash(i + 70) * 3, wire = wires[Math.floor(hash(i * 5 + Math.floor(u) * 11) * wires.length)];
      sparks.setMatrixAt(i, M.compose(V.lerpVectors(wire[0], wire[1], u % 1), Q, S.setScalar(1)));
    }
    sparks.instanceMatrix.needsUpdate = true;
    cubes.forEach((o, i) => { const u = (clock * 0.1 + i / cubes.length) % 1; o.position.set(AT[1] + 4.2 + u * 8, 1 + Math.sin(u * Math.PI) * 0.1, 3.3); o.rotation.y = clock + i; o.scale.setScalar(Math.max(0.001, step(u, 0, 0.12) * (1 - step(u, 0.88, 1)))); });
    // Seekers wander less and less as they roll toward the lowest ground
    const u = (clock / 8) % 1;
    seekers.forEach((s, i) => {
      const k2 = step(u, 0.04 + hash(i) * 0.1, 0.72), round = Math.floor(clock / 8), x0 = (hash(i + 4 + round * 13) - 0.5) * 10, z0 = (hash(i + 44 + round * 7) - 0.5) * 6.4, a = i * 2.4 + clock * 0.4, r = 0.25 + (i ? 0.55 + (i % 3) * 0.3 : 0);
      const x = x0 + (0.75 + Math.cos(a) * r - x0) * k2 + Math.sin(clock * 2 + i) * 0.4 * (1 - k2), z = z0 + (-0.3 + Math.sin(a) * r - z0) * k2;
      s.o.position.set(AT[2] + x, bowl(x, z) + 0.3, z - 2);
      s.o.scale.setScalar(Math.max(0.001, step(u, 0, 0.05) * (1 - step(u, 0.94, 1))));
    });
    flag.scale.setScalar(Math.max(0.001, step(u, 0.66, 0.76) * (1 - step(u, 0.94, 1))));
    riding.forEach((g, i) => { const w = (clock * 0.07 + i / riding.length) % 1; g.position.set(AT[2] + 3 + w * 11, 0.6, 3.3); g.scale.setScalar(Math.max(0.001, step(w, 0, 0.1) * (1 - step(w, 0.9, 1)) * 0.8)); });
    // The engineer looks along the three designs and picks one
    const w = (clock / 9) % 1, pick = [1, 0, 2][Math.floor(clock / 9) % 3], sure = step(w, 0.45, 0.58) * (1 - step(w, 0.93, 1));
    options.forEach((o, i) => { const on = i === pick ? sure : 0; o.g.position.y = 1.1 + on * 0.9; o.g.rotation.y = 0.2 + on * clock * 0.5; o.skin.color.setHex(0xefe3cc).lerp(c.setHex(0xfdd835), on); });
    tick.position.set(AT[3] - 3.9 + pick * 3.5, 5.6, -3);
    tick.scale.setScalar(Math.max(0.001, sure));
    engineer.rotation.y = -1.95 + Math.sin(clock * 0.9) * 0.18 * (1 - sure);
  });
  return (station: number) => { chosen = station; held = 9; if (reduced) { view.x = narrow() ? AT[station] : 0; tell((told = station)); pads.forEach((m, i) => m.color.setHex(i === station ? 0xfdd835 : 0x28604a)); stage.draw(); } };
}
