import {
  Quaternion as Q,
  Vector3 as V,
} from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import type { ShipState } from "../flight/model";
import { heading } from "./heading";
import { vanguard } from "./parts";
import { cormoran } from "./cormoran";
import { sillage } from "./sillage";
import { pirate } from "../flight/escort";
import { routePosition } from "../flight/convoy";
export function wingModels(scene: Scene) {
  const models = [sillage, vanguard, cormoran];
  const ships: ReturnType<typeof sillage>[] = [];
  let previous: ShipState["group"];
  return (s: ShipState, visible: boolean, dt: number) => {
    const members = visible ? s.group?.members : undefined;
    const job = s.courier,
      raid = job?.escort;
    const count = Math.min(members?.length ?? 0, raid ? 2 : 3);
    while (ships.length < count) ships.push(models[ships.length](scene));
    ships.forEach((a, i) => {
      a.root.setEnabled(i < count);
      if (i >= count) return;
      const w = members![i];
      a.root.position.copyFrom(V.FromArray(w.p));
      const v = V.FromArray(w.v);
      const berthed = i < (s.group?.berth?.count ?? 0);
      const target =
        raid?.hp && raid.order === "Attaquer"
          ? heading(pirate(job!, routePosition(job!)).subtract(a.root.position))
          : berthed
            ? heading(s.target.pos.subtract(a.root.position))
            : v.lengthSquared() > 4
              ? heading(v)
              : s.q;
      // Smooth steering in real time, resetting orientation after a jump.
      const q = a.root.rotationQuaternion;
      if (q && previous === s.group && !raid)
        Q.SlerpToRef(q, target, 1 - Math.exp(-dt * 9), q);
      else a.root.rotationQuaternion = target.clone();
      a.jets.scaling.z = berthed ? 0.08 : 1 + Math.min(7, v.length() * 0.034);
    });
    previous = visible ? s.group : undefined;
  };
}
