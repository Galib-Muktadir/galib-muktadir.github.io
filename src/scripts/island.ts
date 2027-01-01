// The "Why it matters" story: one small island that changes as the reader scrolls.
// Chapters: 0 demand, 1 carbon, 2 resources, 3 safety, 4 testing designs, 5 a better way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { adder, bake, cube, hash, mat, reduced, rising, step } from './stage';

const N = 18; // ground tiles per side
const T = 2.2; // tile size
const HALF = (N * T) / 2;

/** old: cement works and building site. crowd: people in the streets. cloud: designs being tested. */
interface State { grow: number; old: number; crowd: number; smoke: number; pit: number; site: number; cloud: number; green: number; yaw: number; zoom: number; tx: number; ty: number; tz: number }
const CHAPTERS: State[] = [
  { grow: 1, old: 1, crowd: 1, smoke: 0.15, pit: 0, site: 0, cloud: 0, green: 0, yaw: 0.72, zoom: 1, tx: 0, ty: 3, tz: 0 },
  { grow: 1, old: 1, crowd: 0.7, smoke: 1, pit: 0, site: 0, cloud: 0, green: 0, yaw: 0.98, zoom: 1.18, tx: -5, ty: 7, tz: -4 },
  { grow: 1, old: 1, crowd: 0, smoke: 0.7, pit: 1, site: 0, cloud: 0, green: 0, yaw: 0.5, zoom: 1.28, tx: 5, ty: -1, tz: 6 },
  { grow: 1, old: 1, crowd: 0, smoke: 0.5, pit: 1, site: 1, cloud: 0, green: 0, yaw: 0.55, zoom: 2.9, tx: 11.6, ty: 7.4, tz: -8 },
  { grow: 0, old: 0, crowd: 0, smoke: 0, pit: 0, site: 0, cloud: 1, green: 0, yaw: 0.9, zoom: 1.02, tx: 0, ty: 7, tz: 0 },
  { grow: 1, old: 0, crowd: 0.6, smoke: 0, pit: 0.6, site: 0, cloud: 0, green: 1, yaw: 0.72, zoom: 1.02, tx: 0, ty: 3, tz: 0 },
];

/** How deep the quarry is at a tile: stepped terraces, 0 outside it. */
function pitDepth(x: number, z: number) {
  const d = Math.max(Math.abs(x - 5) / 13, Math.abs(z - 11) / 7.6);
  return d >= 1 ? 0 : Math.ceil((1 - d) * 5) * 1.6;
}

