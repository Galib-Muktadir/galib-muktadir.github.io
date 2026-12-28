// Two small, real optimizations that run in the browser with the same search.
// Both are teaching examples built on hand-calculation formulas, not design tools.

export type Genes = number[];
export interface Design { genes: Genes; ratio: number; ok: boolean }
export interface Generation { designs: Design[]; best: Design; tested: number }
export interface Problem { low: Genes; high: Genes; start: Genes; evaluate: (genes: Genes) => Design }

// ---- Bridge girder: a pretensioned concrete I-girder on a simple span, with its
// strands and stirrups. Least material cost. Newtons and millimetres.
export const GIRDER = { span: 30000, harp: 12000, cover: 50, grid: 50 };
const FC = 50, FCI = 38; // concrete strength in service and when the strands are released, MPa
const STRAND = { area: 140, release: 1280, service: 1100, ultimate: 1860 };
const LOAD = { slab: 12, extra: 3, traffic: 21 }; // N/mm carried by one girder, besides its own weight
const PRICE = { strand: 100, stirrup: 55 }; // cost per volume, relative to concrete
const STIRRUP = { area: 226, yield: 420, min: 75, max: 450 };
/** Stirrup spacing is chosen for three stretches of the half span, starting here. */
export const STRETCHES = [0, 3000, 8000];

export interface Steel {
  /** Straight strands: the same place along the whole girder. */
  straight: [number, number][];
  /** Raised strands: x, height at mid-span, height at the girder end. */
  raised: [number, number, number][];
  /** False if the strands do not fit in the bottom flange. */
  fits: boolean;
}

/**
 * Strand pattern on a 50 mm grid. The middle two columns run up the web toward the
 * ends. They keep their order, lowest to highest, so that no strand crosses another.
 */
export function strands([h, , , , bb, tb, count, up]: Genes): Steel {
  const { cover, grid } = GIRDER;
  const raised: Steel['raised'] = [], straight: Steel['straight'] = [];
  for (let i = 0; i < up / 2; i++) for (const x of [-grid / 2, grid / 2]) raised.push([x, cover + i * grid, h - 100 - (up / 2 - 1 - i) * grid]);
  const columns = Math.floor((bb / 2 - cover - grid * 1.5) / grid) + 1, rows = Math.floor((tb - 2 * cover + 10) / grid) + 1;
  for (let i = 0; i < (count - up) / 2; i++) {
    const row = Math.floor(i / Math.max(1, columns)), x = grid * 1.5 + (i % Math.max(1, columns)) * grid;
    straight.push([-x, cover + row * grid], [x, cover + row * grid]);
  }
  return { straight, raised, fits: columns > 0 && (count - up) / 2 <= columns * rows };
}

interface Checked { ok: boolean; cost: number; spacing: number[] }

