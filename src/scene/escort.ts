import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { ringMesh } from "./ring";
import type { Scene } from "@babylonjs/core/scene";
import { heading } from "./heading";
import { sillage } from "./sillage";
import { interceptor } from "./combat";
import { arcAt, alongArc } from "../flight/escortRoutes";
import { flare, paint, workshop } from "./parts";
import { escapePod } from "./rescue";
import { busy, capsule, inReach } from "../flight/rescue";
import { threat } from "../flight/ambush";
import { pirate, sign } from "../flight/escort";
import { routePosition, type Courier } from "../flight/convoy";
import type { ShipState } from "../flight/model";

// Hollow optical markers, two static batches, visible only on the detour.
function arcLights(scene: Scene, parent: TransformNode) {
  const lights = workshop(scene, "Balises de l’Aurore");
  const gold = paint(scene, "#ff993c", 2),
    white = paint(scene, "#ffe5b4", 1.6);
  for (let i = 0; i < 13; i++) {
    const z = 138 + i * 125,
      center = arcAt(z),
      orientation = heading(alongArc(z, 1));
    for (const side of [-1, 1]) {
      for (const h of [-1, 1]) {
        const p = center.add(
          new V(side * 61, h * 7, 0).applyRotationQuaternion(orientation),
        );
        const bar = lights.box(gold, p.x, p.y, p.z, 1.2, 14, 1.65);
        bar.rotationQuaternion = heading(alongArc(z, 1), -side * h * 0.42);
      }
      const dot = center.add(
        new V(side * 55, 0, 0).applyRotationQuaternion(orientation),
      );
      lights.box(white, dot.x, dot.y, dot.z, 2.1, 2.1, 5).rotationQuaternion =
        orientation;
    }
  }
  const root = lights.finish();
  root.parent = parent;
  return root;
}

export function squadron(scene: Scene) {
  const root = new TransformNode("Escorte", scene);
  const wing = sillage(scene),
    enemy = interceptor(scene, false);
  wing.root.parent = enemy.root.parent = root;
  wing.root.scaling.setAll(1.38);
  // Reuse the hull, flares and materials between waves. The siege gun
  // charges visibly before firing, while the jammer carries a violet dish.
  const dish = ringMesh(
    "Antenne du brouilleur",
    { diameter: 24, thickness: 0.85, tessellation: 24 },
    scene,
  );
  dish.parent = enemy.root;
  dish.rotation.x = Math.PI / 2;
  dish.position.z = -3;
  dish.material = paint(scene, "#bb70ff", 1.8);
  const charge = flare(scene, "#ffc659", 45, enemy.root);
  charge.position.z = 12;
  const glow = flare(scene, "#63feee", 11, wing.root);
  glow.position.z = -5;
  function beam(color: string, width: number) {
    const line = CreateBox("Tir de convoi", {}, scene);
    line.parent = root;
    line.material = paint(scene, color, 2.4);
    return (enabled: boolean, a: V, b: V) => {
      line.setEnabled(enabled);
      if (!enabled) return;
      const delta = b.subtract(a);
      line.position.copyFrom(V.Center(a, b));
      line.rotationQuaternion = heading(delta);
      line.scaling.set(width, width, delta.length());
    };
  }
  let lights: TransformNode | undefined;
  let pod: ReturnType<typeof escapePod> | undefined;
  const transfer = beam("#88ebff", 0.27);
  const cover = beam("#5dfcd7", 0.38),
    shot = beam("#ffb646", 0.44),
    hostile = beam("#ff3720", 0.7),
    interference = beam("#bd62ff", 0.95),
    siege = beam("#ffba42", 1.65);
  const explosion = new TransformNode("Impact pirate", scene);
  explosion.parent = root;
  const ring = ringMesh(
    "Onde de choc",
    { diameter: 2, thickness: 0.072, tessellation: 30 },
    scene,
  );
  ring.parent = explosion;
  ring.rotation.x = Math.PI / 2;
  const fire = paint(scene, "#ff8818", 2);
  ring.material = fire;
  const hot = flare(scene, "#ffb35a", 5, explosion);
  flare(scene, "#ff8632", 9, explosion, 21);
  return {
    root,
    update(s: ShipState, job: Courier) {
      const raid = job.escort!,
        cargo = routePosition(job);
      const arc = raid.route === "aurore";
      if (arc && !lights) lights = arcLights(scene, root);
      lights?.setEnabled(arc);
      const p = V.FromArray(raid.wing),
        v = V.FromArray(raid.velocity);
      const target =
        raid.hp > 0 ? pirate(job, cargo) : V.FromArray(raid.impact);
      const away = busy(raid);
      const visible = away || raid.rescue?.phase === "appel";
      const beacon = visible ? capsule(job) : cargo;
      if (visible) {
        if (!pod) {
          pod = escapePod(scene);
          pod.root.parent = root;
        }
        pod.update(beacon, job.elapsed);
      }
      pod?.root.setEnabled(visible);
      transfer(away && inReach(p, beacon), p, beacon);
      wing.root.position.copyFrom(p);
      wing.root.rotationQuaternion = heading(
        away
          ? beacon.subtract(p)
          : raid.hp > 0 && raid.order !== "Regrouper"
            ? target.subtract(p)
            : v.lengthSquared() > 1
              ? v
              : new V(0, 0, sign(job)),
        -v.x * 0.005,
      );
      wing.jets.scaling.z = 3 + Math.min(5, v.length() * 0.034);
      const pattern = threat(raid)?.kind;
      const jam = pattern === "jam",
        heavy = pattern === "dive";
      enemy.root.setEnabled(raid.hp > 0);
      enemy.root.scaling.set(
        heavy ? 1.42 : 1,
        heavy ? 1.65 : 1,
        heavy ? 1.25 : 1,
      );
      dish.setEnabled(jam);
      if (jam) dish.scaling.setAll(1 + 0.14 * Math.sin(job.elapsed * 7));
      charge.setEnabled(heavy);
      if (heavy)
        charge.scaling.setAll(0.18 + 0.95 * Math.max(0, 1 - raid.salvo / 1.8));
      enemy.root.position.copyFrom(target);
      enemy.root.rotationQuaternion = heading(
        cargo.subtract(target),
        Math.sin(job.elapsed * 2) * 0.65,
      );
      enemy.shield.setEnabled(raid.flash > 0 || raid.allyFlash > 0);
      enemy.flash.scaling.setAll(raid.salvo < 0.5 ? 1 : 0.25);
      cover(raid.allyFlash > 0, p, target);
      shot(raid.flash > 0, s.pos.add(s.forward.scale(5)), target);
      hostile(raid.hit > 0 && !jam && !heavy, target, cargo);
      interference(
        jam && (raid.hit > 0 || !!raid.deflect),
        target,
        raid.deflect ? p : cargo,
      );
      glow.scaling.setAll(1 + (raid.deflect ?? 0) * 12);
      siege(raid.hit > 0 && heavy, target, cargo);
      explosion.setEnabled(raid.blast > 0);
      if (raid.blast > 0) {
        explosion.position.copyFromFloats(...raid.impact);
        explosion.scaling.setAll(4 + 60 * (0.72 - raid.blast));
        hot.scaling.setAll(raid.blast * 2);
        fire.alpha = raid.blast;
      }
    },
  };
}
