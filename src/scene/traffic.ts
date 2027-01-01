import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { localTraffic } from "../flight/traffic";
import type { ShipState } from "../flight/model";
import { paint, workshop } from "./parts";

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
  return (s: ShipState) => {
    const contacts = localTraffic(s);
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
      ship.rotation.y = Math.atan2(contact.vel.x, contact.vel.z);
    });
  };
}
