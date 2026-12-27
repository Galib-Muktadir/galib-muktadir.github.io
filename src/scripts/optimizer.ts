// A small, real optimization that runs in the browser: find the beam section with
// the least concrete that matches the bending resistance (elastic section modulus)
// of a solid rectangular beam of the same depth. Units: millimetres.
export const SOLID = { b: 400, h: 1200 };
const TARGET = (SOLID.b * SOLID.h ** 2) / 6;
const SOLID_AREA = SOLID.b * SOLID.h;

// top flange width and thickness, web thickness, bottom flange width and thickness
export type Genes = [number, number, number, number, number];
const LOW: Genes = [200, 120, 160, 200, 120];
const HIGH: Genes = [800, 400, 400, 800, 400];

export interface Design { genes: Genes; area: number; ratio: number; ok: boolean }
export interface Generation { designs: Design[]; best: Design; tested: number }

export function evaluate(genes: Genes): Design {
  const [bt, tt, tw, bb, tb] = genes;
  const hw = Math.max(0, SOLID.h - tt - tb);
  const parts = [[bt, tt, SOLID.h - tt / 2], [tw, hw, tb + hw / 2], [bb, tb, tb / 2]];
  const area = parts.reduce((s, [b, h]) => s + b * h, 0);
  const y = parts.reduce((s, [b, h, c]) => s + b * h * c, 0) / area;
  const inertia = parts.reduce((s, [b, h, c]) => s + (b * h ** 3) / 12 + b * h * (c - y) ** 2, 0);
  const modulus = inertia / Math.max(y, SOLID.h - y);
  return { genes, area, ratio: area / SOLID_AREA, ok: modulus >= TARGET * 0.9999 && bt >= tw && bb >= tw };
}

/** Evolution strategy: keep the best few designs, breed and mutate them, repeat. */
export function optimize(random: () => number, generations = 40, size = 36): Generation[] {
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const score = (d: Design) => d.area + (d.ok ? 0 : SOLID_AREA);
  let parents: Design[] = [evaluate([620, 330, 360, 620, 330])];
  const out: Generation[] = [];
  let tested = 0;
  for (let g = 0; g < generations; g++) {
    const spread = 0.16 * 0.92 ** g + 0.006;
    const designs = Array.from({ length: size }, () => {
      const a = parents[Math.floor(random() * parents.length)].genes, b = parents[Math.floor(random() * parents.length)].genes;
      return evaluate(a.map((v, i) => Math.min(HIGH[i], Math.max(LOW[i], (random() < 0.7 ? v : b[i]) + normal() * spread * (HIGH[i] - LOW[i])))) as Genes);
    });
    tested += size;
    parents = [...parents, ...designs].sort((p, q) => score(p) - score(q)).slice(0, 7);
    out.push({ designs, best: parents[0], tested });
  }
  return out;
}