function check(g: Genes): Checked {
  const [h, bt, tt, tw, bb, tb, count, up] = g, { span, harp } = GIRDER;
  const hw = h - tt - tb;
  const parts = [[bt, tt, h - tt / 2], [tw, hw, tb + hw / 2], [bb, tb, tb / 2]];
  const area = parts.reduce((s, [b, d]) => s + b * d, 0);
  const y = parts.reduce((s, [b, d, c]) => s + b * d * c, 0) / area;
  const inertia = parts.reduce((s, [b, d, c]) => s + (b * d ** 3) / 12 + b * d * (c - y) ** 2, 0);
  const bottom = inertia / y, top = inertia / (h - y);
  const steel = strands(g), aps = count * STRAND.area;
  const low = steel.straight.reduce((s, [, v]) => s + v, 0);
  const mid = (low + steel.raised.reduce((s, r) => s + r[1], 0)) / count, end = (low + steel.raised.reduce((s, r) => s + r[2], 0)) / count;

  // Stresses, compression positive: at release and in service, at mid-span and at the ends.
  const own = area * 25e-6, moment = (w: number) => (w * span ** 2) / 8;
  const stress = (p: number, e: number, m: number) => ({ bottom: p / area + (p * e - m) / bottom, top: p / area - (p * e - m) / top });
  const p0 = aps * STRAND.release, p1 = aps * STRAND.service;
  const atRelease = [stress(p0, y - mid, moment(own)), stress(p0, y - end, 0)];
  const inService = stress(p1, y - mid, moment(own + LOAD.slab + LOAD.extra + LOAD.traffic));
  let ok = steel.fits && up < count && bt >= tw && bb >= tw && hw > 300;
  ok &&= atRelease.every((s) => s.bottom <= 0.6 * FCI && s.top >= -0.5 * Math.sqrt(FCI));
  ok &&= inService.bottom >= -0.5 * Math.sqrt(FC) && inService.top <= 0.45 * FC;

  // Bending strength at mid-span.
  const dead = own + LOAD.slab + LOAD.extra, wu = 1.25 * dead + 1.75 * LOAD.traffic, d = h - mid;
  const c = (aps * STRAND.ultimate) / (0.85 * FC * 0.7 * bt + (0.28 * aps * STRAND.ultimate) / d), a = 0.7 * c;
  ok &&= a <= tt * 1.2 && aps * STRAND.ultimate * (1 - (0.28 * c) / d) * (d - a / 2) >= moment(wu);

  // Shear: the stirrup spacing that each stretch of the girder needs.
  const dv = Math.max(0.72 * h, 0.9 * d), rise = up * STRAND.area * STRAND.service * ((h - 100 - GIRDER.cover - (up / 2 - 1) * GIRDER.grid) / harp);
  const spacing = STRETCHES.map((from) => {
    const vu = wu * (span / 2 - Math.max(from, dv)) / 0.9;
    if (vu > 0.25 * FC * tw * dv) return 0;
    const need = vu - 0.166 * Math.sqrt(FC) * tw * dv - (from < harp ? rise : 0);
    const s = need > 0 ? (STIRRUP.area * STIRRUP.yield * dv) / need : STIRRUP.max;
    return Math.floor(Math.min(s, STIRRUP.max) / 25) * 25;
  });
  ok &&= spacing.every((s) => s >= STIRRUP.min);

  const loops = STRETCHES.reduce((n, from, i) => n + ((STRETCHES[i + 1] ?? span / 2) - from) / Math.max(spacing[i], 50), 0) * 2;
  const cost = area * span + PRICE.strand * aps * span + PRICE.stirrup * loops * STIRRUP.area * (h + tw);
  return { ok, cost, spacing };
}

const tidy = (raw: Genes) => raw.map((v, i) => (i < 6 ? Math.round(v / 10) * 10 : Math.round(v / 2) * 2));
/** Stirrup spacing in each stretch of the half span. */
export const stirrups = (g: Genes) => check(tidy(g)).spacing;

const HEAVY = [1400, 900, 280, 260, 800, 320, 44, 14];

/** Genes: depth; top flange width and depth; web width; bottom flange width and depth; strands; how many are raised. */
export const girder: Problem = {
  low: [1000, 400, 120, 160, 400, 150, 16, 0],
  high: [1600, 1100, 300, 300, 900, 320, 60, 16],
  start: HEAVY,
  evaluate(raw) {
    const genes = tidy(raw), { ok, cost } = check(genes);
    return { genes, ratio: cost / check(HEAVY).cost, ok };
  },
};

// ---- Building frame: least concrete in the beams and columns of a regular
// concrete frame, 2 x 2 bays, under floor loads and a sideways load.
export const FRAME = { storeys: 6, bays: 2, bay: 6500, height: 3200 };
const FLOOR = 0.0126; // factored floor load, N/mm2
const SIDE = 0.05; // sideways load as a share of the building's weight
const E_CONCRETE = 24800, STRESS = 14, BEAM_K = 3.6, SWAY = 1 / 250;

/** Which third of the building's height a storey is in: 0 low, 1 middle, 2 top. */
export const zone = (storey: number) => Math.floor((storey * 3) / FRAME.storeys);

