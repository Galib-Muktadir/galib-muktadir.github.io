// Interactive river crossing for the home page: change the span length and the
// piers, girder depth and read-out follow. Geometry is illustrative
// (girder depth = span / 20, crossing length fixed at 120 m).
import * as THREE from 'three';

const LENGTH = 120;
const DECK_Y = 13;
// Camera: how far away it stands, and the lowest height it shows above the panel, in metres.
const DISTANCE = 178;
const LOWEST = -7;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const C = {
  sky: 0xd3e0d0, far: 0x9dbba4, mid: 0x6d9c7d, near: 0x4d8354,
  grass: 0x6f9f4c, grassDark: 0x3d7544, water: 0x7fb3a8, foam: 0xb9d8cd,
  concrete: 0xefe3cc, concreteDark: 0xcdbb9c, asphalt: 0x4b5a52, line: 0xfdd835,
  leaf: [0x2f6b3f, 0x4a8a45, 0x79a948, 0x1f5538], trunk: 0x24452f,
  sun: 0xffe2b5, cloud: 0xfaf4e4, glass: 0x2f6f5c, white: 0xfbf6ea,
};

const mat = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** I-girder outline with unit depth, hanging down from y = 0. */
function girderGeometry(length: number) {
  const s = new THREE.Shape();
  const p: [number, number][] = [
    [-0.55, 0], [0.55, 0], [0.55, -0.1], [0.14, -0.2], [0.14, -0.72], [0.42, -0.86], [0.42, -1],
    [-0.42, -1], [-0.42, -0.86], [-0.14, -0.72], [-0.14, -0.2], [-0.55, -0.1],
  ];
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false });
  g.translate(0, 0, -length / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

const riverHalf = 47;
function groundHeight(x: number, z: number) {
  const edge = Math.abs(x + Math.sin(z * 0.018) * 9) - riverHalf;
  const bank = THREE.MathUtils.smoothstep(edge, -4, 22);
  const roll = Math.sin(x * 0.05 + z * 0.03) * 1.3 + Math.cos(z * 0.06 - x * 0.02) * 1.1;
  const flatRoad = 1 - THREE.MathUtils.smoothstep(Math.abs(z), 9, 24);
  const natural = -4 + bank * (11 + roll);
  const road = DECK_Y - 0.9;
  const landing = THREE.MathUtils.smoothstep(edge, 8, 16);
  return THREE.MathUtils.lerp(natural, road, flatRoad * landing);
}

export function mountBridge(host: HTMLElement) {
  const canvas = host.querySelector('canvas')!;
  const panel = host.querySelector<HTMLElement>('.panel');
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return; // The still picture under the canvas stays in view.
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.sky, 150, 520);
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 900);

  scene.add(new THREE.HemisphereLight(0xf4f8ec, 0x6f8f63, 2.1));
  const sunLight = new THREE.DirectionalLight(0xfff0d2, 2.5);
  sunLight.position.set(70, 95, 70);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunLight.shadow.camera, { left: -110, right: 110, top: 70, bottom: -70, near: 10, far: 300 });
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.25;
  scene.add(sunLight);

  // Ground and river
  const ground = new THREE.PlaneGeometry(520, 420, 130, 105);
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, -90);
  const pos = ground.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const a = new THREE.Color(C.grass), b = new THREE.Color(C.grassDark), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, groundHeight(x, z));
    c.lerpColors(a, b, 0.5 + 0.5 * Math.sin(x * 0.07) * Math.cos(z * 0.05));
    c.toArray(colors, i * 3);
  }
  ground.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const land = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  land.receiveShadow = true;
  scene.add(land);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(150, 420).rotateX(-Math.PI / 2), mat(C.water, { flatShading: false }));
  water.position.set(0, 0, -90);
  water.receiveShadow = true;
  scene.add(water);

  const rand = rng(41);
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 0.28), mat(C.foam), 44);
  const streakData = Array.from({ length: 44 }, () => ({ x: (rand() - 0.5) * 76, z: -120 + rand() * 180, w: 3 + rand() * 8, v: 1.4 + rand() * 1.6 }));
  scene.add(streaks);

  // Hills, sun, clouds
  const hill = (x: number, z: number, r: number, h: number, color: number) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), new THREE.MeshLambertMaterial({ color, flatShading: true }));
    m.position.set(x, h / 2 - 6, z);
    m.rotation.y = x;
    scene.add(m);
  };
  ([[-190, -250, 90, 52], [-95, -285, 84, 66], [15, -300, 100, 50], [110, -285, 86, 68], [210, -250, 90, 52]] as const).forEach(([x, z, r, h]) => hill(x, z, r, h, C.far));
  ([[-150, -175, 60, 36], [-85, -190, 52, 30], [95, -185, 58, 36], [160, -170, 60, 42]] as const).forEach(([x, z, r, h]) => hill(x, z, r, h, C.mid));

  const sun = new THREE.Mesh(new THREE.CircleGeometry(17, 48), new THREE.MeshBasicMaterial({ color: C.sun, fog: false }));
  sun.position.set(330, 52, -330);
  scene.add(sun);

  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({ color: C.cloud, fog: false });
  ([[285, 38, 1], [372, 62, 0.9], [215, 48, 0.8], [-60, 60, 0.9]] as const).forEach(([x, y, s]) => {
    const g = new THREE.Group();
    ([[-9, 6], [0, 9], [10, 6.5]] as const).forEach(([cx, r]) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28, 0, Math.PI), cloudMat);
      m.position.x = cx;
      g.add(m);
    });
    g.position.set(x, y, -325);
    g.scale.setScalar(s);
    clouds.add(g);
  });
  scene.add(clouds);

  // Trees
  const spots: { x: number; z: number; s: number; c: number }[] = [];
  let guard = 0;
  while (spots.length < 170 && guard++ < 5000) {
    const x = (rand() - 0.5) * 330, z = -150 + rand() * 205;
    const edge = Math.abs(x + Math.sin(z * 0.018) * 9) - riverHalf;
    if (edge < 12 || Math.abs(z) < 14) continue;
    if (x < -52 && x > -116 && z < -14 && z > -58) continue; // buildings
    if (z > 14 && Math.abs(x) < 72) continue; // keep the view of the bridge open
    spots.push({ x, z, s: 0.75 + rand() * 0.8, c: Math.floor(rand() * 4) });
  }
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3.6, 1), mat(0xffffff), spots.length);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 5), mat(C.trunk), spots.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  spots.forEach((t, i) => {
    const y = groundHeight(t.x, t.z);
    M.compose(V.set(t.x, y + 6.2 * t.s, t.z), Q, S.set(t.s, t.s * 1.35, t.s));
    crowns.setMatrixAt(i, M);
    crowns.setColorAt(i, c.setHex(C.leaf[t.c]));
    M.compose(V.set(t.x, y + 1.6 * t.s, t.z), Q, S.set(t.s, t.s, t.s));
    trunks.setMatrixAt(i, M);
  });
  crowns.castShadow = trunks.castShadow = crowns.receiveShadow = true;
  scene.add(crowns, trunks);

  // Terraced buildings with green roofs, after the group's banner illustration
  const wall = mat(C.concrete), glass = mat(C.glass), roof = mat(C.leaf[1]);
  const building = (x: number, z: number, tiers: [number, number, number][]) => {
    let y = groundHeight(x, z) - 1;
    tiers.forEach(([w, h, d], i) => {
      scene.add(box(w, h, d, wall, x + i * 1.6, y + h / 2, z));
      const cols = Math.floor(w / 4), rows = Math.floor(h / 4.2);
      for (let r = 0; r < rows; r++)
        for (let k = 0; k < cols; k++)
          scene.add(box(2.7, 2.6, 0.3, glass, x + i * 1.6 - w / 2 + 2 + (k + 0.5) * ((w - 4) / cols), y + 2.8 + r * 4.1, z + d / 2));
      y += h;
      scene.add(box(w + 0.8, 0.9, d + 0.8, roof, x + i * 1.6, y + 0.3, z));
    });
  };
  building(-76, -44, [[23, 13, 15], [15, 9, 12]]);
  building(-103, -42, [[19, 18, 15]]);

  // Wind turbines
  const rotors: THREE.Group[] = [];
  ([[74, -74, 0.6], [100, -96, 0.74], [128, -78, 0.58]] as const).forEach(([x, z, s]) => {
    const g = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 42, 10), mat(C.white, { flatShading: false }));
    tower.position.y = 21;
    const rotor = new THREE.Group();
    rotor.position.set(0, 42, 1.6);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.9, 17, 4), mat(C.white));
      blade.geometry = blade.geometry.clone().translate(0, 8.5, 0).scale(1, 1, 0.25);
      blade.rotation.z = (i * Math.PI * 2) / 3 + x;
      rotor.add(blade);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), mat(C.leaf[1]));
    rotor.add(hub);
    g.add(tower, rotor);
    g.position.set(x, groundHeight(x, z) - 1, z);
    g.scale.setScalar(s);
    rotors.push(rotor);
    scene.add(g);
  });

  // Bridge
  const concrete = mat(C.concrete), concreteDark = mat(C.concreteDark);
  const total = 420, W = 13;
  scene.add(box(total, 0.7, W, concrete, 0, DECK_Y - 0.35, 0));
  scene.add(box(total, 0.12, W - 2.2, mat(C.asphalt), 0, DECK_Y + 0.05, 0));
  for (const z of [-W / 2 + 0.35, W / 2 - 0.35]) {
    scene.add(box(LENGTH + 8, 0.7, 0.5, concrete, 0, DECK_Y + 0.35, z));
    scene.add(box(LENGTH + 8, 0.16, 0.16, concreteDark, 0, DECK_Y + 1.45, z));
  }
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.9, 0.2), concreteDark, 2 * 43);
  for (let i = 0; i < 43; i++)
    [-1, 1].forEach((side, k) => posts.setMatrixAt(i * 2 + k, M.makeTranslation(-63 + i * 3, DECK_Y + 1, side * (W / 2 - 0.35))));
  scene.add(posts);
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.04, 0.22), new THREE.MeshBasicMaterial({ color: C.line }), 60);
  for (let i = 0; i < 60; i++) dashes.setMatrixAt(i, M.makeTranslation(-150 + i * 5, DECK_Y + 0.13, 0));
  scene.add(dashes);

  const girders = new THREE.Group();
  const gGeo = girderGeometry(LENGTH);
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(gGeo, concrete);
    m.position.z = -5 + i * 2.5;
    m.castShadow = m.receiveShadow = true;
    girders.add(m);
  }
  girders.position.y = DECK_Y - 0.7;
  scene.add(girders);
  for (const side of [-1, 1]) scene.add(box(8, 5, W - 1, concreteDark, side * (LENGTH / 2 + 4), DECK_Y - 3.2, 0));

  // Pier geometry has its top at y = 0, so it follows the girder soffit.
  const piers = Array.from({ length: 4 }, () => {
    const g = new THREE.Group();
    g.add(box(2.6, 1.5, 12.4, concreteDark, 0, -0.75, 0));
    for (const z of [-3.7, 3.7]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 20, 16), mat(C.concrete, { flatShading: false }));
      col.position.set(0, -11.4, z);
      col.castShadow = col.receiveShadow = true;
      g.add(col);
    }
    g.add(box(4.6, 1.2, 12.6, concreteDark, 0, -11.2, 0));
    scene.add(g);
    return g;
  });

  // Traffic and a boat
  const vehicle = (body: number, long: number, tall: number, cab?: number) => {
    const g = new THREE.Group();
    g.add(box(long, tall, 2.2, mat(body), 0, tall / 2 + 0.5, 0));
    if (cab) g.add(box(2, 1.9, 2.1, mat(cab), long / 2 + 1.2, 1.45, 0));
    else g.add(box(long * 0.55, 0.8, 1.9, mat(C.glass), -0.2, tall + 0.85, 0));
    for (const wx of [-long / 2 + 0.9, long / 2 - 0.6])
      for (const wz of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12).rotateX(Math.PI / 2), mat(0x20352a));
        w.position.set(wx, 0.5, wz);
        g.add(w);
      }
    g.position.y = DECK_Y + 0.1;
    scene.add(g);
    return g;
  };
  const traffic = [
    { g: vehicle(C.line, 7, 2.6, C.leaf[0]), dir: 1, at: 100, v: 9 },
    { g: vehicle(C.white, 3.6, 0.9), dir: -1, at: 150, v: 12 },
    { g: vehicle(C.leaf[1], 9, 2.5, C.white), dir: -1, at: 40, v: 8 },
    { g: vehicle(0xd97b4a, 3.6, 0.9), dir: 1, at: 175, v: 12 },
  ];
  const boat = new THREE.Group();
  boat.add(box(3, 1.1, 9, mat(C.leaf[3]), 0, 0.6, 0), box(2.2, 1.6, 3.4, mat(C.white), 0, 1.9, -1), box(2.5, 0.25, 4, mat(C.line), 0, 2.8, -1));
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), mat(C.leaf[3]));
  bow.position.set(0, 0.6, 6);
  boat.add(bow);
  scene.add(boat);

  // State: number of spans, eased toward the target
  const spanOf = (n: number) => LENGTH / n;
  let spans = 3;
  const now = { depth: spanOf(3) / 20, x: [0, 0, 0, 0], drop: [0, 0, 0, 0] };
  const targetFor = (i: number) => {
    const active = i < spans - 1;
    return { x: active ? -LENGTH / 2 + spanOf(spans) * (i + 1) : now.x[i], drop: active ? 0 : 26 };
  };
  const ease = (k: number) => {
    now.depth += (spanOf(spans) / 20 - now.depth) * k;
    girders.scale.y = now.depth;
    piers.forEach((p, i) => {
      const t = targetFor(i);
      // A pier that returns rises in its new place.
      if (t.drop === 0 && now.drop[i] > 25) now.x[i] = t.x;
      now.x[i] += (t.x - now.x[i]) * k;
      now.drop[i] += (t.drop - now.drop[i]) * k;
      p.position.set(now.x[i], DECK_Y - 0.7 - now.depth - now.drop[i], 0);
      p.visible = now.drop[i] < 25.5;
    });
  };
  [0, 1, 2, 3].forEach((i) => { const t = targetFor(i); now.x[i] = t.x; now.drop[i] = t.drop; });
  ease(1);

  // Camera: slow pointer parallax and a limited horizontal drag; vertical swipes still scroll the page.
  let yaw = 0, yawTarget = 0, pitch = 0, pitchTarget = 0, dragX: number | null = null, dragYaw = 0;
  const aim = new THREE.Vector3();
  let aimY = 25;
  const placeCamera = () => {
    const ang = -0.34 + yaw;
    camera.position.set(Math.sin(ang) * DISTANCE, 24 + pitch * 10, Math.cos(ang) * DISTANCE);
    camera.lookAt(aim.set(0, aimY, 0));
    sun.quaternion.copy(camera.quaternion);
  };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    // Frame the bridge in the part of the scene above the panel; the river runs on behind it.
    const open = Math.max(200, h - (panel ? panel.offsetHeight + 24 : 0));
    // Draw the bridge as large as the screen allows, with at least 42 m of height in view.
    const pxPerMetre = Math.min(THREE.MathUtils.clamp(w / 160, 8.4, 10.5), open / 42);
    const view = open / pxPerMetre;
    aimY = LOWEST + view / 2;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(view / 2 / DISTANCE));
    camera.aspect = w / open;
    camera.setViewOffset(w, open, 0, 0, w, h);
    camera.updateProjectionMatrix();
    placeCamera();
    if (reduced || !running) draw(0);
  };

  let t = 0;
  const draw = (dt: number) => {
    t += dt;
    streakData.forEach((s, i) => {
      s.z += s.v * dt;
      if (s.z > 60) s.z = -120;
      M.compose(V.set(s.x - Math.sin(s.z * 0.018) * 9, 0.04, s.z), Q, S.set(s.w, 1, 1));
      streaks.setMatrixAt(i, M);
    });
    streaks.instanceMatrix.needsUpdate = true;
    rotors.forEach((r, i) => (r.rotation.z = t * (0.5 + i * 0.12)));
    traffic.forEach((v) => {
      const x = ((v.at + t * v.v) % 230) - 115;
      v.g.position.x = x * v.dir;
      v.g.position.z = v.dir > 0 ? 2.7 : -2.7;
      v.g.rotation.y = v.dir > 0 ? 0 : Math.PI;
    });
    const bz = ((t * 3.4 + 128) % 190) - 135;
    boat.position.set(-Math.sin(bz * 0.018) * 9 + 6, Math.sin(t * 1.3) * 0.12, bz);
    clouds.position.x = Math.sin(t * 0.02) * 14;
    renderer.render(scene, camera);
  };

  let running = false, last = 0;
  const frame = (ms: number) => {
    if (!running) return;
    const dt = Math.min((ms - last) / 1000, 0.05);
    last = ms;
    const k = 1 - Math.exp(-dt * 4);
    yaw += (yawTarget - yaw) * k;
    pitch += (pitchTarget - pitch) * k;
    ease(k);
    placeCamera();
    draw(dt);
    requestAnimationFrame(frame);
  };

  const input = host.querySelector<HTMLInputElement>('input[type=range]');
  const out = host.querySelector<HTMLElement>('[data-readout]');
  const update = () => {
    if (!input) return;
    spans = 6 - Number(input.value); // slider 1..4 = 5..2 spans, short to long
    const span = spanOf(spans);
    const n = spans - 1;
    input.setAttribute('aria-valuetext', `${span} metre spans`);
    if (out) {
      out.querySelector('[data-span]')!.textContent = `${span} m`;
      out.querySelector('[data-piers]')!.textContent = String(n);
      out.querySelector('[data-depth]')!.textContent = `${(span / 20).toFixed(1)} m`;
    }
    if (reduced) { ease(1); draw(0); }
  };
  input?.addEventListener('input', update);

  if (!reduced) {
    host.addEventListener('pointermove', (e) => {
      if (dragX !== null) yawTarget = THREE.MathUtils.clamp(dragYaw - (e.clientX - dragX) * 0.0022, -0.45, 0.95);
      else if (e.pointerType === 'mouse') pitchTarget = (e.clientY / innerHeight - 0.5) * 0.7;
    });
    canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; dragYaw = yawTarget; canvas.setPointerCapture(e.pointerId); });
    const end = () => (dragX = null);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  new ResizeObserver(resize).observe(canvas);
  update();
  resize();
  host.classList.add('ready');

  if (!reduced)
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
      else if (!e.isIntersecting) running = false;
    }).observe(host);
}
