import type { Scene } from "@babylonjs/core/scene";
import { workshop, paint, flare } from "./parts";
import { ringMesh } from "./ring";
import { heading } from "./heading";
import type { Enemy } from "../flight/combat";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";

// A reusable revolving target with an illuminated hit surface.
export function rangeTarget(scene: Scene) {
  const a = workshop(scene, "Balise d’entraînement"),
    shell = paint(scene, "#263d56"),
    rim = paint(scene, "#8ab9ce", 0.3),
    glow = paint(scene, "#5efaff", 1.8);
  a.tube(shell, 0, 0, 0, 13, 8, 9);
  a.tube(glow, 0, 0, 4, 6, 1);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      x = Math.cos(angle),
      y = Math.sin(angle);
    a.box(rim, x * 9, y * 9, 0, 10, 3.8, 4).rotation.z = angle;
    a.box(shell, x * 13, y * 13, 0, 4, 11, 5).rotation.z = angle;
    a.box(glow, x * 13, y * 13, 3, 1.5, 9, 1).rotation.z = angle;
  }
  for (const diameter of [17, 29]) {
    const ring = ringMesh(
      "Mire",
      { diameter, thickness: 0.6, tessellation: 48 },
      scene,
    );
    ring.rotation.x = Math.PI / 2;
    a.part(ring, glow, 0, 0, 3.5);
  }
  const body = a.finish(),
    light = flare(scene, "#4affff", 34, body);
  light.position.z = 5;
  return (target: Enemy | undefined, pos: Vector3, time: number) => {
    body.setEnabled(!!target);
    if (!target) return;
    body.position.copyFrom(target.pos);
    body.rotationQuaternion = heading(pos.subtract(target.pos), time * 0.6);
    glow.emissiveColor.set(target.flash ? 2.7 : 0.14, 1.9, 2);
    light.scaling.setAll(target.flash ? 1.65 : 0.65);
  };
}