const frameVolume = (g: Genes) => {
  const n = FRAME.bays + 1, columns = n * n, beamLength = 2 * n * FRAME.bays * FRAME.bay;
  let v = 0;
  for (let s = 0; s < FRAME.storeys; s++) {
    const c = g[zone(s)], d = g[4 + zone(s)];
    v += columns * c * c * FRAME.height + beamLength * g[3] * d;
  }
  return v;
};

const START = [800, 750, 700, 400, 800, 800, 750];

/** Genes: column size low, middle and top; beam width; beam depth low, middle and top. */
export const frame: Problem = {
  low: [300, 300, 300, 250, 350, 350, 350],
  high: [900, 900, 900, 500, 900, 900, 900],
  start: START,
  evaluate(raw) {
    const g = raw.map((v) => Math.round(v / 25) * 25); // sizes that formwork comes in
    const { storeys, bays, bay, height } = FRAME, lines = bays + 1;
    const floorWeight = FLOOR * (bays * bay) ** 2, weight = floorWeight * storeys;
    let ok = g[0] >= g[1] && g[1] >= g[2] && g[3] <= g[2];
    let shear = 0;
    for (let s = storeys - 1; s >= 0 && ok; s--) {
      const c = g[zone(s)], b = g[3], d = g[4 + zone(s)];
      shear += (SIDE * weight * (s + 1) * 2) / (storeys * (storeys + 1)) / lines; // on one line of columns
      const axial = FLOOR * bay * bay * (storeys - s);
      const columnMoment = ((shear / bays) * height) / 2; // portal method, inner column
      const beamMoment = (FLOOR * bay * bay ** 2) / 24 + columnMoment;
      const ic = c ** 4 / 12, ib = (b * d ** 3) / 12;
      const sway = ((shear * height ** 2) / (12 * E_CONCRETE)) * (height / (lines * 0.7 * ic) + bay / (bays * 0.35 * ib));
      ok = axial / c ** 2 + columnMoment / (c ** 3 / 6) <= STRESS && beamMoment / (b * (d - 60) ** 2) <= BEAM_K && sway <= height * SWAY;
    }
    return { genes: g, ratio: frameVolume(g) / frameVolume(START), ok };
  },
};

/** Evolution strategy: keep the best few designs, breed and mutate them, repeat. */
export function optimize({ low, high, start, evaluate }: Problem, random: () => number, generations = 40, size = 36): Generation[] {
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const score = (d: Design) => d.ratio + (d.ok ? 0 : 1);
  let parents: Design[] = [evaluate(start)];
  const out: Generation[] = [];
  let tested = 0;
  for (let g = 0; g < generations; g++) {
    const spread = 0.16 * 0.92 ** g + 0.006;
    const designs = Array.from({ length: size }, () => {
      const a = parents[Math.floor(random() * parents.length)].genes, b = parents[Math.floor(random() * parents.length)].genes;
      return evaluate(a.map((v, i) => Math.min(high[i], Math.max(low[i], (random() < 0.7 ? v : b[i]) + normal() * spread * (high[i] - low[i])))));
    });
    tested += size;
    parents = [...parents, ...designs].sort((p, q) => score(p) - score(q)).slice(0, 7);
    out.push({ designs, best: parents[0], tested });
  }
  return out;
}

/** The best design and two that differ from it most while using almost as little concrete. */
export function alternatives({ low, high }: Problem, run: Generation[], within = 1.1): Design[] {
  const best = run[run.length - 1].best;
  const pool = run.flatMap((g) => g.designs).filter((d) => d.ok && d.ratio <= best.ratio * within);
  const gap = (a: Design, b: Design) => Math.hypot(...a.genes.map((v, i) => (v - b.genes[i]) / (high[i] - low[i])));
  const chosen = [best];
  while (chosen.length < 3 && pool.length) {
    const near = (d: Design) => Math.min(...chosen.map((c) => gap(c, d)));
    chosen.push(pool.reduce((a, b) => (near(b) > near(a) ? b : a)));
  }
  return [best, ...chosen.slice(1).sort((a, b) => a.ratio - b.ratio)];
}
