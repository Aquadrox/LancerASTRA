import { expect, it } from "vitest";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { ShipState, newInput } from "../src/flight/model";
import {
  bearing,
  screenPoint,
  solution,
  intercept,
  pointerAim,
} from "../src/flight/aim";
import { guns } from "../src/flight/combat";

it("mesure les angles dans les axes du Vanguard, même en roulis", () => {
  const s = new ShipState(true),
    e = s.fight!.focus!;
  s.q = Q.RotationYawPitchRoll(0.9, -0.35, 1.3);
  for (const [x, y, z, angle, label] of [
    [0, 0, 45, 0, "Devant"],
    [0, 55, 0, 90, "Haut"],
    [-30, 0, 0, 90, "Gauche"],
    [20, 0, -20, 135, "Arrière droite"],
    [0, 0, -100, 180, "Derrière"],
  ] as const) {
    e.pos = s.pos.add(new V(x, y, z).applyRotationQuaternion(s.q));
    expect(bearing(s, e)).toMatchObject({ degrees: angle, label });
  }
});
it("écarte la cible entre le pilote et sa caméra quand elle vient de passer derrière lui", () => {
  const s = new ShipState(true),
    e = s.fight!.focus!,
    i = newInput();
  e.pos = s.pos.add(new V(0, 4.4, -9));
  expect(screenPoint(s, e.pos, 16 / 9).depth).toBeGreaterThan(0);
  expect(solution(s, i, [e], 940).match).toBeUndefined();
  expect(bearing(s, e).degrees).toBeGreaterThan(150);
});
it("projette le centre de la cible proche à la même position que le tir manuel", () => {
  const s = new ShipState(true),
    e = s.fight!.focus!,
    i = newInput();
  e.pos = s.pos.add(new V(-17, 11, 45));
  const p = screenPoint(s, e.pos, 16 / 9);
  i.aimX = (p.x * Math.tan(s.fov / 2) * 16) / 9;
  i.aimY = p.y * Math.tan(s.fov / 2);
  expect(solution(s, i, [e], 940).match).toBe(e);
  i.keys.add("assist");
  e.pos = s.pos.add(new V(-75, 0, 45));
  expect(solution(s, i, [e], 940).match).toBeUndefined();
});
it("compense la vitesse transversale pour le laser et le canon", () => {
  const s = new ShipState(true),
    e = s.fight!.focus!;
  e.vel.set(68, -18, 42);
  for (const gun of guns) {
    const point = intercept(s.pos, e, gun.speed);
    const t = V.Distance(s.pos, point) / gun.speed;
    expect(V.Distance(e.pos.add(e.vel.scale(t)), point)).toBeLessThan(0.0001);
  }
});

it("garde les deux arcs visibles aux bords en accélération", () => {
  for (const fov of [1.03, 1.22]) {
    const scale = Math.tan(fov / 2);
    const { aimX, aimY } = pointerAim(-1, 1, 800, 500, fov);
    expect(400 + (aimX * 250) / scale).toBeGreaterThanOrEqual(83);
    expect(250 - (aimY * 250) / scale).toBeGreaterThanOrEqual(83);
    expect(pointerAim(0.2, 0, 800, 500, fov).aimX).toBeCloseTo(0.32 * scale);
  }
});

it("projette les repères avec la même orientation interpolée que la caméra en virage", () => {
  const s = new ShipState(true);
  const pose = { pos: s.pos.clone(), q: Q.RotationYawPitchRoll(0.55, 0, 0) };
  const p = pose.pos.add(new V(0, 4.4, 100).applyRotationQuaternion(pose.q));
  const screen = screenPoint(s, p, 16 / 9, pose);
  expect(screen.x).toBeCloseTo(0);
  expect(screen.y).toBeCloseTo(0);
  expect(screenPoint(s, p, 16 / 9).x).toBeGreaterThan(0.3);
});
