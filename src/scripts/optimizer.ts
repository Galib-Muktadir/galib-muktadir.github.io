// Two small, real optimizations that run in the browser with the same search.
// Both are teaching examples built on hand-calculation formulas, not design tools.

export type Genes = number[];
export interface Design { genes: Genes; ratio: number; ok: boolean }
export interface Generation { designs: Design[]; best: Design; tested: number }
export interface Problem { low: Genes; high: Genes; start: Genes; evaluate: (genes: Genes) => Design }

// ---- Bridge beam: least concrete for the bending resistance (elastic section
// modulus) of a solid rectangular beam of the same depth. Millimetres.
export const SOLID = { b: 400, h: 1200 };
const TARGET = (SOLID.b * SOLID.h ** 2) / 6;

/** Genes: top flange width and thickness, web thickness, bottom flange width and thickness. */
export const beam: Problem = {
  low: [200, 120, 160, 200, 120],
  high: [800, 400, 400, 800, 400],
  start: [620, 330, 360, 620, 330],
  evaluate(genes) {
    const [bt, tt, tw, bb, tb] = genes;
    const hw = Math.max(0, SOLID.h - tt - tb);
    const parts = [[bt, tt, SOLID.h - tt / 2], [tw, hw, tb + hw / 2], [bb, tb, tb / 2]];
    const area = parts.reduce((s, [b, h]) => s + b * h, 0);
    const y = parts.reduce((s, [b, h, c]) => s + b * h * c, 0) / area;
    const inertia = parts.reduce((s, [b, h, c]) => s + (b * h ** 3) / 12 + b * h * (c - y) ** 2, 0);
    const modulus = inertia / Math.max(y, SOLID.h - y);
    return { genes, ratio: area / (SOLID.b * SOLID.h), ok: modulus >= TARGET * 0.9999 && bt >= tw && bb >= tw };
  },
};

// ---- Building frame: least concrete in the beams and columns of a regular
// concrete frame, 3 x 3 bays, under floor loads and a sideways load.
export const FRAME = { storeys: 9, bays: 3, bay: 6000, height: 3200 };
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

const START = [850, 800, 750, 450, 800, 800, 750];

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
