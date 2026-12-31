import type { Scene } from "@babylonjs/core/scene";
import { echoes, type Echo } from "../flight/echo";
import { workshop, paint, flare } from "./parts";
import { ringMesh } from "./ring";

// One survey target is lit at a time. Reuse the same antenna and archive
// geometry throughout the sector, including after switching bearings.
export function surveySite(scene: Scene, archive: boolean) {
  const { root, tube, box, finish } = workshop(
    scene,
    archive ? "Archives de l’Aurore" : "Radiobalise",
  );
  const frame = paint(scene, "#1c324b"),
    plate = paint(scene, "#dce7eb"),
    lamp = paint(scene, "#ffffff", 1.8);
  tube(frame, 0, 0, 0, 5.2, 11);
  for (const k of [-1, 1]) {
    tube(plate, 0, 0, k * 4.8, 5.8, 1);
    tube(lamp, 0, 0, k * 4.1, 5.6, 0.32);
    if (archive) {
      for (let i = -1; i <= 1; i++) {
        box(plate, k * 3, 0, i * 3, 2.6, 5, 2.5);
        box(lamp, k * 4.32, 0, i * 3, 0.16, 3, 0.32);
      }
    } else {
      box(frame, k * 5, 0, 0, 6, 0.6, 0.6);
      for (let i = 0; i < 4; i++) {
        box(frame, k * (6 + i * 1.8), 0, 0, 1.7, 0.45, 6);
        box(lamp, k * (6 + i * 1.8), 0, 0, 0.14, 0.5, 5);
      }
      tube(plate, 0, 0, k * 6, k === 1 ? 2 : 7, 1.5, k === 1 ? 7 : 2);
    }
  }
  finish();
  const orbit = ringMesh(
    "Onde radio",
    { diameter: 19, thickness: 0.18, tessellation: 52 },
    scene,
  );
  orbit.parent = root;
  orbit.material = lamp;
  const glow = flare(scene, archive ? "#cf98ff" : "#ccecff", 38, root);
  let last: Echo | undefined;
  return {
    root,
    update(id: Echo, t: number) {
      if (last !== id) {
        const site = echoes[id];
        root.position.copyFrom(site.pos);
        lamp.diffuseColor.fromHexString(site.color);
        lamp.emissiveColor.copyFrom(lamp.diffuseColor).scaleInPlace(1.8);
        last = id;
      }
      root.rotation.set(0.58, 0.45 * Math.sin(t * 0.4), t * 0.23);
      orbit.rotation.set(t * 0.55, 0.65, t * 0.28);
      glow.scaling.setAll(0.9 + 0.4 * Math.cos(t * 4));
    },
  };
}
