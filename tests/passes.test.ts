import { expect, it } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { ShipState, newInput } from "../src/flight/model";
import { fighterPhase, passClock, peelWeight } from "../src/flight/combat";
import { enterCombat, snapshot } from "../src/flight/checkpoint";
import {
  choose,
  createRun,
  depart,
  freshLegacy,
} from "../src/flight/expedition";

function step(s: ShipState) {
  s.fight!.tick(s, newInput(), () => false);
}

it("décale les passes et n'annonce pas un tir annulé par le virage", () => {
  const f = new ShipState(true).fight!,
    e = f.enemies[0];
  f.time = 1;
  expect(f.enemies.map((x) => fighterPhase(f, x, 300))).toEqual([
    "attack",
    "attack",
    "return",
  ]);
  f.time = 4.5;
  e.shot = 0.5;
  expect(fighterPhase(f, e, 200)).toBe("attack");
  e.shot = 0.2;
  expect(fighterPhase(f, e, 200)).toBe("aim");
  expect(fighterPhase(f, e, 900)).toBe("attack");
  expect(peelWeight(passClock(5.5, 0))).toBe(1);
  expect(peelWeight(passClock(6.3, 0))).toBe(0);
  e.elite = true;
  expect(fighterPhase(f, e, 200)).toBeUndefined();
});

it("le chasseur suspend le feu en dégagement et prévient avant de revenir", () => {
  const s = new ShipState(true),
    f = s.fight!,
    e = f.enemies[0];
  f.time = 4.8;
  e.shot = 0;
  for (let n = 0; n < 86; n++) step(s);
  expect(fighterPhase(f, e, 200)).toBe("break");
  for (let n = 0; n < 12; n++) step(s);
  expect(fighterPhase(f, e, 200)).toBe("aim");
  expect(f.shots.some((x) => x.source === 0)).toBe(false);
  for (let n = 0; n < 22; n++) step(s);
  expect(f.shots.some((x) => x.source === 0)).toBe(true);
});

it("ne vole ni la cible ni le verrou et oublie le tireur après quatre secondes", () => {
  const s = new ShipState(true),
    f = s.fight!;
  f.incoming(s, 8, V.Right(), 1);
  f.lock = 0.8;
  expect(f.selected).toBe(0);
  expect(f.targetAttacker()).toBe(true);
  expect(f.focus).toBe(f.enemies[1]);
  expect(f.lock).toBe(0);
  f.lock = 0.75;
  expect(f.targetAttacker()).toBe(false);
  expect(f.lock).toBe(0.75);
  f.time = 3.99;
  expect(f.attacker?.id).toBe(1);
  f.time = 4;
  expect(f.attacker).toBeUndefined();
  expect(f.targetAttacker()).toBe(false);
  expect(f.lock).toBe(0.75);
});

it("la dernière touche compte, y compris par plasma ou faisceau", () => {
  const s = new ShipState(true),
    f = s.fight!;
  f.shots.push({
    source: 2,
    kind: "plasma",
    life: 1,
    vel: new V(-200, 0, 0),
    pos: s.pos.add(new V(9, 0, 0)),
    damage: 9,
  });
  step(s);
  expect(f.attacker?.id).toBe(2);
  f.beam = { source: 1, charge: 0, burn: 0.68, aim: s.pos.asArray() };
  step(s);
  expect(f.attacker?.id).toBe(1);
  expect(f.selected).toBe(0);
});

it("un tir orphelin peut toucher sans désigner le remplaçant du tireur", () => {
  const s = new ShipState(true),
    f = s.fight!,
    e = f.enemies[1];
  f.incoming(s, 2, V.Right(), 1);
  f.shots.push(
    {
      kind: "laser",
      pos: e.pos.clone(),
      vel: V.Zero(),
      life: 1,
      damage: 10000,
    },
    {
      kind: "hostile",
      pos: s.pos.add(new V(10, 0, 0)),
      vel: new V(-200, 0, 0),
      life: 1,
      damage: 7,
      source: 1,
    },
  );
  step(s);
  expect(f.enemies).not.toContain(e);
  expect(f.attacker).toBeUndefined();
  f.enemies.push({ ...e, hp: 100 });
  step(s);
  expect(f.impact?.at).toBe(f.time);
  expect(f.attacker).toBeUndefined();
});

it("conserve les sources en vol et accepte les anciennes sauvegardes anonymes", () => {
  const run = depart(choose(createRun(36721), 0), 1),
    b = freshLegacy(),
    s = enterCombat(run, b),
    f = s.fight!;
  f.incoming(s, 4, V.Right(), 0);
  f.shots.push({
    source: 1,
    kind: "hostile",
    life: 1,
    vel: new V(-200, 0, 0),
    pos: s.pos.add(new V(6, 0, 0)),
    damage: 9,
  });
  const save = structuredClone(snapshot(s));
  const back = enterCombat(run, b, save);
  expect(back.fight!.attacker?.id).toBe(0);
  step(back);
  expect(back.fight!.attacker?.id).toBe(1);
  delete save.combat.impact!.source;
  delete save.shots[0].source;
  const old = enterCombat(run, b, save);
  expect(old.fight!.attacker).toBeUndefined();
  step(old);
  expect(old.fight!.impact?.at).toBe(old.fight!.time);
  expect(old.fight!.targetAttacker()).toBe(false);
});
