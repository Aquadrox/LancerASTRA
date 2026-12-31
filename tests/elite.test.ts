import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { heading } from "../src/scene/heading";
import { it, expect } from "vitest";
import {
  freshLegacy,
  createRun,
  choose,
  depart,
  offers,
} from "../src/flight/expedition";
import { enterCombat, snapshot } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
const bank = freshLegacy();
const run = depart(choose(createRun(36721), 0), 1);
function charge() {
  const s = enterCombat(run, bank);
  const f = s.fight!;
  f.enemies = f.enemies.filter((e) => e.elite);
  for (let i = 0; i < 200 && !f.beam; i++) s.tick(newInput());
  expect(f.beam?.charge).toBeGreaterThan(1.3);
  return s;
}
it("annonce le rayon, garde le point visé et permet l’esquive après une reprise", () => {
  const s = charge();
  const saved = structuredClone(snapshot(s));
  const t = enterCombat(run, bank, saved);
  const input = newInput();
  input.keys.add("right");
  for (let i = 0; i < 78; i++) {
    s.tick(newInput());
    t.tick(input);
  }
  expect(t.fight!.beam!.aim).toEqual(saved.combat.beam!.aim);
  expect(s.shield).toBe(100);
  for (let i = 0; i < 48; i++) {
    s.tick(newInput());
    t.tick(input);
  }
  expect(t.shield).toBe(100);
  expect(s.shield).toBeCloseTo(69.25);
  expect(s.fight!.beam).toBeUndefined();
});
it("interrompt le rayon au brouillage ou à la destruction du Lynx", () => {
  const s = charge(),
    f = s.fight!;
  f.mods!.ability = "jam";
  expect(f.activate(s)).toBe(true);
  expect(f.beam).toBeUndefined();
  const t = charge(),
    input = newInput();
  input.keys.add("assist");
  input.fire = true;
  t.fight!.focus!.hp = 1;
  for (let i = 0; i < 70 && !t.fight!.kills; i++) t.tick(input);
  expect(t.fight!.kills).toBe(1);
  expect(t.fight!.beam).toBeUndefined();
});
it("réserve le Lynx aux détours dangereux et garantit une offre rare sans changer les identifiants", () => {
  for (let seed = 1; seed <= 150; seed++) {
    const map = choose(createRun(seed), 0);
    expect(depart(map, 0).path[0].elite).toBe(false);
    const route = depart(map, 1);
    const cards = offers(route);
    expect(cards.some((c) => c.tier >= 2)).toBe(true);
    expect(cards.map((c) => c.id)).toEqual(
      offers({ ...route, path: [{ ...route.path[0], elite: undefined }] }).map(
        (c) => c.id,
      ),
    );
  }
});

it("aligne le rayon visible sur la ligne de dégâts, même en plongée et en roulis", () => {
  const s = charge();
  const { start, end } = s.fight!.beamLine()!;
  for (const delta of [
    end.subtract(start),
    new V(30, -100, 4),
    V.Up(),
    V.Down(),
    new V(0.01, 0.01, -920),
  ]) {
    const axis = V.Forward().applyRotationQuaternion(heading(delta, 0.74));
    const tip = V.Center(start, start.add(delta)).subtract(
      axis.scale(delta.length() / 2),
    );
    expect(V.Distance(tip, start)).toBeLessThan(0.001);
  }
});
