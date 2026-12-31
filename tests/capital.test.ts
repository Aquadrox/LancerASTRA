import { craftIds } from "../src/flight/fleet";
import { expect, it } from "vitest";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import {
  createRun,
  choose,
  depart,
  freshLegacy,
} from "../src/flight/expedition";
import { enterCombat, snapshot } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
import {
  type Workshop,
  install,
  preview,
  workshopOf,
  remember,
} from "../src/flight/equipment";
import { dronePosition } from "../src/flight/combat";
const bank = freshLegacy();
const battle = (craft: "rempart" | "alcyon" | "vanguard") =>
  depart(choose(createRun(36721, craft), 0), 0);

it("réduit les tirs de face dans le repère du Rempart et laisse les flancs vulnérables", () => {
  const s = enterCombat(battle("rempart"), bank),
    f = s.fight!;
  s.q = Q.RotationYawPitchRoll(1.7, -0.36, 0.94);
  f.mods!.resistance = 1;
  for (const angle of [0, 59, 61, 90, 180]) {
    const ray = new V(
      Math.sin((angle * Math.PI) / 180),
      0,
      Math.cos((angle * Math.PI) / 180),
    ).applyRotationQuaternion(s.q);
    const before = s.shield;
    f.incoming(s, 20, ray);
    expect(before - s.shield).toBeCloseTo(angle < 60 ? 12 : 20);
  }
  const v = enterCombat(battle("vanguard"), bank);
  v.fight!.mods!.resistance = 1;
  v.fight!.incoming(v, 20, v.forward);
  expect(v.shield).toBe(80);
});
it("protège le solde de bouclier sans réduire les dégâts qui passent dans la coque", () => {
  const s = enterCombat(battle("rempart"), bank),
    f = s.fight!;
  s.shield = 6;
  f.mods!.resistance = 0.8;
  f.incoming(s, 25, s.forward);
  expect(s.shield).toBe(0);
  expect(s.hull).toBeCloseTo(90);
  f.incoming(s, 25, s.forward);
  expect(s.hull).toBeCloseTo(70);
});
it("réagit aux projectiles et au rayon mais pas aux collisions", () => {
  const s = enterCombat(battle("rempart"), bank),
    f = s.fight!;
  f.mods!.resistance = 1;
  f.shots.push({
    pos: s.pos.add(new V(0, 0, 6)),
    vel: new V(0, 0, -200),
    kind: "hostile",
    life: 1,
    damage: 20,
  });
  s.tick(newInput());
  expect(s.shield).toBeCloseTo(158);
  expect(f.barrierFlash).toBeGreaterThan(0);
  f.beam = { source: f.focus!.id, aim: s.pos.asArray(), charge: 0, burn: 0.3 };
  s.tick(newInput());
  expect(s.shield).toBeCloseTo(158 - (45 * 0.6) / 60);
  s.damage(10);
  expect(s.shield).toBeCloseTo(148 - (45 * 0.6) / 60);
});
it("Alcyon · les deux drones se relaient en surchauffe et conservent leur cadence à la reprise", () => {
  const run = battle("alcyon"),
    s = enterCombat(run, bank),
    f = s.fight!;
  const input = { ...newInput(), fire: true };
  f.heat = 100;
  f.hot = true;
  f.focus!.pos.copyFrom(s.pos.add(new V(0, 0, 350)));
  s.tick(input);
  expect(f.droneState).toBe("En appui");
  expect(f.shots).toHaveLength(1);
  expect(f.shots[0].tint).toBe("drone");
  expect(V.Distance(f.shots[0].pos, dronePosition(s, f.time, -1))).toBeCloseTo(
    650 / 60,
  );
  const restored = enterCombat(run, bank, structuredClone(snapshot(s)));
  const g = restored.fight!;
  for (let i = 0; i < 22; i++) restored.tick(input);
  expect(g.shots).toHaveLength(2);
  expect(g.shots[1].pos.x).toBeGreaterThan(restored.pos.x);
  expect(g.droneSide).toBe(-1);
  const hp = g.focus!.hp;
  for (let i = 0; i < 16; i++) restored.tick(newInput());
  expect(g.focus!.hp).toBe(hp - 9);
  expect(g.droneState).toBe("En attente");
});
it("Alcyon · coupe le tir sans cible à portée ou quand la ligne est bloquée", () => {
  const s = enterCombat(battle("alcyon"), bank),
    f = s.fight!;
  const input = { ...newInput(), fire: true };
  f.heat = 100;
  f.hot = true;
  f.focus!.pos.copyFrom(s.pos.add(new V(0, 0, 470)));
  f.tick(s, input, () => false);
  expect(f.droneState).toBe("Hors portée");
  f.focus!.pos.copyFrom(s.pos.add(new V(0, 0, 250)));
  f.tick(s, input, () => true);
  expect(f.droneState).toBe("Obstacle");
  expect(f.shots).toHaveLength(0);
});
it("migre les quatre coques et leurs montages sans dupliquer les pièces ni les crédits", () => {
  const b = remember(
    install({ ...bank, ships: craftIds, credits: 500 }, "orage", "prism"),
    "orage",
    "A",
  );
  const { rempart, alcyon, ...kits } = b.workshop!.kits;
  const old = structuredClone(b);
  old.workshop!.kits = kits as Workshop["kits"];
  old.workshop!.owned = { ...old.workshop!.owned, coreM: 3, twin: 4, heavy: 4 };
  expect(workshopOf(old)).toEqual(b.workshop);
  const upgraded = install(old, "rempart", "forge");
  expect(upgraded.credits).toBe(320);
  expect(upgraded.presets).toEqual(b.presets);
  expect(preview(upgraded, "rempart", "siege").reason).toBe("");
  expect(preview(upgraded, "alcyon", "siege").reason).toContain(
    "Support moyen",
  );
  expect(workshopOf(upgraded).owned.twin).toBe(6);
});
