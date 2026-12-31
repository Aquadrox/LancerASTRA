import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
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
  return (s: ShipState, visible: boolean) => {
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
      a.root.rotationQuaternion =
        raid?.hp && raid.order === "Attaquer"
          ? heading(pirate(job!, routePosition(job!)).subtract(a.root.position))
          : v.lengthSquared() > 4
            ? heading(v)
            : s.q.clone();
      a.jets.scaling.z = 1 + Math.min(7, v.length() * 0.034);
    });
  };
}
