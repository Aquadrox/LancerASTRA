import { terminalSigns } from "./terminal";
import type { Scene } from "@babylonjs/core/scene";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { nacreDeckZ, type berthPose } from "../flight/berth";
import { flare, paint, workshop } from "./parts";

// Open loading pier. Coordinates face out from the refinery toward Khepri.
// The bridge and transfer table move independently of the static batches.
export function nacreDeck(s: Scene, parent: TransformNode) {
  const { root, box, tube, finish } = workshop(s, "Nacre • 02");
  root.parent = parent;
  root.position.z = nacreDeckZ;
  root.rotation.y = Math.PI;
  const iron = paint(s, "#202b39"),
    zinc = paint(s, "#647887"),
    oxide = paint(s, "#b84221"),
    brass = paint(s, "#f59b35"),
    ivory = paint(s, "#dadfde"),
    light = paint(s, "#ffb040", 1.65),
    mint = paint(s, "#57f4da", 1.65),
    coal = paint(s, "#0b101c");
  box(iron, 0, -9, 8, 42, 4, 58);
  for (const k of [-1, 1]) {
    // Parallel conveyors with glowing channels and hazard stripes.
    box(coal, 10.6 * k, -6.9, 9, 3, 0.4, 54);
    box(light, 9.5 * k, -6.6, 9, 0.18, 0.13, 54);
    box(zinc, 12 * k, -6.7, 9, 0.5, 0.7, 54);
    for (let j = 0; j < 18; j++) {
      box(
        j % 2 ? brass : iron,
        10.7 * k,
        -6.6,
        -16 + 3 * j,
        1.5,
        0.14,
        2.1,
      ).rotation.y = k * 0.43;
      box(zinc, 5 * k, -6.98, -16 + 3 * j, 7.6, 0.18, 2.87);
    }
    // Pipework and stacked billets along the outside of the loading lane.
    for (let i = 0; i < 3; i++) {
      tube(i === 0 ? oxide : zinc, k * (19 + 1.8 * i), -2.9, 7, 1.5, 56);
      for (let j = 0; j < 6; j++)
        tube(iron, k * (19 + 1.8 * i), -2.9, -15 + j * 9, 1.8, 0.6);
    }
    for (let i = 0; i < 6; i++) {
      const z = -14 + 8.7 * i;
      for (let row = 0; row < (i % 3 === 1 ? 1 : 2); row++) {
        const y = -4.6 + row * 3.5;
        box(
          (row + i) % 3 === 0 ? ivory : oxide,
          16.7 * k,
          y,
          z,
          4.7,
          3.3,
          8.35,
        );
        for (let j = 0; j < 9; j++)
          box(iron, 14.32 * k, y, z - 3.5 + j * 0.88, 0.15, 2.45, 0.24);
        for (const edge of [-1, 1])
          box(zinc, 14.24 * k, y, z + edge * 3.95, 0.34, 3.32, 0.33);
        box(mint, 14.21 * k, y + 1.22, z - 2.65, 0.16, 0.17, 1.45);
      }
    }
    box(iron, 17 * k, 12, 7, 3, 2, 58);
    box(light, 15.44 * k, 11.45, 7, 0.18, 0.16, 57);
    for (const z of [-14, 6, 33]) {
      box(oxide, 17 * k, 3, z, 2.6, 18, 2.5);
      box(coal, 15.6 * k, 6, z, 0.35, 10, 2.1);
      box(light, 15.3 * k, 6, z, 0.25, 8, 0.55);
      box(brass, 17 * k, 9, z - 2.7, 1.65, 9, 1.3).rotation.x = -0.75;
      const glow = flare(s, "#ff7632", 8, root, 4);
      glow.position.set(15 * k, 9, z);
    }
  }
  finish();
  const bridge = workshop(s, "Pont roulant");
  for (const k of [-1, 1]) {
    bridge.box(brass, 0, 14, k * 1.8, 38, 2.7, 1.4);
    bridge.box(iron, 0, 13, k * 2.55, 38, 0.45, 0.3);
    for (let i = 0; i < 18; i++)
      bridge.box(
        coal,
        -16.6 + i * 1.95,
        14.2,
        k * 2.56,
        0.7,
        1.7,
        0.13,
      ).rotation.z = -0.49;
    bridge.box(iron, 17 * k, 14, 0, 4, 3.7, 6);
    bridge.box(mint, 17 * k, 14, 3.1, 3, 0.4, 0.21);
    bridge.box(iron, 12 * k, 11, 0, 1.5, 6, 2);
    bridge.box(light, 12 * k, 8.1, 0, 2.3, 0.4, 3);
  }
  bridge.finish().parent = root;
  const table = workshop(s, "Transfert 02");
  table.box(coal, 0, -1.7, 0, 19, 3, 21);
  for (let i = 0; i < 9; i++)
    table.box(i === 4 ? iron : zinc, 0, -0.22, (i - 4) * 2.24, 18.4, 0.4, 2.18);
  for (const k of [-1, 1]) {
    table.box(oxide, 9 * k, 0, 0, 1.5, 0.68, 21);
    table.box(mint, 8.3 * k, 0.33, 0, 0.23, 0.13, 20.9);
    for (let j = 0; j < 12; j++)
      table.box(
        j % 2 ? light : coal,
        9.12 * k,
        0.37,
        -9.4 + j * 1.71,
        0.96,
        0.1,
        1.4,
      ).rotation.y = k * 0.38;
    for (const end of [-1, 1]) {
      table.box(ivory, 6 * k, 0.04, 8.7 * end, 3, 0.1, 0.4);
      table.box(ivory, 7.3 * k, 0.04, 7.3 * end, 0.4, 0.1, 3);
    }
  }
  table.finish().parent = root;
  for (const mesh of table.root.getChildMeshes()) mesh.receiveShadows = true;
  return {
    identify: terminalSigns(s, root),
    root,
    update(p: ReturnType<typeof berthPose>) {
      bridge.root.position.z = 32 - 23 * p.open - 14 * p.travel;
      table.root.position.set(0, -6.5 + 3.05 * p.lift, 14);
    },
  };
}
