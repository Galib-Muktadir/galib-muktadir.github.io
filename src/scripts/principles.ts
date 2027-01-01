// The three principles on the About page, each as a small moving scene.
import * as THREE from 'three';
import { adder, bake, cube, hash, makeStage, mat, reduced, rising, step } from './stage';

const N = 15, T = 1.2, HALF = (N * T) / 2;
const view = (y: number) => ({ x: 0, y, z: 0, yaw: 0.72, pitch: 0.62, width: 27.6, height: 24.6 });
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();

/** A square island of small columns. The function gives each one its height and colour. */
function island(scene: THREE.Object3D, tile: (x: number, z: number, i: number) => [number, number], soil = 0x9b835f) {
  const top = new THREE.InstancedMesh(cube(T, 1, T), mat(0xffffff), N * N), low = new THREE.InstancedMesh(cube(T, 1, T), mat(soil), N * N), c = new THREE.Color();
  for (let i = 0; i < N * N; i++) {
    const x = ((i % N) + 0.5) * T - HALF, z = (Math.floor(i / N) + 0.5) * T - HALF, [h, color] = tile(x, z, i), base = -3.4 - hash(i) * 0.7;
    top.setMatrixAt(i, M.compose(V.set(x, h - 0.2, z), Q, S.set(1, 0.4, 1)));
    top.setColorAt(i, c.setHex(color).multiplyScalar(0.96 + hash(i + 9) * 0.07));
    low.setMatrixAt(i, M.compose(V.set(x, (h - 0.4 + base) / 2, z), Q, S.set(1, h - 0.4 - base, 1)));
  }
  top.receiveShadow = top.castShadow = low.receiveShadow = low.castShadow = true;
  scene.add(top, low);
}

/** Sustainability: a river valley with trees, turbines and a house with a green roof. */
function valley(canvas: HTMLCanvasElement) {
  const stage = makeStage(canvas, view(2.2), 17);
  if (!stage) return;
  const { scene, add } = stage;
  const bend = (z: number) => Math.sin(z * 0.34) * 2.6 - 0.6;
  const land = (x: number, z: number) => {
    const d = Math.abs(x - bend(z));
    return d < 1.5 ? -0.55 : Math.max(0, Math.floor((Math.max(0, d - 2.2) * (x < 0 ? 0.62 : 0.3) + Math.sin(z * 0.5) * 0.4) * 2) / 2);
  };
  island(scene, (x, z) => { const h = land(x, z); return [h, h < 0 ? 0xd8c69c : h > 2 ? 0x6ca04b : h > 0.9 ? 0x7fae52 : 0x93bd5e]; });
  const water = new THREE.MeshLambertMaterial({ color: 0x7cc0b8 });
  const river = new THREE.InstancedMesh(cube(T, 0.06, T), water, N * N);
  let wet = 0;
  for (let i = 0; i < N * N; i++) {
    const x = ((i % N) + 0.5) * T - HALF, z = (Math.floor(i / N) + 0.5) * T - HALF;
    if (land(x, z) < 0) river.setMatrixAt(wet++, M.makeTranslation(x, -0.28, z));
  }
  river.count = wet;
  scene.add(river);
  const foam = Array.from({ length: 9 }, () => add(cube(0.1, 0.04, 0.9), mat(0xe2f2ec), 0, 0, 0));

  const spots = Array.from({ length: 110 }, (_, i) => ({ x: (hash(i + 3) - 0.5) * 16.6, z: (hash(i + 57) - 0.5) * 16.6, k: 0.5 + hash(i + 20) * 0.45, c: i % 3, late: hash(i + 90) }))
    .filter((t) => Math.abs(t.x - bend(t.z)) > 2.4 && Math.hypot(t.x - 5.6, t.z + 1.4) > 2.9 && !(t.x > 3 && t.z > 4.4));
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.95, 1), mat(0xffffff), spots.length), c = new THREE.Color();
  spots.forEach((t, i) => crowns.setColorAt(i, c.setHex([0x2f6b3f, 0x4a8a45, 0x86b64f][t.c])));
  crowns.castShadow = true;
  crowns.frustumCulled = false;
  scene.add(crowns);

  const house = new THREE.Group(), put = adder(house), timber = mat(0xd9b071), glass = mat(0x39584d), wall = mat(0xf3e8d2);
  for (const y of [0, 1.3, 2.6]) { put(rising(3.4, 1.3, 2.8), y ? timber : wall, 0, y, 0); put(cube(3.46, 0.6, 2.86), glass, 0, y + 0.7, 0); }
  put(cube(3.7, 0.28, 3.1), mat(0x79a948), 0, 4, 0);
  for (const x of [-0.8, 0.8]) put(cube(1.3, 0.09, 1.7), mat(0x2c4f6b), x, 4.6, 0).rotation.x = 0.5;
  house.position.set(5.6, land(5.6, -1.4), -1.4);
  bake(house);
  scene.add(house);

  const white = mat(0xfbf6ea), rotors = ([[-6.8, -6, 7.5], [-7.2, -0.6, 6.4], [-6.6, 5, 7]] as const).map(([x, z, h]) => {
    const y = land(x, z);
    add(new THREE.CylinderGeometry(0.09, 0.2, h, 8).translate(0, h / 2, 0), white, x, y, z);
    const r = new THREE.Group(), blades = new THREE.Group();
    for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(0.19, 2.9, 4).translate(0, 1.45, 0), white, 0, 0, 0, blades).rotation.z = (i * Math.PI * 2) / 3;
    blades.position.z = 0.35;
    r.position.set(x, y + h, z);
    r.rotation.y = 0.72;
    r.add(blades);
    scene.add(r);
    return blades;
  });
  stage.run((_, time) => {
    rotors.forEach((o, i) => (o.rotation.z = time * (0.8 + i * 0.2)));
    foam.forEach((o, i) => { const go = (time * 0.07 + i / foam.length) % 1, z = -HALF + 0.6 + go * (HALF * 2 - 1.2); o.position.set(bend(z) + (hash(i) - 0.5) * 1.1, -0.22, z); });
    spots.forEach((t, i) => {
      const k = t.k * (reduced ? 1 : step(time, t.late * 1.6, t.late * 1.6 + 1)) + 0.0001, y = land(t.x, t.z);
      crowns.setMatrixAt(i, M.compose(V.set(t.x + Math.sin(time * 0.9 + t.x) * 0.05, y + k * 1.05, t.z), Q, S.set(k, k * 1.3, k)));
    });
    crowns.instanceMatrix.needsUpdate = true;
  });
  return true;
}

