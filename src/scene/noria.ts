import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { noria, noriaIndex, type Network } from "../flight/atlas";
import type { ShipState } from "../flight/model";
import { outerTraffic } from "../flight/traffic";
import { cormoran } from "./cormoran";
import { heading } from "./heading";
import { flare } from "./parts";

const exit = new V(-1, 0.45, 0.22).normalize();
function tug(scene: Scene, parent: TransformNode) {
  const { root, plumes, jets } = cormoran(scene);
  root.parent = parent;
  root.scaling.setAll(1.55);

  const beacons = [-1, 1].map((side) => {
    const light = flare(scene, "#ff8e30", 5, root);
    light.position.set(side * 3.8, 1.7, 1.2);
    return light;
  });
  const sparks = Array.from({ length: 8 }, () =>
    flare(scene, "#59ffdf", 2.6, parent),
  );
  return { root, plumes, jets, beacons, sparks };
}

export function noriaScene(scene: Scene, parent: TransformNode) {
  let ship: ReturnType<typeof tug> | undefined;
  return (s: ShipState, n: Network | undefined, reduced: boolean) => {
    const saved = n?.noria === "saved";
    const elapsed = s.time - (s.noriaDeparture ?? -Infinity);
    const patrol =
      saved && s.noriaInService
        ? outerTraffic(s).find((c) => c.noria)
        : undefined;
    const visible =
      (patrol || !saved || elapsed < 6) &&
      V.DistanceSquared(s.pos, patrol?.pos ?? noria.pos) < 1500 ** 2;
    if (!visible && !ship?.root.isEnabled(false)) return;
    ship ??= tug(scene, parent);
    const { root, jets, plumes, beacons, sparks } = ship;
    const linking =
      visible &&
      !saved &&
      s.nav?.index === noriaIndex &&
      s.nav.linkStarted !== undefined;
    root.setEnabled(visible);
    sparks.forEach((spark, i) => {
      spark.setEnabled(linking);
      if (linking) {
        const step = reduced ? 0.5 : (s.time * 3) % 1;
        V.LerpToRef(
          s.pos,
          noria.pos,
          (i + step) / sparks.length,
          spark.position,
        );
        spark.position.y += 2.6;
      }
    });
    if (!visible) return;
    root.rotationQuaternion = patrol
      ? heading(patrol.vel)
      : heading(exit, 0.24);
    root.position.copyFrom(patrol?.pos ?? noria.pos);
    if (saved && !patrol)
      root.position.addInPlace(exit.scale(16 * elapsed * elapsed));
    jets.setEnabled(saved);
    for (const light of plumes) light.setEnabled(saved);
    for (const light of beacons) {
      light.setEnabled(!saved && !linking);
      light.scaling.setAll(reduced ? 1 : 1 + 0.4 * Math.sin(s.time * 5));
    }
  };
}
