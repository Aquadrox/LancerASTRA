import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { heading } from "./heading";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { civilTraffic } from "../flight/traffic";
import type { ShipState } from "../flight/model";
import { paint, workshop, flare } from "./parts";

// One shared hull, repeated on both circuits. Only the transforms change.
export function orbitalTraffic(scene: Scene, parent: TransformNode) {
  const { root, hull, box, tube, finish } = workshop(scene, "Caboteur");
  const shell = paint(scene, "#b8c9d8"),
    dark = paint(scene, "#28354e"),
    stripe = paint(scene, "#eb8028"),
    glow = paint(scene, "#70ecff", 2.1);
  hull(
    dark,
    [-7, 0, 1.8, 0, 1.6],
    [3, 0, 1.9, 0, 1.8],
    [6.6, 0, 1.35, 0, 1.15],
    [7.2, 0, 1, 0, 0.85],
  );
  hull(
    shell,
    [2, 0, 2.1, 0, 1.95],
    [5, 0, 1.75, 0, 1.75],
    [7, 0, 1.25, 0, 0.95],
  );
  box(dark, 0, 1.45, 5.1, 3, 0.75, 1.65);
  box(glow, 0, 1.45, 5.94, 2.65, 0.22, 0.1);
  for (const d of [-1, 1]) {
    box(dark, 3 * d, 0, -1.7, 3.3, 2.3, 10.5);
    for (const z of [-4.8, -1.7, 1.4]) {
      box(stripe, 3.1 * d, 0.15, z, 3.1, 3.3, 2.9);
      box(shell, 3.1 * d, 1.85, z, 2.65, 0.24, 2.55);
      for (const dz of [-1, 1])
        box(dark, 4.66 * d, 0.1, z + dz, 0.16, 3.35, 0.25);
    }
    box(glow, 4.76 * d, 1.3, 1.4, 0.15, 0.22, 1.22);
    tube(shell, 2.8 * d, 0, -7, 2.4, 2.6);
    tube(dark, 2.8 * d, 0, -8.3, 2, 0.5);
    tube(glow, 2.8 * d, 0, -8.57, 1.42, 0.18);
    tube(glow, 2.8 * d, 0, -10, 0.12, 2.7, 1.09);
  }
  finish();
  root.parent = parent;
  const ships = [root];
  let runner: ReturnType<typeof courier> | undefined;
  return (s: ShipState) => {
    const contacts = civilTraffic(s).filter(
      (c) => !c.noria && V.DistanceSquared(s.pos, c.pos) < 2500 ** 2,
    );
    const rival = contacts.at(-1)?.rival ? contacts.pop() : undefined;
    if (rival) {
      runner ??= courier(scene, parent);
      runner.position.copyFrom(rival.pos);
      runner.rotationQuaternion = heading(rival.vel);
    }
    runner?.setEnabled(!!rival);
    while (ships.length < contacts.length) {
      const copy = new TransformNode("Caboteur", scene);
      copy.parent = parent;
      for (const mesh of root.getChildMeshes()) mesh.clone("Fret", copy);
      ships.push(copy);
    }
    ships.forEach((ship, i) => {
      const contact = contacts[i];
      ship.setEnabled(!!contact);
      if (!contact) return;
      ship.position.copyFrom(contact.pos);
      ship.rotationQuaternion = heading(contact.vel);
    });
  };
}

// The pair of light booms makes the express recognisable on overtaking.
function courier(scene: Scene, parent: TransformNode) {
  const { root, hull, box, tube, finish } = workshop(scene, "Ibis");
  const shell = paint(scene, "#e0edff"),
    glass = paint(scene, "#071929"),
    trim = paint(scene, "#6832ba"),
    light = paint(scene, "#cb84ff", 2.5);
  hull(shell, [-5, 0, 1.7, 0, 1.1], [2, 0, 1.3, 0, 1.2], [9, 0, 0.2, 0, 0.2]);
  hull(
    glass,
    [-2, 0, 1, 1, 0.55],
    [1.7, 0, 0.96, 1.06, 0.8],
    [5, 0, 0.31, 0.43, 0.23],
  );
  for (const d of [-1, 1]) {
    hull(
      trim,
      [-7, 4 * d, 1, 0, 0.3],
      [-3, 2.8 * d, 2.9, 0, 0.62],
      [3, 1.3 * d, 0.9, 0, 0.22],
    );
    tube(shell, d * 4, 0, -4, 1.8, 8);
    tube(light, d * 4, 0, -8.2, 1.46, 0.6);
    box(light, d * 4, 0.92, -3, 0.26, 0.15, 5);
    box(trim, d * 4, 1.44, -6, 0.23, 3, 1.62).rotation.z = -d * 0.41;
    tube(light, d * 4, 0, -13, 0.09, 9, 1.28);
    flare(scene, "#c176ff", 21, root).position.set(d * 4, 0, -9);
  }
  finish().parent = parent;
  return root;
}