/** Innovation: a lattice tower that a computer keeps reshaping, and the numbers it watches. */
function shaping(canvas: HTMLCanvasElement) {
  const stage = makeStage(canvas, view(1.9), 17);
  if (!stage) return;
  const { scene, add } = stage;
  island(scene, (x, z, i) => [0, Math.hypot(x, z) < 4.6 ? 0x2f6b55 : (Math.floor(i / N) + (i % N)) % 2 ? 0x1f4d3c : 0x255a46], 0x163c2f);
  const LEVELS = 6, SIDES = 4, RISE = 1.75, steel = mat(0xe9f2e4), node = new THREE.MeshBasicMaterial({ color: 0xfdd835 });
  const bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 7), steel, LEVELS * SIDES * 4), balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.25, 12, 9), node, (LEVELS + 1) * SIDES);
  bars.castShadow = true;
  bars.frustumCulled = balls.frustumCulled = false;
  scene.add(bars, balls);
  const ghost = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x8fd0b4, transparent: true, opacity: 0.55 }));
  const points = new THREE.BufferAttribute(new Float32Array(LEVELS * SIDES * 4 * 6), 3);
  ghost.geometry.setAttribute('position', points);
  ghost.frustumCulled = false;
  scene.add(ghost);
  const scan = add(cube(7.4, 0.06, 7.4), new THREE.MeshBasicMaterial({ color: 0xa9cf76, transparent: true, opacity: 0.4, depthWrite: false }), 0, 0, 0);
  scan.castShadow = scan.receiveShadow = false;

  // Two screens: bars for the sizes, and a line that falls as the shape improves
  const board = new THREE.MeshLambertMaterial({ color: 0x12372a, emissive: 0x0c281e }), frame = mat(0xa9cf76);
  const screen = (x: number, y: number, z: number, turn: number) => {
    const g = new THREE.Group();
    add(cube(4.5, 3, 0.16), frame, 0, 0, -0.05, g);
    add(cube(4.2, 2.7, 0.16), board, 0, 0, 0.02, g);
    add(cube(0.14, y, 0.14), frame, 0, -y / 2 - 1.4, -0.1, g);
    g.position.set(x, y, z);
    g.rotation.y = turn;
    scene.add(g);
    return g;
  };
  const one = screen(-6.3, 3.6, 2.6, 0.72), two = screen(4.4, 3.6, -6.2, 0.72), bright = new THREE.MeshBasicMaterial({ color: 0xfdd835 }), green = new THREE.MeshBasicMaterial({ color: 0x8fca55 });
  const columns = Array.from({ length: LEVELS }, (_, i) => add(rising(0.42, 1, 0.06), i % 2 ? green : bright, -1.6 + i * 0.64, -1.1, 0.14, one));
  const dots = Array.from({ length: 12 }, (_, i) => add(cube(0.2, 0.2, 0.06), i === 11 ? bright : green, -1.75 + i * 0.32, 0, 0.14, two));

  const form = (round: number, level: number) => {
    const t = level / LEVELS, loose = 1 / (1 + (round % 5) * 0.55);
    return 3.1 - t * 2.35 + Math.sin(t * Math.PI) * -0.45 + (hash(round * 17 + level * 5) - 0.5) * 2.1 * loose * (level ? 1 : 0.3);
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3(), spin = new THREE.Quaternion();
  const corner = (out: THREE.Vector3, w: number, level: number, side: number) => { const r = ((side % SIDES) * Math.PI) / 2 + Math.PI / 4; return out.set(Math.cos(r) * w * 1.3, level * RISE, Math.sin(r) * w * 1.3); };
  const pairs: [number, number, number, number][] = [];
  for (let l = 0; l < LEVELS; l++) for (let s = 0; s < SIDES; s++) pairs.push([l, s, l + 1, s], [l, s, l + 1, s + 1], [l, s + 1, l + 1, s], [l + 1, s, l + 1, s + 1]);
  stage.run((_, time) => {
    const clock = reduced ? 4 * 3.4 + 3 : time, round = Math.floor(clock / 3.4), u = (clock / 3.4) % 1, sweep = step(u, 0.05, 0.7);
    // The scanning plane passes upward and each level takes its new size as it goes by.
    const width = (l: number) => { const k = step(sweep * (LEVELS + 1), l, l + 1); return form(round, l) + (form(round + 1, l) - form(round, l)) * k; };
    const w = Array.from({ length: LEVELS + 1 }, (_, l) => width(l)), next = Array.from({ length: LEVELS + 1 }, (_, l) => form(round + 1, l));
    scan.position.y = sweep * LEVELS * RISE;
    scan.visible = u < 0.74;
    pairs.forEach(([l1, s1, l2, s2], i) => {
      corner(a, w[l1], l1, s1); corner(b, w[l2], l2, s2);
      way.subVectors(b, a);
      const long = way.length();
      bars.setMatrixAt(i, M.compose(V.addVectors(a, b).multiplyScalar(0.5), spin.setFromUnitVectors(up, way.normalize()), S.set(i % 4 ? 0.62 : 1.15, long, i % 4 ? 0.62 : 1.15)));
      corner(a, next[l1], l1, s1); corner(b, next[l2], l2, s2);
      points.setXYZ(i * 2, a.x, a.y, a.z); points.setXYZ(i * 2 + 1, b.x, b.y, b.z);
    });
    for (let l = 0; l <= LEVELS; l++) for (let s = 0; s < SIDES; s++) balls.setMatrixAt(l * SIDES + s, M.compose(corner(V, w[l], l, s), Q, S.setScalar(1)));
    bars.instanceMatrix.needsUpdate = balls.instanceMatrix.needsUpdate = points.needsUpdate = true;
    columns.forEach((o, i) => (o.scale.y = 0.35 + w[i] * 0.5));
    dots.forEach((o, i) => { const g = round % 5 + i / 12; o.position.y = -0.95 + 1.9 * Math.exp(-g * 0.55) + (hash(i + round) - 0.5) * 0.22 * (i < 11 ? 1 : 0); });
  });
  return true;
}

