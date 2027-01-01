import type { Scene } from "@babylonjs/core/scene";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { Encounter } from "../flight/combat";
import {
  arrivalDelay,
  mantaId,
  volleyDelay,
  volleyRays,
} from "../flight/manta";
import { heading } from "./heading";
import { workshop, flare, paint } from "./parts";
import { ringMesh } from "./ring";

// Built only on an accepted challenge. Share the five aim lines across volleys.
export function mantaScene(s: Scene) {
  const wing = workshop(s, "Manta");
  const gold = paint(s, "#ffaf31", 1.9),
    slate = paint(s, "#1c2947"),
    titanium = paint(s, "#a4b5c5"),
    glass = paint(s, "#071929");
  wing.hull(
    slate,
    [-14, 0, 2, 0, 2],
    [-5, 0, 7, 0, 4],
    [8, 0, 9, 0, 3],
    [16, 0, 2, 0, 1],
  );
  wing.hull(glass, [1, 0, 5, 2, 1], [8, 0, 4, 3, 2], [13, 0, 1, 2, 0.6]);
  for (const k of [-1, 1]) {
    wing.hull(
      titanium,
      [-17, k * 21, 0.4, 4, 0.4],
      [-6, k * 15, 7, 1, 1],
      [3, k * 11, 9, -1, 2],
      [13, k * 5, 3, 0, 1],
    );
    wing.hull(
      slate,
      [-11, k * 16, 2, 2, 1],
      [0, k * 14, 7, -1, 1.5],
      [8, k * 10, 4, 0, 1],
    );
    wing.hull(
      gold,
      [-15, k * 21, 0.55, 4, 0.38],
      [-3, k * 22, 0.55, 0.6, 0.44],
      [3, k * 20, 0.5, -1, 0.5],
      [12, k * 8, 0.45, 0, 0.6],
    );
    wing.tube(slate, k * 7, -1, -5, 5, 14, 3);
    wing.tube(gold, k * 7, -1, -12, 3.6, 1);
    wing.tube(titanium, k * 5, -1, 9, 2.5, 12);
    wing.tube(gold, k * 5, -1, 15, 1.8, 1);
  }
  const body = wing.finish();
  const light = flare(s, "#ffad34", 50, body);
  light.position.z = 15;
  const amber = paint(s, "#ffad32", 1.3);
  amber.alpha = 0.53;
  amber.disableDepthWrite = true;
  const rays = Array.from({ length: 5 }, () => {
    const line = CreateBox("Visée de Manta", {}, s);
    line.material = amber;
    return line;
  });
  return (f: Encounter | undefined, player: V) => {
    const e = f?.focus;
    const active = e?.id === mantaId;
    body.setEnabled(active);
    const volley = active && f?.volley;
    for (const line of rays) line.setEnabled(!!volley);
    if (!active || !f) return;
    body.position.copyFrom(e.pos);
    const charge = volley ? 1 - (volley.fireAt - f.time) / volleyDelay : 0;
    body.rotationQuaternion = heading(
      (volley ? V.FromArray(volley.aim) : player).subtract(e.pos),
      e.bank,
    );
    light.scaling.setAll(e.flash > 0 ? 1.7 : 0.26 + charge * 0.95);
    if (!volley) return;
    volleyRays(e, volley).forEach((ray, i) => {
      const line = rays[i];
      line.rotationQuaternion = heading(ray);
      line.position.copyFrom(ray).scaleInPlace(465).addInPlace(e.pos);
      const width = 0.22 + 0.32 * charge;
      line.scaling.set(width, width, 930);
    });
  };
}

export function arrivalGate(s: Scene) {
  const gold = paint(s, "#ffaf31", 1.9),
    cyan = paint(s, "#72edff", 2);
  const gate = ringMesh(
    "Sillage de saut",
    { diameter: 68, thickness: 1.5, tessellation: 60 },
    s,
  );
  const aura = flare(s, "#fff6e8", 135, gate);
  return (f: Encounter | undefined, player: V) => {
    const wave = f?.arrival;
    gate.setEnabled(!!wave);
    if (wave) {
      gate.material = f?.nadir ? cyan : gold;
      gate.position.copyFromFloats(wave.point[0], wave.point[1], wave.point[2]);
      gate.rotationQuaternion = heading(player.subtract(gate.position));
      gate.rotate(V.Right(), Math.PI / 2);
      const elapsed = 1 - (wave.at - f!.time) / arrivalDelay;
      gate.scaling.setAll(0.3 + 0.76 * elapsed);
      aura.scaling.setAll(0.6 + 0.24 * Math.cos(12 * elapsed));
    }
  };
}
