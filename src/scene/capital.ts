import type { Scene } from "@babylonjs/core/scene";
import { exhaust, flare, paint, workshop } from "./parts";

// Armoured frigate. Split bow, raised command bridge, double broadside batteries.
export function rempart(s: Scene) {
  const { root, hull, box, tube, finish } = workshop(s, "FR-05");
  const plate = paint(s, "#546f86"),
    edge = paint(s, "#afd0d9"),
    graphite = paint(s, "#192534"),
    bronze = paint(s, "#d98330"),
    glass = paint(s, "#071929"),
    glow = paint(s, "#7aedff", 2.4),
    amber = paint(s, "#ff9234", 2);
  hull(
    graphite,
    [-6.3, 0, 2.1, 0, 1.22],
    [-4.7, 0, 3.8, 0, 1.6],
    [2, 0, 3.1, 0, 1.55],
    [6.2, 0, 2.45, 0, 1.03],
    [7.3, 0, 1.9, 0, 0.92],
  );
  hull(
    plate,
    [-5, 0, 1.72, 0.94, 0.86],
    [-3.4, 0, 2, 1.14, 1.1],
    [0.1, 0, 1.65, 1.33, 0.68],
    [4.4, 0, 1.22, 1.05, 0.34],
    [7.48, 0, 1.06, 0.73, 0.23],
  );
  hull(
    glass,
    [-3, 0, 1.52, 2.04, 0.42],
    [-2, 0, 1.67, 2.3, 0.52],
    [-0.3, 0, 1.5, 2.1, 0.37],
    [0.5, 0, 1.02, 1.74, 0.22],
  );
  hull(
    edge,
    [-3.4, 0, 1.45, 2.49, 0.22],
    [-2, 0, 1.87, 2.85, 0.21],
    [-0.18, 0, 1.57, 2.51, 0.14],
    [0.27, 0, 1.22, 2.27, 0.09],
  );
  box(bronze, 0, 1.59, 2, 0.48, 0.21, 4.7);
  for (let n = 0; n < 6; n++)
    box(graphite, 0, 1.72 - 0.105 * n, 1.14 + n * 0.7, 1.35, 0.13, 0.29);
  const plumes = [];
  for (const k of [-1, 1]) {
    const x = k * 2.7;
    // Inset hangar lights between overlapping armour belts.
    hull(
      plate,
      [-5.65, x, 1.14, 0, 1.27],
      [-3.4, k * 3.1, 1.65, 0, 1.62],
      [0.35, k * 3.22, 1.46, 0, 1.4],
      [5, k * 2.32, 1, 0, 1.17],
      [7.95, k * 1.86, 0.75, 0, 0.91],
    );
    hull(
      edge,
      [-0.5, k * 3.14, 1.25, 1.2, 0.27],
      [0.78, k * 3, 1.38, 1.3, 0.37],
      [5.8, k * 2.14, 0.91, 0.96, 0.32],
      [7.98, k * 1.88, 0.75, 0.73, 0.26],
    );
    hull(
      bronze,
      [-0.3, k * 3.29, 0.34, 1.53, 0.1],
      [0.86, k * 3.12, 0.34, 1.68, 0.09],
      [5.6, k * 2.32, 0.27, 1.31, 0.1],
      [7.99, k * 2, 0.24, 1, 0.085],
    );
    for (let i = 0; i < 5; i++) {
      const z = -4.6 + i * 0.95;
      box(graphite, k * (3.92 + i * 0.12), 0, z, 0.47, 1.54, 0.81);
      box(amber, k * (4.17 + i * 0.12), 0.3, z, 0.075, 0.19, 0.54);
      box(edge, k * 3, 1.53, z, 1.7, 0.3, 0.67).rotation.z = k * -0.2;
      box(graphite, k * 0.87, 1.55, 5.75 - i * 0.58, 0.22, 0.11, 0.34);
    }
    for (const z of [-3.6, -1.23]) {
      box(graphite, k * 4.74, 0.11, z, 1.55, 1.56, 1.88);
      box(plate, k * 4.84, 0.62, z, 1.43, 1.08, 1.6);
      box(bronze, k * 4.84, 1.18, z, 0.83, 0.09, 1.29);
      for (const h of [-1, 1])
        tube(edge, k * (4.88 + 0.34 * h), 0.67, z + 1.23, 0.31, 1.49, 0.22);
    }
    for (let i = 0; i < 5; i++)
      box(glow, k * (0.22 + i * 0.29), 2.37, -0.63, 0.19, 0.08, 0.23);
    box(graphite, k * 0.94, 2.96, -2.61, 0.12, 1.37, 0.19);
    box(amber, k * 0.94, 3.66, -2.61, 0.13, 0.12, 0.19);
    for (const [z, d, m] of [
      [-5.9, 2.51, graphite],
      [-6.13, 2.24, bronze],
      [-6.36, 2, edge],
      [-6.57, 1.79, graphite],
      [-6.76, 1.49, glow],
    ] as const)
      tube(m, x, 0, z, d, 0.32);
    tube(graphite, k * 0.84, -0.35, 7, 0.82, 2.6, 0.69);
    tube(edge, k * 0.84, -0.35, 8.35, 0.59, 0.56);
    box(glow, k * 1.89, 0, 8.02, 0.81, 0.19, 0.09);
    const p = flare(s, "#42dfff", 7, root);
    p.position.set(x, 0, -6.98);
    plumes.push(p);
  }
  for (let i = 0; i < 7; i++)
    box(i % 2 ? amber : plate, 0, 0.9 - i * 0.31, -6.34, 2.95, 0.16, 0.29);
  finish();
  const jets = exhaust(s, root, [-2.7, 2.7]);
  jets.position.z = -6.93;
  return { root, plumes, jets };
}