/** Resilience: a cable-stayed bridge that stays calm in wind, rain and high water. */
function storm(canvas: HTMLCanvasElement) {
  const stage = makeStage(canvas, view(2.6), 17);
  if (!stage) return;
  const { scene, add, sun, hemi } = stage;
  sun.intensity = 1.7;
  hemi.intensity = 1.8;
  const SEA = 30, sea = new THREE.InstancedMesh(cube((HALF * 2) / SEA, 1, (HALF * 2) / SEA).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), SEA * SEA);
  sea.frustumCulled = false;
  sea.receiveShadow = true;
  scene.add(sea);
  const stone = mat(0xcdbb9c), sand = mat(0xefe3cc), dark = mat(0x33372f), grass = mat(0x79a948);
  for (const x of [-1, 1]) { add(cube(2.8, 6.3, HALF * 2 + 0.02), mat(0x8a7452), x * 7.65, -0.55, 0); add(cube(2.84, 0.4, HALF * 2 + 0.06), grass, x * 7.65, 2.6, 0); }
  const bridge = new THREE.Group(), put = adder(bridge), DECK = 3.1;
  put(cube(HALF * 2 + 0.4, 0.34, 2.9), sand, 0, DECK, 0);
  put(cube(HALF * 2 + 0.4, 0.5, 1.5), mat(0xdccba9), 0, DECK - 0.4, 0);
  put(cube(HALF * 2 + 0.4, 0.05, 2.3), mat(0x5d6a61), 0, DECK + 0.2, 0);
  for (let x = -8; x < 9; x += 1.5) put(cube(0.7, 0.03, 0.09), mat(0xfdd835), x, DECK + 0.24, 0);
  // One tall pylon with a fan of cables on both sides of the deck
  for (const z of [-1, 1]) {
    put(cube(0.62, 6, 0.55), stone, 0, 0.2, z * 1.75);
    const leg = put(cube(0.5, 7.4, 0.46), stone, 0, DECK + 3.6, z * 0.95);
    leg.rotation.x = z * -0.19;
    for (const x of [-7.6, -5.8, -4, -2.2, 2.2, 4, 5.8, 7.6]) {
      const from = new THREE.Vector3(x, DECK + 0.1, z * 1.3), to = new THREE.Vector3(0, DECK + 5.4 + Math.abs(x) * 0.2, z * 0.35), line = put(cube(0.07, 0.07, from.distanceTo(to)), dark, 0, 0, 0);
      line.position.lerpVectors(from, to, 0.5);
      line.lookAt(to);
    }
  }
  put(cube(0.6, 0.5, 2.4), stone, 0, DECK - 0.85, 0);
  put(cube(1.9, 2.4, 4.8), stone, 0, -2.2, 0);
  bake(bridge);
  scene.add(bridge);

  const clouds = new THREE.Group(), grey = mat(0x6f7b78);
  for (const [x, z, k] of [[-5, -3.4, 1.7], [-2.6, -4.2, 2.1], [0.2, -3.4, 1.6], [3.6, -4.6, 1.8], [5.8, -3.6, 1.35]]) { const o = add(new THREE.IcosahedronGeometry(k, 1), grey, x, 11.2, z + 2.5, clouds); o.scale.y = 0.6; o.castShadow = false; }
  scene.add(clouds);
  const many = (n: number, g: THREE.BufferGeometry, color: number, opacity: number) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity }), n); m.frustumCulled = false; scene.add(m); return m; };
  const rain = many(120, cube(0.035, 0.85, 0.035), 0x4f8a86, 0.8), wind = many(9, cube(2.6, 0.06, 0.06), 0xffffff, 0.9);
  const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.28), c = new THREE.Color(), deep = new THREE.Color(0x3f8580), foam = new THREE.Color(0xd9efe8);
  stage.run((_, time) => {
    for (let i = 0; i < SEA * SEA; i++) {
      const s = (HALF * 2) / SEA, x = ((i % SEA) + 0.5) * s - HALF, z = (Math.floor(i / SEA) + 0.5) * s - HALF;
      const h = Math.sin(z * 0.75 - time * 1.5 + Math.sin(x * 0.5) * 0.8) * 0.5 + Math.sin(z * 1.7 + x * 0.9 - time * 2.2) * 0.2;
      sea.setMatrixAt(i, M.compose(V.set(x, h, z), Q, S.set(1, 3.6 + h, 1)));
      sea.setColorAt(i, c.copy(deep).lerp(foam, step(h, 0.1, 0.72) * 0.8));
    }
    sea.instanceMatrix.needsUpdate = true;
    sea.instanceColor!.needsUpdate = true;
    bridge.rotation.x = Math.sin(time * 1.3) * 0.005;
    clouds.position.x = Math.sin(time * 0.25) * 1.4;
    for (let i = 0; i < rain.count; i++) {
      const fall = (time * 1.4 + hash(i + 3)) % 1, x = (hash(i) - 0.5) * 17, z = (hash(i + 400) - 0.5) * 17;
      rain.setMatrixAt(i, M.compose(V.set(x + fall * 2.8 - 1.4, 10.4 - fall * 9.6, z), lean, S.setScalar(1)));
    }
    for (let i = 0; i < wind.count; i++) { const go = (time * 0.4 + hash(i + 60)) % 1; wind.setMatrixAt(i, M.compose(V.set(-11 + go * 22, 4.5 + hash(i + 2) * 5.5, (hash(i + 31) - 0.5) * 16), Q, S.set(Math.sin(go * Math.PI), 1, 1))); }
    rain.instanceMatrix.needsUpdate = wind.instanceMatrix.needsUpdate = true;
  });
  return true;
}

export const scenes = [valley, shaping, storm];
