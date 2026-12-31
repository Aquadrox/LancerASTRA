import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { workshop, paint, flare } from "./parts";
import { ringMesh } from "./ring";
import { capsuleCount } from "../flight/pacts";

// Share geometry and materials between the three drifting capsules.
export function polarPods(scene: Scene, anchor: TransformNode) {
  const a = workshop(scene, "Capsule mémoire"),
    shell = paint(scene, "#ff9740", 0.08),
    glass = paint(scene, "#14334a"),
    stripe = paint(scene, "#73ffdf", 2);
  a.tube(shell, 0, 0, 0, 3.8, 6, 3);
  a.tube(glass, 0, 0, 2.9, 3.1, 2, 1.2);
  for (const side of [-1, 1]) {
    a.tube(stripe, 0, 0, side * 2.4, side > 0 ? 3.4 : 4, 0.26);
    a.box(glass, side * 1.92, 0, -1, 0.35, 1.7, 4.7);
  }
  const first = a.finish();
  first.parent = anchor;
  flare(scene, "#55ffcc", 10, first).position.z = 4;
  const pods = Array.from({ length: capsuleCount }, (_, i) =>
    i ? first.clone("Capsule " + (i + 1), anchor)! : first,
  );
  return (time: number, saved: number) => {
    pods.forEach((pod, i) => {
      pod.setEnabled(i >= saved);
      const t = time * 0.19 + (i * Math.PI * 2) / capsuleCount;
      pod.position.set(
        30 * Math.cos(t),
        14 * Math.sin(t * 2),
        30 * Math.sin(t),
      );
      pod.rotation.set(t * 1.35, t * 0.5, t * 0.4);
    });
  };
}

// Both banks fold outwards to expose the emitter during the second phase.
export function iris(scene: Scene, parent: TransformNode) {
  const a = workshop(scene, "Janus"),
    plate = paint(scene, "#27314f"),
    trim = paint(scene, "#f7c377", 0.2),
    ion = paint(scene, "#35eeff", 1.9);
  for (const side of [-1, 1]) {
    a.hull(
      plate,
      [-9, 3, 2, 4 * side, 2],
      [0, 5, 3, 8 * side, 2.4],
      [7, 4, 1.4, 11 * side, 1],
      [10, 2, 0.4, 10 * side, 0.3],
    );
    a.hull(
      trim,
      [-5, 6, 1, 6 * side, 2],
      [2, 7, 1, 9 * side, 1.8],
      [9, 3, 0.5, 10.5 * side, 0.4],
    );
    for (let j = 0; j < 4; j++) {
      a.box(
        ion,
        4 + j * 0.7,
        side * (10.4 - j * 0.8),
        7 - j,
        1.5,
        0.28,
        1.3,
      ).rotation.z = -side * 0.7;
    }
  }
  const right = a.finish();
  right.parent = parent;
  const left = right.clone("Janus · Bâbord", parent)!;
  left.rotation.z = Math.PI;
  const gate = ringMesh(
    "Diaphragme",
    { diameter: 8, thickness: 0.44, tessellation: 48 },
    scene,
  );
  gate.parent = parent;
  gate.material = ion;
  gate.rotation.x = Math.PI / 2;
  gate.position.z = 10;
  const light = flare(scene, "#52dfff", 14, gate);
  return (visible: boolean, elapsed: number, t: number) => {
    right.setEnabled(visible);
    left.setEnabled(visible);
    gate.setEnabled(visible);
    if (!visible) return;
    const u = Math.min(1, Math.max(0, elapsed / 0.48)),
      open = u * u * (3 - 2 * u);
    right.position.x = 1 + 3.2 * open;
    left.position.x = -right.position.x;
    gate.scaling.setAll(0.8 + 0.65 * open);
    light.scaling.setAll(0.5 + 0.6 * open + 0.16 * Math.sin(t * 6));
    ion.emissiveColor.set(0.1 + open * 2.1, 1.7 - 1.45 * open, 2);
  };
}
