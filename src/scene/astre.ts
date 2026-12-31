import type { Scene } from "@babylonjs/core/scene";
import { exhaust, flare, paint, workshop } from "./parts";
export function astre(s: Scene) {
  const { root, box, tube, hull, finish } = workshop(s, "EX-08");
  const shell = paint(s, "#cfebe8"),
    dark = paint(s, "#192534"),
    gold = paint(s, "#d18a37"),
    glass = paint(s, "#043953", 0.2),
    light = paint(s, "#55ffdf", 2);
  const plumes = [];
  hull(
    dark,
    [-5, 0, 1.3, 0, 0.68],
    [-2, 0, 2.1, 0, 1.1],
    [2, 0, 1.42, 0, 0.94],
    [4, 0, 0.63, 0, 0.45],
  );
  hull(
    shell,
    [-4, 0, 1, 0.65, 0.36],
    [-1, 0, 1.2, 0.92, 0.44],
    [2, 0, 1, 0.7, 0.25],
    [4, 0, 0.65, 0.25, 0.25],
  );
  hull(
    glass,
    [-1.9, 0, 0.46, 1.25, 0.25],
    [-0.35, 0, 0.88, 1.28, 0.55],
    [1.7, 0, 0.92, 1, 0.45],
    [3.3, 0, 0.51, 0.57, 0.07],
  );
  for (const k of [-1, 1]) {
    hull(
      shell,
      [-4, k * 2, 1.3, 0, 0.66],
      [-2, k * 3.1, 2.55, 0, 0.52],
      [1, k * 3.2, 1.92, 0, 0.35],
      [6.8, k * 1.72, 0.38, 0, 0.18],
    );
    hull(
      dark,
      [-3, k * 4.7, 0.53, 0.2, 0.29],
      [0.5, k * 4.7, 0.7, 0.25, 0.28],
      [6.87, k * 1.83, 0.24, 0, 0.24],
    );
    hull(
      gold,
      [-3, k * 4.9, 0.26, 0.45, 0.12],
      [0.5, k * 5, 0.38, 0.43, 0.22],
      [6.48, k * 2, 0.15, 0.15, 0.12],
    );
    tube(dark, k * 2.35, 0, -2.14, 1.83, 5.6, 1.14);
    tube(gold, k * 2.35, 0, -4.5, 1.94, 0.37);
    tube(light, k * 2.35, 0, -4.99, 1.42, 0.09);
    for (let i = 0; i < 6; i++)
      box(dark, k * 2.45, 0.84, -3.9 + i * 0.35, 1.28, 0.13, 0.14);
    box(shell, 3.8 * k, 0.92, -2.3, 0.25, 2.2, 1.8).rotation.z = -0.42 * k;
    box(light, 3.8 * k, 0.7, -3.3, 0.17, 1.38, 0.13).rotation.z = -0.42 * k;
    for (const aspect of [1, 11]) {
      const f = flare(s, "#08ffe8", 4.4, root, aspect);
      f.position.set(k * 2.35, 0, -5.1);
      plumes.push(f);
    }
  }
  finish();
  const jets = exhaust(s, root, [-2.35, 2.35]);
  jets.position.z = -5;
  return { root, plumes, jets };
}
