import type { Scene } from "@babylonjs/core/scene";
import { exhaust, flare, paint, workshop } from "./parts";

// Delta-wing bomber. Each engine nacelle carries a bank of six recessed tubes.
export function orage(s: Scene) {
  const { root, hull, tube, box, finish } = workshop(s, "BM-04");
  const graphite = paint(s, "#202532"),
    steel = paint(s, "#576276"),
    ice = paint(s, "#c0d0d6"),
    cherry = paint(s, "#ba3239"),
    glass = paint(s, "#071929"),
    amber = paint(s, "#ff6b25", 2.4),
    core = paint(s, "#88faff", 1.9);
  hull(
    graphite,
    [-4.8, 0, 1.53, 0, 0.81],
    [-3, 0, 2.4, 0, 1.3],
    [1, 0, 1.8, 0, 1.14],
    [5.3, 0, 1.21, 0.2, 0.77],
    [6.75, 0, 0.83, 0.14, 0.4],
  );
  hull(
    ice,
    [-3.72, 0, 1.38, 0.54, 0.42],
    [-2.2, 0, 1.55, 1, 0.54],
    [0.6, 0, 1.22, 1.1, 0.3],
    [4, 0, 1, 0.81, 0.3],
    [6.54, 0, 0.82, 0.39, 0.2],
  );
  hull(
    glass,
    [0.32, 0, 1.1, 1.14, 0.33],
    [1.8, 0, 1.03, 1.23, 0.7],
    [3.58, 0, 0.84, 1, 0.33],
    [4.4, 0, 0.71, 0.74, 0.15],
  );
  hull(
    cherry,
    [-4.7, 0, 0.31, 0.83, 0.08],
    [-2.1, 0, 0.42, 1.58, 0.1],
    [0.4, 0, 0.31, 1.48, 0.08],
  );
  box(steel, 0, -0.31, -4.78, 2.64, 0.8, 0.29);
  for (let i = 0; i < 9; i++)
    box(
      i % 2 ? graphite : amber,
      (i - 4) * 0.26,
      -0.3,
      -4.97,
      0.105,
      0.48,
      0.12,
    );
  const plumes = [];
  for (const k of [-1, 1]) {
    const x = k * 2.7;
    hull(
      steel,
      [-4.3, k * 3.4, 2.48, -0.1, 0.25],
      [-3.6, k * 3.5, 2.85, 0, 0.41],
      [-0.8, k * 2.88, 2.3, 0.16, 0.51],
      [3.7, k * 1.53, 0.81, 0.08, 0.28],
    );
    hull(
      cherry,
      [-4.37, k * 5.5, 0.75, 0, 0.28],
      [-3.63, k * 5.53, 0.93, 0.01, 0.46],
      [-1.88, k * 4.73, 0.46, 0.24, 0.31],
      [0.05, k * 3.71, 0.3, 0.2, 0.19],
    );
    hull(
      ice,
      [-4.52, x, 1.18, 0.06, 0.96],
      [-2.3, x, 1.25, 0, 1.31],
      [1.74, x, 1.24, 0, 1.32],
      [2.65, x, 1.07, 0, 1.09],
    );
    box(graphite, x, 0.05, 2.68, 1.98, 1.94, 0.39);
    for (const a of [-1, 1])
      for (const b of [-1, 0, 1]) {
        tube(steel, x + 0.42 * a, 0.08 + b * 0.62, 2.88, 0.59, 0.22);
        tube(graphite, x + 0.42 * a, 0.08 + b * 0.62, 3.01, 0.46, 0.13);
        tube(cherry, x + 0.42 * a, 0.08 + b * 0.62, 3.1, 0.31, 0.15, 0.07);
      }
    for (const [z, d, m] of [
      [-4.1, 2.26, graphite],
      [-4.51, 2.1, steel],
      [-4.76, 1.87, graphite],
      [-4.94, 1.55, core],
      [-5, 1.25, steel],
      [-5.08, 0.94, core],
    ] as const)
      tube(m, x, 0, z, d, 0.34);
    hull(
      cherry,
      [-4.12, x, 0.36, 0.91, 0.14],
      [-1.98, x, 0.45, 1.3, 0.15],
      [1.5, x, 0.39, 1.32, 0.14],
      [2.52, x, 0.41, 1.11, 0.1],
    );
    hull(
      graphite,
      [-4.36, k * 3.79, 0.11, 1.76, 0.39],
      [-3.42, k * 3.72, 0.24, 1.37, 1.18],
      [-1.75, k * 3.54, 0.18, 0.76, 0.53],
      [-0.91, k * 3.4, 0.09, 0.55, 0.11],
    );
    hull(
      cherry,
      [-4.34, k * 3.79, 0.13, 2.09, 0.11],
      [-3.42, k * 3.72, 0.26, 2.53, 0.1],
      [-1.8, k * 3.54, 0.14, 1.28, 0.11],
    );
    for (let j = 0; j < 7; j++) {
      box(graphite, x + k * 0.65, 1.02, -2.8 + j * 0.59, 0.31, 0.46, 0.24);
      box(steel, k * 4.28, 0.33, -3.95 + j * 0.36, 0.56, 0.11, 0.21);
    }
    tube(graphite, k * 1.33, -0.46, 4.4, 0.46, 3.8, 0.34);
    tube(steel, k * 1.33, -0.46, 6.37, 0.3, 0.64);
    box(amber, k * 5.34, 0.08, -4.4, 1.32, 0.14, 0.2);
    box(core, k * 1.13, 0.37, 5.04, 0.1, 0.13, 1.13);
    const p = flare(s, "#36beff", 6.4, root);
    p.position.set(x, 0, -5.34);
    plumes.push(p);
  }
  finish();
  const jets = exhaust(s, root, [-2.7, 2.7]);
  jets.position.z = -5.32;
  return { root, plumes, jets };
}