export function mountIsland(host: HTMLElement) {
  const canvas = host.querySelector('canvas')!;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8468, 2);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.6);
  sun.position.set(-26, 48, 34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 140 });
  sun.shadow.normalBias = 0.12;
  scene.add(hemi, sun);

  const add = adder(scene);

  // Ground: one column of rock per tile, with a coloured cap
  const rock = new THREE.InstancedMesh(cube(T, 1, T), mat(0xffffff), N * N);
  const cap = new THREE.InstancedMesh(cube(T, 0.5, T), mat(0xffffff), N * N);
  rock.receiveShadow = cap.receiveShadow = rock.castShadow = cap.castShadow = true;
  const tiles = Array.from({ length: N * N }, (_, i) => {
    const x = ((i % N) + 0.5) * T - HALF, z = (Math.floor(i / N) + 0.5) * T - HALF;
    return { x, z, pit: pitDepth(x, z), n: hash(i) };
  });
  const c = new THREE.Color(), c2 = new THREE.Color();
  tiles.forEach((t, i) => rock.setColorAt(i, c.setHex(0xb39a74).lerp(c2.setHex(0x9b835f), t.n)));
  scene.add(rock, cap);
  const water = add(cube(25, 0.1, 14.5), new THREE.MeshLambertMaterial({ color: 0x7fb3a8 }), 5, -20, 11);
  water.castShadow = false;

  // Buildings, on the back half of the island
  const glassMat = mat(0x39584d), roofMat = mat(0x79a948);
  const wallMat = mat(0xffffff);
  const buildings = ([
    [-3, -14, 4.6, 12], [3, -15, 4, 17], [3.5, -8.5, 4.4, 9], [-3, -7.5, 4.4, 7], [-9.5, -1.5, 4.4, 8.5], [-16, 2, 4, 6], [-10, 5.5, 4, 5], [-16, 9, 4.4, 9], [-10.5, 12.5, 4, 6], [-3, -1.5, 3.6, 5], [3.6, -1.7, 3.4, 6.5], [9, -1.7, 3.4, 4.5],
  ] as const).map(([x, z, w, h], i) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    add(rising(w, h, w), wallMat, 0, 0, 0, g);
    for (let y = 1.4; y < h - 0.8; y += 1.7) add(cube(w + 0.08, 0.75, w + 0.08), glassMat, 0, y, 0, g).castShadow = false;
    const roof = add(rising(w + 0.3, 0.5, w + 0.3), roofMat, 0, h, 0, g);
    const bush = add(new THREE.IcosahedronGeometry(0.95, 0), mat(0x2f6b3f), w * 0.2, h + 1, -w * 0.15, g);
    bake(g, [roof, bush]);
    scene.add(g);
    return { g, roof, bush, late: i / 12 };
  });

  // Two streets with traffic
  const street = mat(0x6d7468);
  const streets = [[0.3, -8.4, 1.7, 22.8], [0, -4.4, HALF * 2, 1.5]].map(([x, z, w, d]) => { const o = add(cube(w, 0.08, d), street, x, 0.04, z); o.castShadow = false; return o; });
  const cars = Array.from({ length: 9 }, (_, i) => {
    const g = new THREE.Group();
    add(cube(1.15, 0.4, 0.55), mat([0xfdd835, 0xf3e8d2, 0xd97b4a][i % 3]), 0, 0.35, 0, g);
    add(cube(0.6, 0.3, 0.5), glassMat, 0, 0.68, 0, g);
    scene.add(g);
    return { g, along: i % 3 !== 2, dir: i % 2 ? 1 : -1, at: hash(i + 5), v: 0.035 + hash(i + 9) * 0.03 };
  });

  // People, gathering where the city still has room
  const peopleAt = Array.from({ length: 150 }, (_, i) => ({ x: (hash(i + 210) - 0.5) * (HALF * 2 - 2), z: (hash(i + 330) - 0.5) * (HALF * 2 - 2), turn: hash(i + 7) * 6.3, late: hash(i + 61) * 0.7 }))
    .filter((p) => p.z > -6 && Math.abs(p.z + 4.4) > 1 && buildings.every((b) => Math.max(Math.abs(b.g.position.x - p.x), Math.abs(b.g.position.z - p.z)) > 2.9));
  const people = new THREE.InstancedMesh(mergeGeometries([new THREE.CapsuleGeometry(0.2, 0.5, 3, 7).translate(0, 0.47, 0), new THREE.SphereGeometry(0.19, 8, 6).translate(0, 1.12, 0)]), mat(0xffffff), peopleAt.length);
  people.castShadow = true;
  people.frustumCulled = false;
  peopleAt.forEach((_, i) => people.setColorAt(i, c.setHex([0x39584d, 0xfdd835, 0xd97b4a, 0x5f7f71, 0xfbf6ea][i % 5])));
  scene.add(people);

  // Cement works with chimneys
  const plant = new THREE.Group();
  plant.position.set(-14.5, 0, -12);
  add(rising(8, 5, 6), mat(0xa8a596), 0, 0, 0, plant);
  add(rising(4, 7.5, 4), mat(0x928f80), 2.6, 0, 3.4, plant);
  for (const [x, z] of [[-2.4, -1], [0.6, -1.2]]) {
    add(new THREE.CylinderGeometry(0.75, 1.1, 14, 14).translate(0, 7, 0), mat(0xc4bfae, { flatShading: false }), x, 0, z, plant);
    add(new THREE.CylinderGeometry(0.83, 0.87, 1.3, 14), mat(0xd97b4a, { flatShading: false }), x, 12.4, z, plant);
  }
  scene.add(plant);
  const puffMat = new THREE.MeshLambertMaterial({ color: 0x77766e, transparent: true, opacity: 0.86, flatShading: true });
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), puffMat, 46);
  puffs.frustumCulled = false;
  scene.add(puffs);

  // Quarry: excavator and stockpiles
  const quarry = new THREE.Group();
  const yellow = mat(0xfdd835), dark = mat(0x33372f);
  const diggers = ([[3.5, 11, 0.5], [13.2, 13, 2.6]] as const).map(([x, z, turn]) => {
    const g = new THREE.Group();
    add(cube(2.6, 0.7, 2), dark, 0, 0.35, 0, g);
    add(cube(2, 1.3, 1.7), yellow, -0.1, 1.35, 0, g);
    add(cube(0.9, 0.7, 0.8), glassMat, 0.25, 2.2, 0.3, g);
    add(cube(3.4, 0.35, 0.4), yellow, 2, 2.6, 0, g).rotation.z = 0.5;
    add(cube(2.4, 0.3, 0.35), yellow, 4, 2.3, 0, g).rotation.z = -1;
    add(cube(0.8, 0.7, 0.9), dark, 4.6, 1.2, 0, g);
    g.position.set(x, -pitDepth(x, z), z);
    g.scale.setScalar(0.8);
    bake(g);
    quarry.add(g);
    return { g, turn };
  });
  // A conveyor lifts the rock out of the pit onto a growing stockpile
  const ore = mat(0xcdbb9c);
  const beltFrom = new THREE.Vector3(7.5, -pitDepth(7.5, 10) + 0.8, 9.5), beltTo = new THREE.Vector3(14.6, 5.2, 0.6);
  const belt = new THREE.Group();
  const beltLong = beltFrom.distanceTo(beltTo);
  add(cube(0.95, 0.25, beltLong), dark, 0, 0, 0, belt);
  for (const x of [-0.5, 0.5]) add(cube(0.12, 0.5, beltLong), yellow, x, 0.05, 0, belt);
  belt.position.lerpVectors(beltFrom, beltTo, 0.5);
  belt.lookAt(beltTo);
  quarry.add(belt);
  for (const k of [0.62, 0.9]) {
    const p = new THREE.Vector3().lerpVectors(beltFrom, beltTo, k), low = -pitDepth(p.x, p.z);
    for (const x of [-0.45, 0.45]) add(cube(0.16, p.y - low, 0.16), dark, p.x + x, (p.y + low) / 2, p.z, quarry);
  }
  const lumps = Array.from({ length: 12 }, () => add(new THREE.IcosahedronGeometry(0.34, 0), ore, 0, 0, 0, quarry));
  const pile = add(new THREE.ConeGeometry(2.7, 3.9, 9).translate(0, 1.95, 0), ore, 15, 0, 0.1, quarry);
  for (const [x, z, k] of [[18.2, 2.2, 1.1], [10.8, 1.4, 1], [18.4, -2.2, 0.9]]) add(new THREE.ConeGeometry(k * 1.3, k * 1.6, 7), ore, x, k * 0.8, z, quarry);
  const trucks = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    add(cube(1.9, 0.9, 1.15), yellow, -0.35, 1.05, 0, g);
    add(new THREE.ConeGeometry(0.62, 0.6, 6), ore, -0.35, 1.75, 0, g);
    add(cube(0.75, 0.95, 1.05), yellow, 1.05, 0.95, 0, g);
    add(cube(0.3, 0.4, 0.9), glassMat, 1.32, 1.2, 0, g);
    for (const x of [-0.9, 0.9]) for (const z of [-0.55, 0.55]) add(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 10).rotateX(Math.PI / 2), dark, x, 0.34, z, g);
    g.rotation.y = Math.PI;
    g.position.z = 2.35;
    bake(g);
    quarry.add(g);
    return { g, at: i / 3 };
  });
  bake(belt);
  bake(quarry, [...lumps, pile]);
  scene.add(quarry);

  // Building site: bare frame, scaffold, tower crane, warning sign
  const siteG = new THREE.Group();
  siteG.position.set(12, 0, -11);
  const bare = mat(0xcdbb9c), steel = mat(0xd97b4a);
  for (let f = 0; f < 4; f++) {
    add(cube(7, 0.35, 6), bare, 0, f * 2.6 + 2.6, 0, siteG);
    for (const x of [-3, 0, 3]) for (const z of [-2.5, 2.5]) add(cube(0.45, 2.6, 0.45), bare, x, f * 2.6 + 1.3, z, siteG);
  }
  for (const x of [-4.2, -1.4, 1.4, 4.2]) for (const z of [3.25, 4.35]) add(cube(0.12, 13, 0.12), dark, x, 6.5, z, siteG);
  for (let y = 2; y < 12; y += 2.4) {
    add(cube(8.8, 0.14, 1.1), steel, 0, y, 3.8, siteG);
    // Guard rails and a toe board
    for (const up of [0.62, 1.15]) add(cube(8.7, 0.07, 0.07), yellow, 0, y + up, 4.38, siteG);
    add(cube(8.7, 0.24, 0.05), bare, 0, y + 0.18, 4.38, siteG);
  }
  for (let i = 0; i < 4; i++) add(cube(0.09, 3.6, 0.09), dark, i % 2 ? 2.8 : -2.8, 3.2 + i * 2.4, 4.42, siteG).rotation.z = i % 2 ? 0.86 : -0.86;
  // People at work, high on the scaffold, each in a harness tied to the rail above
  const vest = mat(0xd9602b), skin = mat(0xb98a63), trousers = mat(0x2f4a3f), strap = mat(0xfbf6ea);
  const workers = ([[-2.6, 6.87, 0.5], [2.1, 9.27, -0.4], [3, 4.47, 0.2], [-0.6, 11.67, -0.2]] as const).map(([x, y, turn], i) => {
    const g = new THREE.Group(), body = new THREE.Group();
    for (const k of [-0.11, 0.11]) add(cube(0.16, 0.62, 0.2), trousers, k, 0.31, 0, g);
    body.position.y = 0.62;
    add(cube(0.46, 0.6, 0.28), vest, 0, 0.3, 0, body);
    for (const k of [-0.13, 0.13]) add(cube(0.07, 0.62, 0.3), strap, k, 0.3, 0, body);
    add(cube(0.48, 0.07, 0.3), strap, 0, 0.2, 0, body);
    add(new THREE.SphereGeometry(0.17, 10, 8), skin, 0, 0.77, 0, body);
    add(new THREE.SphereGeometry(0.22, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), yellow, 0, 0.8, 0, body);
    add(cube(0.5, 0.04, 0.5), yellow, 0, 0.82, 0.03, body);
    for (const k of [-0.3, 0.3]) add(cube(0.13, 0.55, 0.15).translate(0, -0.2, 0), vest, k, 0.52, 0, body).rotation.x = -1;
    bake(body);
    bake(g);
    g.add(body);
    g.position.set(x, y + 0.07, 3.75);
    g.rotation.y = turn;
    g.scale.setScalar(1.25);
    siteG.add(g);
    // Lanyard to a fixed line on the building frame
    const rope = new THREE.Vector3(x + 0.5, y + 2.1, 3.25), back = new THREE.Vector3(x, y + 1.3, 3.6), line = new THREE.Group();
    add(cube(0.05, 0.05, rope.distanceTo(back)), strap, 0, 0, 0, line);
    line.position.lerpVectors(rope, back, 0.5);
    siteG.add(line);
    line.lookAt(rope.clone().add(siteG.position));
    return { body, pace: 1.3 + i * 0.25 };
  });
  const crane = new THREE.Group();
  add(cube(0.8, 19, 0.8), yellow, 0, 9.5, 0, crane);
  const jib = new THREE.Group();
  jib.position.y = 18.6;
  add(cube(15, 0.55, 0.6), yellow, 4, 0, 0, jib);
  add(cube(1.8, 1.4, 1.2), dark, -3, -0.5, 0, jib);
  add(cube(0.07, 5, 0.07), dark, 9, -2.6, 0, jib);
  add(cube(2.6, 0.4, 0.8), bare, 9, -5.2, 0, jib);
  crane.add(jib);
  crane.position.set(5.4, 0, -3.4);
  siteG.add(crane);
  bake(jib);
  bake(siteG);
  scene.add(siteG);
  const sign = new THREE.Group();
  const tri = new THREE.Shape();
  tri.moveTo(0, 1.9).lineTo(1.75, -1.1).lineTo(-1.75, -1.1).closePath();
  const triG = new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.1, bevelSegments: 2 });
  sign.add(new THREE.Mesh(triG, new THREE.MeshBasicMaterial({ color: 0xfdd835 })));
  const ink = new THREE.MeshBasicMaterial({ color: 0x11261d });
  sign.add(new THREE.Mesh(cube(0.36, 1.25, 0.1).translate(0, 0.35, 0.46), ink), new THREE.Mesh(cube(0.36, 0.36, 0.1).translate(0, -0.65, 0.46), ink));
  sign.position.set(6.2, 12.4, -6);
  scene.add(sign);

  // The better way: finished building, bridge over the lake, trees, turbines
  const done = new THREE.Group();
  done.position.set(12, 0, -11);
  add(rising(7, 11, 6), wallMat, 0, 0, 0, done);
  for (let y = 1.4; y < 10.4; y += 1.7) add(cube(7.08, 0.75, 6.08), glassMat, 0, y, 0, done).castShadow = false;
  add(rising(7.3, 0.5, 6.3), roofMat, 0, 11, 0, done);
  for (const x of [-2, 0.2, 2.2]) add(new THREE.IcosahedronGeometry(1, 0), mat(0x2f6b3f), x, 12.1, -0.6, done);
  bake(done);
  scene.add(done);

  const bridge = new THREE.Group();
  const sand = mat(0xefe3cc);
  add(cube(3.4, 0.4, 20), sand, 0, 1.35, 0, bridge);
  for (const x of [-1, 1]) add(cube(0.45, 0.9, 20), mat(0xdccba9), x, 0.75, 0, bridge);
  add(cube(0.16, 0.05, 19), yellow, 0, 1.58, 0, bridge);
  for (const z of [-9.2, 9.2]) add(cube(4, 1.6, 1.6), mat(0xcdbb9c), 0, 0.2, z, bridge);
  add(cube(2.6, 5, 0.9), mat(0xdccba9), 0, -2, 0, bridge);
  for (const x of [-1.6, 1.6]) add(cube(0.16, 0.5, 20), sand, x, 1.8, 0, bridge);
  bridge.position.set(6, 0, 10.4);
  bake(bridge);
  scene.add(bridge);

  const treeSpots = Array.from({ length: 90 }, (_, i) => ({ x: (hash(i + 500) - 0.5) * (HALF * 2 - 2.5), z: (hash(i + 900) - 0.5) * (HALF * 2 - 2.5), s: 0.7 + hash(i + 40) * 0.6, c: i % 3, d: hash(i + 77) * 0.6 }))
    .filter((t) => pitDepth(t.x, t.z) === 0 && Math.abs(t.x - 6) > 0.1
      && buildings.every((b) => Math.max(Math.abs(b.g.position.x - t.x), Math.abs(b.g.position.z - t.z)) > 3.3)
      && Math.abs(t.z + 4.4) > 2 && !(Math.abs(t.x - 0.3) < 2 && t.z < 3)
      && !(t.x > 7 && t.z < -6.5 && t.z > -15.5) && !(Math.abs(t.x - 6) < 2.6 && t.z > -1));
  const leaf = [0x2f6b3f, 0x4a8a45, 0x79a948];
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.25, 1), mat(0xffffff), treeSpots.length);
  crowns.castShadow = true;
  crowns.frustumCulled = false;
  treeSpots.forEach((t, i) => crowns.setColorAt(i, c.setHex(leaf[t.c])));
  scene.add(crowns);

  const rotors: THREE.Object3D[] = [];
  const turbines = new THREE.Group();
  for (const [x, z, h] of [[-16.5, -16, 17], [-11.5, -12.5, 14], [-16, -7.5, 15]]) {
    add(new THREE.CylinderGeometry(0.18, 0.4, h, 8).translate(0, h / 2, 0), mat(0xfbf6ea), x, 0, z, turbines);
    const r = new THREE.Group();
    r.position.set(x, h, z);
    r.rotation.y = 0.72;
    const spin = new THREE.Group();
    spin.position.z = 0.6;
    for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(0.38, 6, 4).translate(0, 3, 0), mat(0xfbf6ea), 0, 0, 0, spin).rotation.z = (i * Math.PI * 2) / 3;
    r.add(spin);
    rotors.push(spin);
    turbines.add(r);
  }
  scene.add(turbines);

  // Testing designs: a cloud of small buildings and bridges. Weak ones drop out, and each
  // new round starts closer to the best of the last one. An illustration of the method.
  const KINDS = 2, EACH = 34, ROUND = 7.5;
  const tower = mergeGeometries([
    ...[-0.42, 0.42].flatMap((x) => [-0.42, 0.42].map((z) => cube(0.12, 1, 0.12).translate(x, 0, z))),
    ...[-0.25, 0, 0.25, 0.5].map((y) => cube(1, 0.05, 1).translate(0, y, 0)),
  ]);
  const span = mergeGeometries([
    cube(2.4, 0.12, 0.7).translate(0, 0.3, 0), cube(2.4, 0.24, 0.12).translate(0, 0.14, 0.22), cube(2.4, 0.24, 0.12).translate(0, 0.14, -0.22),
    ...[-0.75, 0.75].map((x) => cube(0.18, 0.6, 0.5).translate(x, -0.25, 0)),
  ]);
  const tests = [tower, span].map((g) => {
    const mesh = new THREE.InstancedMesh(g, mat(0xffffff, { emissive: 0x1c3a2e }), EACH);
    mesh.frustumCulled = false;
    for (let i = 0; i < EACH; i++) mesh.setColorAt(i, c.setHex(0xffffff));
    scene.add(mesh);
    return mesh;
  });
  const untested = new THREE.Color(0x76a08c), passes = new THREE.Color(0x8fca55), fails = new THREE.Color(0xff7a3d), best = new THREE.Color(0xfdd835);
  const testing = () => {
    tests.forEach((mesh) => (mesh.visible = now.cloud > 0.01));
    if (now.cloud <= 0.01) return;
    // Visitors who turn motion off see the middle of a round.
    const clock = reduced ? ROUND * 0.5 : Math.max(0, time - cloudFrom), round = Math.floor(clock / ROUND), u = (clock / ROUND) % 1;
    for (let i = 0; i < KINDS * EACH; i++) {
      const kind = i % KINDS, n = Math.floor(i / KINDS), winner = i === (round % 2);
      const a = i * 2.39996 + clock * 0.09, up = 1 - (2 * (i + 0.5)) / (KINDS * EACH), flat = Math.sqrt(1 - up * up) * (0.72 + hash(i) * 0.28);
      V.set(Math.cos(a) * flat * 20, 14 + up * 11, Math.sin(a) * flat * 18);
      // Sizes vary less in each round, as the search closes in.
      const loose = 1 / (1 + (round % 4) * 0.7), r1 = hash(i + round * 97) - 0.5, r2 = hash(i * 3 + round * 41) - 0.5;
      const wide = 1.9 + r1 * 1.6 * loose, tall = (kind ? 2 : 3.2) + r2 * 2.4 * loose;
      const checked = step(u, 0.1 + hash(i + 300) * 0.38, 0.14 + hash(i + 300) * 0.38), good = winner || hash(i * 7 + round * 13) > 0.66;
      let k = step(u, 0, 0.08) * (1 - step(u, 0.95, 1));
      c.copy(untested).lerp(good ? passes : fails, checked);
      if (!good) k *= 1 - step(u, 0.2 + hash(i + 300) * 0.4, 0.3 + hash(i + 300) * 0.4);
      else if (!winner) k *= 1 - step(u, 0.66, 0.78) * 0.72;
      else {
        const win = step(u, 0.62, 0.8);
        c.lerp(best, win);
        V.lerp(S.set(0, 12, 0), win);
        k *= 1 + win * 2;
      }
      // On the way to the last chapter the designs settle onto the ground.
      V.y = V.y * now.cloud + 1;
      k *= now.cloud;
      turn.setFromAxisAngle(upward, a * 0.3 + i);
      tests[kind].setMatrixAt(n, M.compose(V, turn, S.set(Math.max(wide * k, 0.0001), Math.max(tall * k, 0.0001), Math.max(wide * k, 0.0001))));
      tests[kind].setColorAt(n, c);
    }
    tests.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; });
  };
  let cloudFrom = 0;
  const turn = new THREE.Quaternion(), upward = new THREE.Vector3(0, 1, 0);

  const now: State = { ...CHAPTERS[0], grow: reduced ? 1 : 0 };
  let goal = CHAPTERS[0];
  let time = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const dull = new THREE.Color(0xa7a888), lush = new THREE.Color(0x8ab558), earth = new THREE.Color(0xc2a77d), board = new THREE.Color(0x2b5a47);
  const pop = (o: THREE.Object3D, k: number) => { o.visible = k > 0.01; o.scale.setScalar(Math.max(k, 0.001)); };
  const raise = (o: THREE.Object3D, k: number) => { o.visible = k > 0.01; o.scale.y = Math.max(k, 0.001); };

  const apply = () => {
    const g = now.green;
    tiles.forEach((t, i) => {
      const top = -t.pit * now.pit;
      const bottom = -11 - t.n * 1.2;
      M.compose(V.set(t.x, (top + bottom) / 2 - 0.25, t.z), Q, S.set(1, top - bottom - 0.5, 1));
      rock.setMatrixAt(i, M);
      M.makeTranslation(t.x, top - 0.25, t.z);
      cap.setMatrixAt(i, M);
      c.copy(dull).lerp(lush, g).lerp(earth, t.pit ? Math.min(1, now.pit * 1.6) * (1 - g * 0.5) : 0).lerp(board, now.cloud * 0.92).multiplyScalar(0.95 + t.n * (0.08 + now.cloud * 0.25));
      cap.setColorAt(i, c);
    });
    rock.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = true;
    if (cap.instanceColor) cap.instanceColor.needsUpdate = true;
    water.position.y = -7 + step(g, 0.3, 1) * 6.1;
    water.visible = g > 0.25;

    wallMat.color.setHex(0xcfcab9).lerp(c2.setHex(0xf3e8d2), g);
    buildings.forEach((b) => {
      raise(b.g, step(now.grow, b.late * 0.6, b.late * 0.6 + 0.4));
      raise(b.roof, step(g, 0.3, 0.8));
      pop(b.bush, step(g, 0.5, 1));
    });
    raise(plant, now.old);
    streets.forEach((o) => (o.visible = now.cloud < 0.5));
    raise(quarry, step(now.pit, 0.5, 1) * now.old);
    raise(siteG, now.old);
    raise(done, step(g, 0.45, 1));
    raise(bridge, step(g, 0.5, 1));
    raise(turbines, step(g, 0.45, 1));
    treeSpots.forEach((t, i) => {
      const k = Math.max(0.0001, step(g, 0.25 + t.d * 0.6, 0.65 + t.d * 0.55)) * t.s;
      crowns.setMatrixAt(i, M.compose(V.set(t.x, k * 1.1, t.z), Q, S.set(k, k * 1.25, k)));
    });
    crowns.instanceMatrix.needsUpdate = true;
    pop(sign, now.site);
    hemi.intensity = 1.75 + g * 0.5;
    sun.intensity = 2.6 - now.cloud * 0.9;
  };

  const animate = () => {
    for (let i = 0; i < 46; i++) {
      const life = (time * 0.09 + i / 46) % 1;
      const from = i % 2 ? 0.6 : -2.4;
      const k = now.smoke * (0.5 + life * 2.7) * Math.min(1, life * 8) * (1 - step(life, 0.75, 1));
      M.compose(V.set(-14.5 + from + life * 13 + Math.sin(i * 3 + time * 0.4) * life * 1.6, 14.4 + life * 9, -13 + Math.cos(i * 5) * life * 3), Q, S.setScalar(Math.max(0.0001, k)));
      puffs.setMatrixAt(i, M);
    }
    puffs.instanceMatrix.needsUpdate = true;
    rotors.forEach((r, i) => (r.rotation.z = time * (0.9 + i * 0.15)));
    jib.rotation.y = 2.5 + Math.sin(time * 0.25) * 0.5;
    sign.position.y = 12.6 + Math.sin(time * 2) * 0.25;
    sign.rotation.y = now.yaw;
    diggers.forEach((d, i) => (d.g.rotation.y = d.turn + Math.sin(time * 0.5 + i * 2) * 0.4));
    lumps.forEach((o, i) => o.position.lerpVectors(beltFrom, beltTo, (time * 0.11 + i / lumps.length) % 1).setY(o.position.y + 0.4));
    pile.scale.setScalar(0.82 + Math.min(0.3, step(now.pit, 0.6, 1) * 0.1 + Math.sin(time * 0.15) * 0.06 + 0.06));
    trucks.forEach((t) => {
      const u = (time * 0.045 + t.at) % 1;
      t.g.position.x = 12.5 - u * 31;
      t.g.scale.setScalar(Math.max(0.001, step(u, 0, 0.06) * (1 - step(u, 0.94, 1))) * 1.15);
    });
    workers.forEach((w) => { w.body.rotation.x = 0.2 + Math.sin(time * w.pace) * 0.16; w.body.rotation.y = Math.sin(time * w.pace * 0.6) * 0.3; });
    const busy = step(now.grow, 0.5, 1);
    cars.forEach((o) => {
      const u = (o.at + time * o.v) % 1, p = (u - 0.5) * o.dir, edge = busy * step(u, 0, 0.05) * (1 - step(u, 0.95, 1));
      if (o.along) o.g.position.set(p * HALF * 1.9, 0.06, -4.4 + o.dir * 0.34);
      else { o.g.position.set(0.3 - o.dir * 0.38, 0.06, -8.4 + p * 21); o.g.rotation.y = Math.PI / 2; }
      pop(o.g, edge);
    });
    people.visible = now.crowd > 0.01;
    if (people.visible) {
      peopleAt.forEach((p, i) => {
        const dug = pitDepth(p.x, p.z) ? 1 - step(now.pit, 0, 0.3) : 1;
        const k = Math.max(0.0001, step(now.crowd * 1.0 - p.late + 0.05, 0, 0.12) * dug) * 1.35;
        turn.setFromAxisAngle(upward, p.turn);
        const walk = Math.sin(time * 0.35 + p.turn * 3) * 0.9;
        people.setMatrixAt(i, M.compose(V.set(p.x + Math.sin(p.turn) * walk, Math.abs(Math.sin(time * 4 + i)) * 0.06, p.z + Math.cos(p.turn) * walk), turn, S.setScalar(k)));
      });
      people.instanceMatrix.needsUpdate = true;
    }
    testing();
  };

  let wide = 1;
  const draw = () => {
    // Beside the text on wide screens, centred above it on narrow ones.
    const side = innerWidth > 820;
    const room = side ? wide * 0.6 : wide;
    const h = 27 / now.zoom / Math.min(1, room * 0.98);
    const shift = side ? 0.4 : 0;
    camera.left = -h * wide * (1 + shift); camera.right = h * wide * (1 - shift); camera.top = h; camera.bottom = -h;
    camera.updateProjectionMatrix();
    camera.position.set(now.tx + Math.sin(now.yaw) * 80, now.ty + 58, now.tz + Math.cos(now.yaw) * 80);
    camera.lookAt(now.tx, now.ty, now.tz);
    renderer.render(scene, camera);
  };
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    wide = w / h;
    draw();
  };

  let running = false, last = 0;
  const frame = (ms: number) => {
    if (!running) return;
    const dt = Math.min((ms - last) / 1000, 0.05);
    last = ms;
    time += dt;
    const k = 1 - Math.exp(-dt * 2.6);
    let moved = false;
    for (const p of Object.keys(now) as (keyof State)[]) {
      const d = goal[p] - now[p];
      if (Math.abs(d) > 0.0008) { now[p] += d * k; moved = true; }
    }
    if (moved) apply();
    animate();
    draw();
    requestAnimationFrame(frame);
  };

  apply();
  animate();
  new ResizeObserver(resize).observe(host);
  resize();
  if (!reduced)
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
      else if (!e.isIntersecting) running = false;
    }).observe(host);

  return (chapter: number) => {
    if (chapter === 4 && goal !== CHAPTERS[4]) cloudFrom = time;
    goal = CHAPTERS[chapter];
    if (reduced) { Object.assign(now, goal); apply(); animate(); draw(); }
  };
}
