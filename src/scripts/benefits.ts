// "What better design changes": one small place, a river with a bridge and a building
// beside it, shown from four sides. Shapes and amounts are illustrative.
// Topics: 0 less material, 1 lower cost, 2 smaller footprint, 3 more resilience.
import * as THREE from 'three';
import { bake, cube, hash, makeStage, mat, reduced, step } from './stage';

const LAND = { left: -17, right: 17, back: -11, front: 11 };
const RIVER = { from: -11, to: 0 };
const BRIDGE_Z = 4.5, WATER = -3.6, FLOOD = -1.95; // the flood stays below the girders
const STOREYS = 6, RISE = 1.75, WIDE = 6.4, DEEP = 5.4;
const VIEWS = [
  { x: 0, y: 1.6, z: 0, yaw: 0.62, width: 43, height: 31 },
  { x: 2.5, y: 2.6, z: 1, yaw: 0.5, width: 39, height: 30 },
  { x: 0, y: 1.6, z: 0, yaw: 0.78, width: 43, height: 31 },
  { x: 0, y: 4, z: 0, yaw: 0.56, width: 43, height: 35 },
];
export const HAZARDS = ['Wind and rain', 'Flood', 'Earthquake'];

export function mountBenefits(canvas: HTMLCanvasElement, tell: (hazard: string) => void) {
  const stage = makeStage(canvas, { ...VIEWS[0], pitch: 0.62 }, 27);
  if (!stage) return;
  const { scene, add, view, hemi, sun } = stage;
  const world = new THREE.Group();
  scene.add(world);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = world) => add(g, m, x, y, z, parent);

  // Two banks, a river bed and the water
  const grass = mat(0x8ab558), soil = mat(0x9b835f), bed = mat(0x8a7452), sand = mat(0xefe3cc), pale = mat(0xdccba9), stone = mat(0xcdbb9c);
  const road = mat(0x5d6a61), yellow = mat(0xfdd835), dark = mat(0x33372f), glass = mat(0x39584d), roof = mat(0x79a948), coal = mat(0x4a4d46);
  const long = LAND.front - LAND.back;
  for (const [a, b] of [[LAND.left, RIVER.from], [RIVER.to, LAND.right]]) {
    put(cube(b - a, 6, long), soil, (a + b) / 2, -3.5, 0);
    put(cube(b - a, 0.5, long), grass, (a + b) / 2, -0.25, 0);
  }
  const river = (RIVER.from + RIVER.to) / 2, broad = RIVER.to - RIVER.from;
  put(cube(broad, 1.3, long), bed, river, -5.85, 0);
  const waterMat = new THREE.MeshLambertMaterial({ color: 0x7fb3a8, transparent: true, opacity: 0.9 });
  const water = put(cube(broad, 1, long - 0.05).translate(0, -0.5, 0), waterMat, river, WATER, 0);
  water.castShadow = false;
  const foam = new THREE.InstancedMesh(cube(0.16, 0.03, 1.7), mat(0xd9ebe2), 20);
  foam.frustumCulled = false;
  world.add(foam);

  // Bridge: deck, three girders, one pier and two abutments
  const bridge = new THREE.Group();
  bridge.position.set(river, 0, BRIDGE_Z);
  put(cube(broad + 2, 0.3, 4.4), sand, 0, 0.05, 0, bridge);
  for (const z of [-2.05, 2.05]) put(cube(broad + 2, 0.55, 0.2), sand, 0, 0.45, z, bridge);
  for (const z of [-1.45, 0, 1.45]) {
    put(cube(broad + 1, 0.16, 0.75), pale, 0, -0.18, z, bridge);
    put(cube(broad + 1, 0.8, 0.24), pale, 0, -0.6, z, bridge);
    put(cube(broad + 1, 0.2, 0.5), pale, 0, -1.05, z, bridge);
  }
  put(cube(0.9, 0.55, 4), stone, 0, -1.43, 0, bridge);
  for (const z of [-1.2, 1.2]) put(new THREE.CylinderGeometry(0.34, 0.34, 4, 14), stone, 0, -3.6, z, bridge);
  put(cube(1.6, 0.6, 4), stone, 0, -5.3, 0, bridge);
  for (const x of [-1, 1]) put(cube(1, 1.7, 4.6), stone, x * (broad / 2 + 0.45), -1.3, 0, bridge);
  bake(bridge);
  world.add(bridge);
  for (const [a, b] of [[LAND.left, RIVER.from - 1], [RIVER.to + 1, LAND.right]]) put(cube(b - a, 0.24, 4), road, (a + b) / 2, 0.09, BRIDGE_Z).castShadow = false;
  put(cube(broad + 2, 0.04, 3.7), road, river, 0.22, BRIDGE_Z).castShadow = false;
  for (let x = LAND.left + 1; x < LAND.right; x += 2) put(cube(0.9, 0.03, 0.12), yellow, x, 0.25, BRIDGE_Z).castShadow = false;
  const cars = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    put(cube(1.9, 0.6, 0.95), mat([0xfdd835, 0xfbf6ea, 0xd97b4a][i]), 0, 0.5, 0, g);
    put(cube(1, 0.45, 0.85), glass, -0.05, 1, 0, g);
    world.add(g);
    return { g, dir: i === 1 ? -1 : 1, at: i / 3 };
  });

  // Building: each storey is a group, so that the frame can sway
  const block = new THREE.Group();
  block.position.set(8.4, 0, -5);
  const storeys = Array.from({ length: STOREYS }, (_, s) => {
    const g = new THREE.Group();
    g.position.y = s * RISE;
    put(cube(WIDE - 0.9, RISE, DEEP - 0.9), glass, 0, RISE / 2, 0, g);
    for (const x of [-1, 0, 1]) for (const z of [-1, 1]) put(cube(0.32, RISE, 0.32), sand, x * (WIDE / 2 - 0.25), RISE / 2, z * (DEEP / 2 - 0.25), g);
    put(cube(WIDE + 0.2, 0.26, DEEP + 0.2), sand, 0, RISE, 0, g);
    block.add(g);
    return g;
  });
  const top = storeys[STOREYS - 1];
  put(cube(WIDE - 0.3, 0.25, DEEP - 0.3), roof, 0, RISE + 0.2, 0, top);
  for (const [x, z] of [[-2, 1], [-1.9, -1.3], [0.2, 1.4]]) put(new THREE.IcosahedronGeometry(0.65, 0), mat(0x2f6b3f), x, RISE + 0.7, z, top);
  for (const z of [-1.2, 0.6]) put(cube(2, 0.1, 1.3), mat(0x2c4f6b), 1.7, RISE + 0.75, z, top).rotation.x = 0.45;
  storeys.forEach((g) => bake(g));
  world.add(block);

  // 0. Concrete that the leaner design does not need: it lifts away and joins a stack
  const spareMat = new THREE.MeshLambertMaterial({ color: 0xffc926, transparent: true, opacity: 0.85 });
  const spare: { o: THREE.Mesh; y: number; late: number }[] = [];
  const extra = (w: number, h: number, d: number, x: number, y: number, z: number, late: number) => {
    const o = put(cube(w, h, d), spareMat, x, y, z);
    o.castShadow = false;
    spare.push({ o, y, late });
  };
  for (let s = 0; s < STOREYS; s++) for (const x of [-1, 0, 1]) extra(0.74, RISE - 0.3, 0.74, block.position.x + x * (WIDE / 2 - 0.25), s * RISE + RISE / 2, block.position.z + DEEP / 2 - 0.2, (STOREYS - s) * 0.045);
  for (let s = 0; s < STOREYS; s++) extra(0.74, RISE - 0.3, 0.74, block.position.x - WIDE / 2 + 0.2, s * RISE + RISE / 2, block.position.z - DEEP / 2 + 0.25, (STOREYS - s) * 0.045);
  for (const x of [-4.1, -1.4, 1.4, 4.1]) extra(2.5, 0.95, 0.6, river + x, -0.62, BRIDGE_Z + 1.78, 0.05 + Math.abs(x) * 0.02);
  const saved = Array.from({ length: 18 }, (_, i) => {
    const o = put(cube(1.25, 0.95, 1.25), yellow, 4.6 + (i % 3) * 1.33, 0.48 + Math.floor(i / 6) * 0.98, 8 + (Math.floor(i / 3) % 2) * 1.33);
    return o;
  });

  // 1. A balance: the first design and its price against the lean one
  const scale = new THREE.Group();
  scale.position.set(7, 0, 8.4);
  const metal = mat(0x2f6b3f), gold = mat(0xf2bd1d, { flatShading: false });
  put(new THREE.CylinderGeometry(1.5, 1.8, 0.5, 24), metal, 0, 0.25, 0, scale);
  put(new THREE.CylinderGeometry(0.2, 0.3, 8, 12), metal, 0, 4.2, 0, scale);
  put(new THREE.SphereGeometry(0.42, 16, 12), yellow, 0, 8.3, 0, scale);
  const beam = new THREE.Group();
  beam.position.y = 8.2;
  put(cube(8.6, 0.28, 0.3), metal, 0, 0, 0, beam);
  scale.add(beam);
  const pans = [-1, 1].map((side) => {
    const g = new THREE.Group();
    put(new THREE.CylinderGeometry(1.75, 1.35, 0.3, 24), metal, 0, -4.4, 0, g);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.5, x = Math.cos(a) * 1.5, z = Math.sin(a) * 1.5;
      const line = put(cube(0.05, Math.hypot(1.5, 4.25), 0.05), dark, x / 2, -2.12, z / 2, g);
      line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-x, 4.25, -z).normalize());
    }
    scale.add(g);
    // A small frame on each pan, thick or slim, and its pile of coins
    const thick = side < 0 ? 0.34 : 0.15;
    for (const x of [-0.45, 0.45]) for (const z of [-0.4, 0.4]) put(cube(thick, 1.8, thick), side < 0 ? stone : sand, x - 0.5, -3.35, z, g);
    for (const y of [-3.65, -3.05, -2.45]) put(cube(1.3 + thick / 2, side < 0 ? 0.26 : 0.13, 1.2), side < 0 ? stone : sand, -0.5, y, 0, g);
    const coins = Array.from({ length: side < 0 ? 18 : 7 }, (_, i) => put(new THREE.CylinderGeometry(0.34, 0.34, 0.15, 16), gold, 0.85 - (i % 2) * 0.1 + (i % 2 ? 0 : 0.05), -4.16 + Math.floor(i / 2) * 0.17, i % 2 ? 0.42 : -0.38, g));
    return { g, side, coins };
  });
  world.add(scale);

  // 2. Carbon as dark blocks beside the works it came from; trees and clean water return
  const carbon = Array.from({ length: 36 }, (_, i) => put(cube(1.15, 1.15, 1.15), coal, 4.2 + (i % 4) * 1.22, 0.58 + Math.floor(i / 12) * 1.18, 7.3 + (Math.floor(i / 4) % 3) * 1.22));
  const spots = Array.from({ length: 120 }, (_, i) => ({ x: LAND.left + 1 + hash(i + 11) * 32, z: LAND.back + 1 + hash(i + 71) * 20, s: 0.7 + hash(i + 31) * 0.6, late: hash(i + 5) * 0.5, c: i % 3 }))
    .filter((t) => (t.x < RIVER.from - 1 || t.x > RIVER.to + 1) && Math.abs(t.z - BRIDGE_Z) > 2.9 && !(t.x > 3.4 && t.x < 13.2 && t.z < -0.9 && t.z > -9) && !(t.x > 1.5 && t.x < 12 && t.z > 5));
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.05, 1), mat(0xffffff), spots.length);
  const c = new THREE.Color();
  spots.forEach((t, i) => crowns.setColorAt(i, c.setHex([0x2f6b3f, 0x4a8a45, 0x79a948][t.c])));
  crowns.castShadow = true;
  crowns.frustumCulled = false;
  world.add(crowns);

  // 3. Weather: clouds, rain, wind
  const cloudMat = mat(0x6f7b78, { transparent: true });
  const clouds = new THREE.Group();
  for (const [x, z, k] of [[-9, -4, 2.6], [-5.5, -2.5, 3.2], [-1.5, -4.5, 2.7], [6, -5, 2.9], [9.6, -3.5, 3.3], [13, -5.5, 2.5], [2.4, -3, 2.3]]) {
    const o = put(new THREE.IcosahedronGeometry(k, 1), cloudMat, x, 17, z, clouds);
    o.scale.y = 0.62;
    o.castShadow = false;
  }
  world.add(clouds);
  const many = (n: number, g: THREE.BufferGeometry, color: number, opacity: number) => {
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity }), n);
    m.frustumCulled = false;
    world.add(m);
    return m;
  };
  const rain = many(innerWidth > 820 ? 260 : 140, cube(0.045, 1.3, 0.045), 0x4f8a86, 0.75);
  const wind = many(16, cube(4.5, 0.07, 0.07), 0xffffff, 0.85);

  // Shock waves around the foot of the building
  const waves = [0, 1, 2].map(() => {
    const o = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7a3d, transparent: true, depthWrite: false }));
    o.position.set(block.position.x, 0.06, block.position.z);
    world.add(o);
    return o;
  });

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.25);
  const clean = new THREE.Color(0x7fb3a8), murky = new THREE.Color(0x8f8a66), lush = new THREE.Color(0x8ab558), dry = new THREE.Color(0xb1ad7f);
  const pop = (o: THREE.Object3D, k: number) => { o.visible = k > 0.01; o.scale.setScalar(Math.max(k, 0.001)); };

  let topic = 0, since = 0, time = 0, level = WATER, said = '';
  const on = [1, 0, 0, 0]; // how far each topic is shown
  const weather = [0, 0, 0];

  const paint = (dt: number) => {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 4);
    for (let i = 0; i < 4; i++) on[i] += ((i === topic ? 1 : 0) - on[i]) * k;
    const aimed = VIEWS[topic];
    for (const p of ['x', 'y', 'z', 'yaw', 'width', 'height'] as const) view[p] += (aimed[p] - view[p]) * (reduced ? 1 : k * 0.6);

    // 0. A ten-second round: fitted, lifting away, stacked
    const u = reduced ? 0.45 : (since / 10) % 1;
    spareMat.opacity = 0.85 * on[0];
    spare.forEach((p) => {
      const up = step(u, 0.16 + p.late, 0.5 + p.late), gone = step(u, 0.36 + p.late, 0.52 + p.late);
      p.o.visible = on[0] > 0.02 && gone < 0.99 && u < 0.97;
      p.o.position.y = p.y + up * up * 6.5;
      p.o.scale.setScalar((1 - gone * 0.7) * Math.max(0.01, step(u, 0, 0.05)));
    });
    saved.forEach((o, i) => pop(o, on[0] * step(u, 0.3 + i * 0.018, 0.36 + i * 0.018) * (1 - step(u, 0.95, 1))));

    // 1. The heavier side sinks
    pop(scale, on[1] * 1.3);
    const settle = Math.min(1, since / 1.6), tilt = 0.24 * (1 - Math.cos(settle * Math.PI)) * 0.5 + (reduced ? 0 : Math.exp(-since * 0.5) * Math.sin(since * 2.6) * 0.06 * settle + Math.sin(time * 0.9) * 0.008);
    beam.rotation.z = tilt;
    pans.forEach((p) => {
      p.g.position.set(Math.cos(tilt) * 4.2 * p.side, 8.2 + Math.sin(tilt) * 4.2 * p.side, 0);
      p.coins.forEach((o, i) => pop(o, reduced ? 1 : step(since, 0.2 + i * 0.05, 0.5 + i * 0.05)));
    });

    // 2. Carbon shrinks while the trees come back
    const better = topic === 2 ? (reduced ? 1 : step(since, 1.2, 5)) : 1 - on[2];
    carbon.forEach((o, i) => pop(o, on[2] * (1 - step(better, 1 - (i + 1) / 36, 1 - i / 36) * (i >= 12 ? 1 : 0))));
    const green = 1 - on[2] * (1 - better);
    spots.forEach((t, i) => {
      const s = Math.max(0.0001, step(green, t.late, t.late + 0.5)) * t.s * (t.late > 0.25 ? 0.25 + 0.75 * on[2] : 1);
      crowns.setMatrixAt(i, M.compose(V.set(t.x, s * 0.95, t.z), Q, S.set(s, s * 1.25, s)));
    });
    crowns.instanceMatrix.needsUpdate = true;
    waterMat.color.lerpColors(murky, clean, green);
    grass.color.lerpColors(dry, lush, green);

    // 3. Storm, flood and earthquake take turns
    const turn = topic === 3 ? (reduced ? 1 : Math.floor(since / 6) % 3) : -1;
    weather.forEach((w, i) => (weather[i] = w + ((i === turn || (i === 0 && turn === 1) ? (i === 0 && turn === 1 ? 0.55 : 1) : 0) - w) * (reduced ? 1 : 1 - Math.exp(-dt * 2.2))));
    const word = turn < 0 ? '' : HAZARDS[turn];
    if (word !== said) tell((said = word));
    const [storm, flood, quake] = weather;
    level += (WATER + (FLOOD - WATER) * flood - level) * (reduced ? 1 : 1 - Math.exp(-dt * 1.5));
    water.position.y = level;
    waterMat.color.lerp(murky, flood * 0.55);
    clouds.visible = storm > 0.02;
    cloudMat.opacity = Math.min(1, storm * 1.4);
    clouds.position.x = (1 - storm) * -8 + Math.sin(time * 0.3);
    hemi.intensity = 2.1 - storm * 0.55;
    sun.intensity = 2.5 - storm * 1.3;
    rain.visible = wind.visible = storm > 0.03;
    if (rain.visible) {
      for (let i = 0; i < rain.count; i++) {
        const fall = (time * 1.3 + hash(i + 3)) % 1, x = LAND.left + hash(i) * 34, z = LAND.back + hash(i + 900) * 22;
        const low = x > RIVER.from && x < RIVER.to && Math.abs(z - BRIDGE_Z) > 2.2 ? level : 0.3;
        rain.setMatrixAt(i, M.compose(V.set(x + fall * 3.4 - 1.7, 15.5 - fall * (15.5 - low), z), lean, S.setScalar(storm)));
      }
      rain.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < wind.count; i++) {
        const go = (time * (0.35 + hash(i + 50) * 0.2) + hash(i)) % 1;
        wind.setMatrixAt(i, M.compose(V.set(-21 + go * 42, 2 + hash(i + 20) * 11, LAND.back + hash(i + 40) * 22), Q, S.set(storm * Math.sin(go * Math.PI), storm, storm)));
      }
      wind.instanceMatrix.needsUpdate = true;
    }
    world.position.x = Math.sin(time * 21) * 0.16 * quake;
    const sway = Math.sin(time * 5.2) * 0.55 * quake + (Math.sin(time * 1.7) * 0.05 + 0.07) * storm;
    storeys.forEach((g, s) => (g.position.x = sway * Math.pow((s + 1) / STOREYS, 1.3)));
    waves.forEach((o, i) => {
      const go = (time * 0.6 + i / 3) % 1;
      o.visible = quake > 0.03;
      o.scale.setScalar(2.5 + go * 3.5);
      o.material.opacity = quake * (1 - go);
    });
    bridge.position.x = river + Math.sin(time * 9 + 1) * 0.06 * quake;

    for (let i = 0; i < foam.count; i++) {
      const go = (time * (0.04 + flood * 0.08) + hash(i + 8)) % 1, x = RIVER.from + 0.8 + hash(i + 2) * (broad - 1.6);
      foam.setMatrixAt(i, M.compose(V.set(x, level + 0.02, LAND.back + 1 + go * (long - 2)), Q, S.setScalar(Math.sin(go * Math.PI))));
    }
    foam.instanceMatrix.needsUpdate = true;
    // Traffic stays off the bridge in a storm, flood or earthquake
    cars.forEach((o) => {
      const go = (time * 0.05 + o.at) % 1;
      o.g.position.set(o.dir * (go - 0.5) * 32, 0.12, BRIDGE_Z + o.dir * 0.95);
      pop(o.g, step(go, 0, 0.05) * (1 - step(go, 0.95, 1)) * (1 - on[3]));
    });
  };

  stage.run((dt, t) => { since += dt; time = t; paint(dt); });
  return (next: number) => {
    topic = next;
    since = 0;
    if (reduced) { since = 2; paint(0); stage.draw(); }
  };
}
