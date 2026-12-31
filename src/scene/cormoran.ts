import type { Scene } from "@babylonjs/core/scene";
import { exhaust, flare, paint, workshop } from "./parts";

// Armoured haulage tug, two removable container racks and a raised bridge.
export function cormoran(s: Scene) {
  const { root, hull, box, tube, finish } = workshop(s, "CT-03");
  const steel = paint(s, "#54667a"),
    rubber = paint(s, "#142233"),
    shell = paint(s, "#c0c6ce"),
    gold = paint(s, "#ed9a17"),
    glass = paint(s, "#071929"),
    glow = paint(s, "#65f7ff", 1.9),
    tail = paint(s, "#ff6a30", 2);
  hull(
    steel,
    [-5, 0, 1.35, 0, 1.15],
    [-3.4, 0, 1.75, 0, 1.32],
    [3.5, 0, 1.5, 0, 1.18],
    [5.7, 0, 1.25, 0, 0.94],
    [6.1, 0, 1, 0, 0.62],
  );
  hull(
    shell,
    [-4, 0, 1.05, 1, 0.4],
    [1.3, 0, 1.3, 1, 0.65],
    [4.6, 0, 1.26, 0.94, 0.68],
    [5.85, 0, 1, 0.76, 0.44],
  );
  hull(
    glass,
    [1.25, 0, 1.26, 1.45, 0.32],
    [2, 0, 1.33, 1.6, 0.59],
    [3.58, 0, 1.22, 1.54, 0.48],
    [4.65, 0, 1.12, 1.26, 0.19],
  );
  hull(
    gold,
    [0.12, 0, 0.6, 1.5, 0.12],
    [1.82, 0, 1.14, 2.13, 0.14],
    [3.54, 0, 1.18, 2.05, 0.08],
  );
  box(rubber, 0, 0, -5, 2.35, 1.54, 0.24);
  for (let i = 0; i < 6; i++)
    box(steel, 0, -0.55 + i * 0.22, -5.15, 2, 0.09, 0.08);
  for (let i = 0; i < 5; i++)
    box(rubber, 0, 1.5, -3.6 + i * 0.58, 1.65, 0.17, 0.27);
  const plumes = [];
  for (const k of [-1, 1]) {
    const x = k * 2.85;
    hull(
      rubber,
      [-4.92, x, 1.21, 0, 1.25],
      [-3.38, x, 1.52, 0, 1.55],
      [-1.85, x, 1.24, 0, 1.1],
      [4.38, x, 0.99, 0, 0.88],
    );
    box(steel, x, -0.92, 0.88, 2.6, 0.36, 7.23);
    for (const z of [-0.88, 1.24, 3.36]) {
      hull(
        gold,
        [z - 0.93, x, 1.14, 0.28, 1.18],
        [z + 0.93, x, 1.14, 0.28, 1.18],
      );
      box(steel, x + 1.15 * k, 0.25, z, 0.08, 1.38, 1.66);
      for (const d of [-0.78, 0.78]) {
        box(shell, x, 1.48, z + d, 1.9, 0.13, 0.14);
        box(shell, x + 1.17 * k, 0.25, z + d, 0.12, 1.82, 0.14);
      }
      for (let j = 0; j < 4; j++)
        box(rubber, x + 1.2 * k, 0.27, z - 0.51 + j * 0.34, 0.07, 1.12, 0.13);
      box(rubber, x, 1.48, z, 0.92, 0.09, 0.58);
      box(glow, x, 1.54, z, 0.55, 0.04, 0.08);
    }
    hull(
      shell,
      [-4.97, x, 1.18, 0, 1.18],
      [-3.82, x, 1.46, 0, 1.49],
      [-2.25, x, 1.3, 0, 1.23],
    );
    for (const [z, d, len, m] of [
      [-4.95, 2.12, 0.62, rubber],
      [-5.23, 1.92, 0.38, steel],
      [-5.39, 1.75, 0.22, rubber],
      [-5.52, 1.4, 0.15, glow],
    ] as const)
      tube(m, x, 0, z, d, len);
    box(gold, x, 1.45, -3.6, 0.92, 0.17, 1.74);
    box(tail, x + k * 1.14, 0.55, -4.85, 0.29, 0.12, 0.19);
    tube(steel, k * 1.65, -0.42, 4.2, 0.43, 2.12);
    box(glow, k * 0.76, 0.38, 6.12, 0.54, 0.16, 0.13);
    box(shell, k * 1.33, 0.22, -4.99, 0.18, 2, 0.28);
    const p = flare(s, "#30caff", 6, root);
    p.position.set(x, 0, -5.7);
    plumes.push(p);
  }
  finish();
  const jets = exhaust(s, root, [-2.85, 2.85]);
  jets.position.z = -5.66;
  return { root, plumes, jets };
}
