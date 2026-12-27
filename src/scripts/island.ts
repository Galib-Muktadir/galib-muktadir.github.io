// The "Why it matters" story: one small island that changes as the reader scrolls.
// Chapters: 0 demand, 1 carbon, 2 resources, 3 safety, 4 a better way.
import * as THREE from 'three';

const N = 18; // ground tiles per side
const T = 2.2; // tile size
const HALF = (N * T) / 2;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

interface State { grow: number; smoke: number; pit: number; site: number; green: number; yaw: number; zoom: number; tx: number; ty: number; tz: number }
const CHAPTERS: State[] = [
  { grow: 1, smoke: 0.15, pit: 0, site: 0, green: 0, yaw: 0.72, zoom: 1, tx: 0, ty: 3, tz: 0 },
  { grow: 1, smoke: 1, pit: 0, site: 0, green: 0, yaw: 0.98, zoom: 1.18, tx: -5, ty: 7, tz: -4 },
  { grow: 1, smoke: 0.7, pit: 1, site: 0, green: 0, yaw: 0.5, zoom: 1.22, tx: 4, ty: 0, tz: 6 },
  { grow: 1, smoke: 0.5, pit: 1, site: 1, green: 0, yaw: 0.86, zoom: 1.75, tx: 11, ty: 7, tz: -9 },
  { grow: 1, smoke: 0, pit: 0.6, site: 0, green: 1, yaw: 0.72, zoom: 1.02, tx: 0, ty: 3, tz: 0 },
];

const mat = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const step = THREE.MathUtils.smoothstep;