// Drone tender. Twin open launch rails split away from a narrow central spine.
export function alcyon(s: Scene) {
  const { root, hull, box, tube, finish } = workshop(s, "PD-06");
  const porcelain = paint(s, "#c4d2e3"),
    dark = paint(s, "#182034"),
    violet = paint(s, "#7145ba"),
    silver = paint(s, "#778caa"),
    glass = paint(s, "#071929"),
    cyan = paint(s, "#51ffdf", 2.4),
    light = paint(s, "#bc85ff", 2);
  hull(
    dark,
    [-5.7, 0, 1.3, 0, 1.07],
    [-3, 0, 2.1, 0.03, 1.29],
    [1, 0, 1.68, 0.08, 1.08],
    [5.71, 0, 0.74, 0.3, 0.6],
    [6.8, 0, 0.29, 0.2, 0.29],
  );
  hull(
    porcelain,
    [-4.81, 0, 0.92, 1, 0.37],
    [-2.5, 0, 1.72, 1.15, 0.52],
    [1.2, 0, 1.5, 0.87, 0.61],
    [5.73, 0, 0.74, 0.51, 0.51],
    [6.8, 0, 0.29, 0.34, 0.23],
  );
  hull(
    glass,
    [0.28, 0, 1.12, 1.38, 0.29],
    [1.53, 0, 1.18, 1.48, 0.65],
    [3.6, 0, 0.82, 1.21, 0.39],
    [4.9, 0, 0.42, 0.76, 0.14],
  );
  for (let n = 0; n < 6; n++)
    box(violet, 0, 1.44 + n * 0.05, -4.32 + n * 0.69, 1.15, 0.25, 0.38);
  const plumes = [];
  for (const k of [-1, 1]) {
    const x = k * 4.42;
    hull(
      silver,
      [-5.01, k * 2.78, 1.96, 0, 0.32],
      [-3.27, k * 3.53, 2.07, 0, 0.61],
      [-1.53, k * 2.58, 2.73, 0, 0.42],
      [0.7, k * 1.83, 0.55, 0, 0.23],
    );
    hull(
      violet,
      [-4.53, k * 3.04, 1.46, 0.65, 0.14],
      [-3.38, k * 3.26, 1.53, 0.8, 0.2],
      [-1.43, k * 2.01, 0.71, 0.81, 0.14],
    );
    // Recessed launch deck with runway markings.
    hull(
      dark,
      [-4.88, x, 1, 0, 0.86],
      [-2, x, 1.36, -0.23, 1.17],
      [3, x, 1.29, -0.51, 0.57],
      [5.3, x, 0.92, -0.31, 0.31],
    );
    box(dark, x, -0.15, 1.02, 1.76, 0.29, 8.4);
    for (const h of [-1, 1]) {
      const u = x + h * 0.97;
      hull(
        porcelain,
        [-4.4, u, 0.27, 0.12, 0.75],
        [-2.58, u, 0.48, 0.17, 1.22],
        [0.9, u, 0.34, 0.21, 0.56],
        [5.57, u, 0.22, 0.08, 0.36],
      );
      hull(
        violet,
        [-3.78, u, 0.23, 0.87, 0.09],
        [-2.6, u, 0.36, 1.41, 0.13],
        [1.36, u, 0.24, 0.68, 0.08],
        [5.61, u, 0.16, 0.39, 0.11],
      );
      box(cyan, x + h * 0.52, 0.06, 1.32, 0.095, 0.07, 7.63);
      box(light, u, 0.07, 5.59, 0.19, 0.21, 0.1);
    }
    for (let j = 0; j < 8; j++)
      box(j % 3 ? silver : cyan, x, 0.032, 0.15 + j * 0.61, 0.38, 0.07, 0.17);
    box(dark, x, 0.61, -1.49, 1.33, 1.27, 0.37);
    box(cyan, x, 0.95, -1.25, 1.12, 0.15, 0.09);
    hull(
      violet,
      [-4.6, k * 5.2, 0.14, 1.42, 0.84],
      [-3.54, k * 5.26, 0.24, 1.57, 1.46],
      [-1.8, k * 5.4, 0.15, 1.28, 0.4],
      [-0.8, k * 5.44, 0.07, 0.77, 0.13],
    );
    for (const [z, d, m] of [
      [-4.9, 1.94, dark],
      [-5.16, 1.77, silver],
      [-5.31, 1.58, violet],
      [-5.45, 1.31, light],
    ] as const)
      tube(m, x, 0, z, d, 0.25);
    for (let j = 0; j < 4; j++)
      box(cyan, k * 1.49, 0.4, -2 + j * 0.64, 0.21, 0.17, 0.33);
    const p = flare(s, "#be94ff", 6, root);
    p.position.set(x, 0, -5.7);
    plumes.push(p);
  }
  tube(silver, 0, 0, -5.61, 1.97, 0.41);
  tube(dark, 0, 0, -5.87, 1.68, 0.21);
  tube(cyan, 0, 0, -6, 1.11, 0.22);
  finish();
  const jets = exhaust(s, root, [-4.42, 0, 4.42]);
  jets.position.z = -5.77;
  return { root, plumes, jets };
}
