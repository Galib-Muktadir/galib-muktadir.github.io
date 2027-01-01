// Shared parts of the small 3D scenes: materials, simple shapes, and a stage that
// handles size, light, motion settings and drawing only while it is in view.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const step = THREE.MathUtils.smoothstep;
export const mat = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
/** A person in a helmet, standing on y = 0. */
export function person(coat: number, parent: THREE.Object3D, size = 1) {
  const g = new THREE.Group(), add = adder(g), cloth = mat(coat);
  for (const x of [-0.13, 0.13]) add(cube(0.2, 0.75, 0.24), mat(0x2f4a3f), x, 0.37, 0);
  add(cube(0.58, 0.8, 0.34), cloth, 0, 1.12, 0);
  for (const x of [-0.37, 0.37]) add(cube(0.15, 0.72, 0.2), cloth, x, 1.12, 0.05).rotation.x = -0.25;
  add(new THREE.SphereGeometry(0.22, 12, 10), mat(0xb98a63), 0, 1.74, 0);
  add(new THREE.SphereGeometry(0.28, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xfdd835), 0, 1.78, 0);
  add(cube(0.6, 0.05, 0.64), mat(0xfdd835), 0, 1.8, 0.04);
  g.scale.setScalar(size);
  parent.add(g);
  return g;
}
/** A repeatable random number from 0 to 1. */
export const hash = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const cube = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
/** A box that stands on y = 0, so that scaling y makes it grow. */
export const rising = (w: number, h: number, d: number) => cube(w, h, d).translate(0, h / 2, 0);
/** Adds a mesh to a parent, the scene unless another is given. */
export const adder = (scene: THREE.Object3D) => (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
};

/** Joins the fixed meshes directly under a group, one per material, so they draw faster. Moving ones are listed in keep. */
export function bake(group: THREE.Object3D, keep: THREE.Object3D[] = []) {
  const sets = new Map<string, THREE.Mesh[]>();
  for (const o of group.children) {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || keep.includes(o)) continue;
    const key = `${o.material.uuid} ${o.castShadow}`;
    sets.set(key, [...(sets.get(key) ?? []), o]);
  }
  for (const list of sets.values()) {
    if (list.length < 2) continue;
    const joined = new THREE.Mesh(mergeGeometries(list.map((o) => {
      o.updateMatrix();
      const g: THREE.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      return g.applyMatrix4(o.matrix);
    })), list[0].material);
    joined.castShadow = list[0].castShadow;
    joined.receiveShadow = true;
    group.remove(...list);
    group.add(joined);
  }
}

export interface View { x: number; y: number; z: number; yaw: number; pitch: number; width: number; height: number }

// All stages share one renderer and copy its picture, because phones allow only a few 3D canvases.
let shared: THREE.WebGLRenderer | null | undefined;
function renderer() {
  if (shared !== undefined) return shared;
  try {
    shared = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    shared.shadowMap.enabled = true;
    shared.shadowMap.type = THREE.PCFShadowMap;
    shared.setScissorTest(true);
  } catch {
    shared = null;
  }
  return shared;
}

/** A scene seen from above at an angle. Returns nothing where 3D is not available. */
export function makeStage(canvas: HTMLCanvasElement, view: View, reach: number) {
  const gl = renderer(), paper = gl && canvas.getContext('2d');
  if (!gl || !paper) return;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8468, 2.1);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.5);
  sun.position.set(-26, 48, 34);
  sun.castShadow = true;
  const fine = innerWidth > 820 ? 2048 : 1024;
  sun.shadow.mapSize.set(fine, fine);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 140 });
  sun.shadow.normalBias = 0.1;
  scene.add(hemi, sun);

  let time = 0, running = false, last = 0, update: (dt: number, time: number) => void = () => {};
  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, innerWidth > 820 ? 1.75 : 1.5), wide = Math.round(w * ratio), tall = Math.round(h * ratio);
    if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; }
    const { width, height } = gl.domElement;
    if (width < wide || height < tall) gl.setSize(Math.max(width, wide), Math.max(height, tall), false);
    const half = Math.max(view.height, (view.width * h) / w) / 2;
    Object.assign(camera, { left: (-half * w) / h, right: (half * w) / h, top: half, bottom: -half });
    camera.updateProjectionMatrix();
    camera.position.set(view.x + Math.sin(view.yaw) * 80, view.y + view.pitch * 80, view.z + Math.cos(view.yaw) * 80);
    camera.lookAt(view.x, view.y, view.z);
    gl.setViewport(0, 0, wide, tall);
    gl.setScissor(0, 0, wide, tall);
    gl.render(scene, camera);
    paper.clearRect(0, 0, wide, tall);
    paper.drawImage(gl.domElement, 0, gl.domElement.height - tall, wide, tall, 0, 0, wide, tall);
  };
  const frame = (ms: number) => {
    if (!running) return;
    const dt = Math.min(Math.max(0, ms - last) / 1000, 0.05); // the first picture can be stamped before "last"
    last = ms;
    time += dt;
    update(dt, time);
    draw();
    requestAnimationFrame(frame);
  };
  return {
    scene, hemi, sun, view, draw, add: adder(scene),
    /** Where a point of the scene appears, in per cent of the picture. */
    spot(x: number, y: number, z: number) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      return { left: (p.x + 1) * 50, top: (1 - p.y) * 50 };
    },
    /** Start drawing. The function gets the seconds since the last picture and in total. */
    run(each: typeof update) {
      update = each;
      update(0, 0);
      new ResizeObserver(draw).observe(canvas);
      draw();
      if (reduced) return;
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
        else if (!e.isIntersecting) running = false;
      }).observe(canvas);
    },
  };
}