/** How deep the quarry is at a tile: stepped terraces, 0 outside it. */
function pitDepth(x: number, z: number) {
  const d = Math.max(Math.abs(x - 5) / 13, Math.abs(z - 11) / 7.6);
  return d >= 1 ? 0 : Math.ceil((1 - d) * 4) * 1.5;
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

  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const cube = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  /** A box that stands on y = 0, so that scaling y makes it grow. */
  const rising = (w: number, h: number, d: number) => cube(w, h, d).translate(0, h / 2, 0);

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
    [-3, -14, 4.6, 12], [3, -15, 4, 17], [3.5, -8.5, 4.4, 9], [-3, -7.5, 4.4, 7], [-9.5, -1.5, 4.4, 8.5], [-16, 2, 4, 6], [-10, 5.5, 4, 5], [-16, 9, 4.4, 9], [-10.5, 12.5, 4, 6], [-3, -1.5, 3.6, 5],
  ] as const).map(([x, z, w, h], i) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    add(rising(w, h, w), wallMat, 0, 0, 0, g);
    for (let y = 1.4; y < h - 0.8; y += 1.7) add(cube(w + 0.08, 0.75, w + 0.08), glassMat, 0, y, 0, g).castShadow = false;
    const roof = add(rising(w + 0.3, 0.5, w + 0.3), roofMat, 0, h, 0, g);
    const bush = add(new THREE.IcosahedronGeometry(0.95, 0), mat(0x2f6b3f), w * 0.2, h + 1, -w * 0.15, g);
    scene.add(g);
    return { g, roof, bush, late: i / 10 };
  });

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
  const digger = new THREE.Group();
  add(cube(2.6, 0.7, 2), dark, 0, 0.35, 0, digger);
  add(cube(2, 1.3, 1.7), yellow, -0.1, 1.35, 0, digger);
  const boom = add(cube(3.4, 0.35, 0.4), yellow, 2, 2.6, 0, digger); boom.rotation.z = 0.5;
  const arm = add(cube(2.4, 0.3, 0.35), yellow, 4, 2.3, 0, digger); arm.rotation.z = -1;
  add(cube(0.8, 0.7, 0.9), dark, 4.6, 1.2, 0, digger);
  digger.position.set(2.2, -5.7, 11);
  quarry.add(digger);
  for (const [x, z, s] of [[17, 3.2, 1.6], [13.6, 1.2, 1.25], [17.6, -0.4, 1.1]]) add(new THREE.ConeGeometry(s * 1.5, s * 1.7, 7), mat(0xcdbb9c), x, s * 0.85, z, quarry);
  scene.add(quarry);

  // Building site: bare frame, scaffold, tower crane, warning sign
  const siteG = new THREE.Group();
  siteG.position.set(12, 0, -11);
  const bare = mat(0xcdbb9c), steel = mat(0xd97b4a);
  for (let f = 0; f < 4; f++) {
    add(cube(7, 0.35, 6), bare, 0, f * 2.6 + 2.6, 0, siteG);
    for (const x of [-3, 0, 3]) for (const z of [-2.5, 2.5]) add(cube(0.45, 2.6, 0.45), bare, x, f * 2.6 + 1.3, z, siteG);
  }
  for (const x of [-4.2, -1.4, 1.4, 4.2]) add(cube(0.14, 12, 0.14), dark, x, 6, 3.9, siteG);
  for (let y = 2; y < 12; y += 2.4) add(cube(8.8, 0.14, 1), steel, 0, y, 3.8, siteG);
  // People at work, high on the scaffold
  for (const [x, y] of [[-2.8, 6.9], [1.9, 9.3], [3.2, 4.5]]) {
    add(new THREE.CapsuleGeometry(0.26, 0.6, 4, 8), mat(0x456053), x, y + 0.5, 3.8, siteG);
    add(new THREE.SphereGeometry(0.3, 10, 8), yellow, x, y + 1.25, 3.8, siteG);
  }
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
  scene.add(siteG);
  const sign = new THREE.Group();
  const tri = new THREE.Shape();
  tri.moveTo(0, 1.9).lineTo(1.75, -1.1).lineTo(-1.75, -1.1).closePath();
  const triG = new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.1, bevelSegments: 2 });
  sign.add(new THREE.Mesh(triG, new THREE.MeshBasicMaterial({ color: 0xfdd835 })));
  const ink = new THREE.MeshBasicMaterial({ color: 0x11261d });
  sign.add(new THREE.Mesh(cube(0.36, 1.25, 0.1).translate(0, 0.35, 0.46), ink), new THREE.Mesh(cube(0.36, 0.36, 0.1).translate(0, -0.65, 0.46), ink));
  sign.position.set(7.5, 13.6, -4.5);
  scene.add(sign);

  // The better way: finished building, bridge over the lake, trees, turbines
  const done = new THREE.Group();
  done.position.set(12, 0, -11);
  add(rising(7, 11, 6), wallMat, 0, 0, 0, done);
  for (let y = 1.4; y < 10.4; y += 1.7) add(cube(7.08, 0.75, 6.08), glassMat, 0, y, 0, done).castShadow = false;
  add(rising(7.3, 0.5, 6.3), roofMat, 0, 11, 0, done);
  for (const x of [-2, 0.2, 2.2]) add(new THREE.IcosahedronGeometry(1, 0), mat(0x2f6b3f), x, 12.1, -0.6, done);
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
  scene.add(bridge);

  const treeSpots = Array.from({ length: 90 }, (_, i) => ({ x: (hash(i + 500) - 0.5) * (HALF * 2 - 2.5), z: (hash(i + 900) - 0.5) * (HALF * 2 - 2.5), s: 0.7 + hash(i + 40) * 0.6, c: i % 3, d: hash(i + 77) * 0.6 }))
    .filter((t) => pitDepth(t.x, t.z) === 0 && Math.abs(t.x - 6) > 0.1
      && buildings.every((b) => Math.max(Math.abs(b.g.position.x - t.x), Math.abs(b.g.position.z - t.z)) > 3.3)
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

  const now: State = { ...CHAPTERS[0], grow: reduced ? 1 : 0 };
  let goal = CHAPTERS[0];
  let time = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const dull = new THREE.Color(0xa7a888), lush = new THREE.Color(0x8ab558), earth = new THREE.Color(0xc2a77d);
  const pop = (o: THREE.Object3D, k: number) => { o.visible = k > 0.01; o.scale.setScalar(Math.max(k, 0.001)); };
  const raise = (o: THREE.Object3D, k: number) => { o.visible = k > 0.01; o.scale.y = Math.max(k, 0.001); };

  const apply = () => {
    const g = now.green;
    tiles.forEach((t, i) => {
      const top = -t.pit * now.pit;
      const bottom = -9.5 - t.n * 1.2;
      M.compose(V.set(t.x, (top + bottom) / 2 - 0.25, t.z), Q, S.set(1, top - bottom - 0.5, 1));
      rock.setMatrixAt(i, M);
      M.makeTranslation(t.x, top - 0.25, t.z);
      cap.setMatrixAt(i, M);
      c.copy(dull).lerp(lush, g).lerp(earth, t.pit ? Math.min(1, now.pit * 1.6) * (1 - g * 0.5) : 0).multiplyScalar(0.95 + t.n * 0.08);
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
    raise(plant, 1 - step(g, 0, 0.55));
    raise(quarry, step(now.pit, 0.5, 1) * (1 - step(g, 0, 0.4)));
    raise(siteG, 1 - step(g, 0, 0.5));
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
    sign.position.y = 13.8 + Math.sin(time * 2) * 0.35;
    sign.rotation.y = now.yaw;
    digger.rotation.y = Math.sin(time * 0.5) * 0.35;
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
    goal = CHAPTERS[chapter];
    if (reduced) { Object.assign(now, goal); apply(); animate(); draw(); }
  };
}
