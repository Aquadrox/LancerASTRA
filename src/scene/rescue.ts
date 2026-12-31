import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { workshop, paint, flare } from "./parts";
import { ringMesh } from "./ring";

// The capsule is built only on the first distress call, with a shared mesh per finish.
export function escapePod(scene: Scene) {
  const { root, box, tube, part, finish } = workshop(
    scene,
    "Capsule de secours",
  );
  const enamel = paint(scene, "#d9dece"),
    frame = paint(scene, "#263347"),
    orange = paint(scene, "#ff5816"),
    lamp = paint(scene, "#ffb137", 2.5);
  tube(frame, 0, 0, 0, 5.8, 9);
  tube(enamel, 0, 0, 0, 6.1, 6.4);
  tube(frame, 0, 0, 5, 5, 2.4, 2);
  for (const sign of [-1, 1]) {
    tube(orange, 0, 0, 3.2 * sign, 6.65, 1.2);
    tube(lamp, 0, 0, 4 * sign, 5.96, 0.24);
    box(frame, sign * 3.2, 0, 0, 0.6, 1.5, 8.4);
    box(enamel, sign * 4, 0, -3, 1.5, 0.5, 3);
    box(lamp, sign * 4.7, 0, -3, 0.25, 0.65, 1.8);
  }
  for (const [x, y] of [
    [0.62, 3],
    [3, 0.62],
  ])
    box(orange, 0, 3, 0, x, 0.22, y);
  finish();
  const pulse = flare(scene, "#ffa542", 24, root);
  const halo = ringMesh(
    "Signal de détresse",
    { diameter: 12, thickness: 0.24, tessellation: 36 },
    scene,
  );
  halo.parent = root;
  halo.rotation.x = Math.PI / 2;
  const glow = paint(scene, "#ffad54", 2);
  glow.disableDepthWrite = true;
  halo.material = glow;
  return {
    root,
    update(pos: V, t: number) {
      root.position.copyFrom(pos);
      root.rotation.set(0.32, 0.12 * Math.sin(t), t * 0.3);
      const phase = t % 1;
      pulse.scaling.setAll(0.65 + 0.6 * Math.cos(t * 2 * Math.PI));
      halo.scaling.setAll(1 + phase * 2);
      glow.alpha = 1 - phase;
    },
  };
}
