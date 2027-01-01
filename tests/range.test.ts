import { expect, it } from "vitest";
import { RangeSession, trialSeconds } from "../src/flight/range";
import { newInput, step } from "../src/flight/model";
import { type RuptureMode } from "../src/flight/talents";
import { shotLife } from "../src/flight/combat";
import { enterCombat, snapshot } from "../src/flight/checkpoint";
import {
  freshLegacy,
  createRun,
  choose,
  depart,
} from "../src/flight/expedition";

const frames = trialSeconds / step;
function fire(session: RangeSession, mode: RuptureMode, gun: number) {
  session.restart(mode, gun);
  const i = newInput();
  i.keys.add("assist");
  i.fire = true;
  for (
    let frame = 0;
    frame < frames + shotLife / step + 2 && !session.finished;
    frame++
  )
    session.tick(i);
  expect(session.finished).toBe(true);
  return session.trial.score;
}
it("attend le premier tir, déclenche le mode choisi et déplace la mire sans réplique", () => {
  const r = new RangeSession("burst"),
    f = r.ship.fight!,
    i = newInput();
  i.missile = true;
  for (let n = 0; n < 240; n++) r.tick(i);
  expect(r.trial.remaining).toBe(10);
  expect(f.shots).toHaveLength(0);
  expect(f.skillUsed).toBe(false);
  const initial = f.focus!.pos.clone();
  f.gun = 1;
  i.tap = true;
  r.tick(i);
  expect(f.skillTime).toBe(2.5);
  expect(r.trial.score.gun).toBe(1);
  expect(f.shots[0]).toMatchObject({ kind: "shell", tint: "burst" });
  for (let n = 0; n < 240; n++) r.tick(i);
  expect(f.focus!.pos.equals(initial)).toBe(false);
  expect(f.shots).toHaveLength(0);
  expect(f.skillUsed).toBe(true);
  expect(f.kills).toBe(0);
  expect(f.pickups).toHaveLength(0);
});
it("compte un impact tardif du canon et ferme le tir à dix secondes", () => {
  const r = new RangeSession("base"),
    i = newInput();
  r.restart("base", 1);
  i.fire = true;
  i.keys.add("assist");
  for (let frame = 0; frame < frames; frame++) r.tick(i);
  const score = r.trial.score,
    { hits, fired } = score;
  expect(r.trial.closed).toBe(true);
  expect(score.heat).toHaveLength(101);
  expect(r.finished).toBe(false);
  for (let n = 0; n < 120; n++) r.tick(i);
  expect(r.scores).toHaveLength(1);
  expect(score.hits).toBeGreaterThan(hits);
  expect(score.fired).toBe(fired);
  expect(r.trial.remaining).toBe(0);
  expect(r.ship.fight!.shots).toHaveLength(0);
});
it("compare les six couples à conditions identiques et remplace seulement la dernière mesure correspondante", () => {
  const r = new RangeSession("base");
  for (const gun of [0, 1]) {
    const base = fire(r, "base", gun),
      burst = fire(r, "burst", gun),
      sustain = fire(r, "sustain", gun);
    expect(burst.opening).toBeGreaterThan(base.opening);
    expect(sustain.peak).toBeLessThanOrEqual(base.peak);
    expect(sustain.damage).toBeGreaterThan(base.damage);
    expect(sustain.hits).toBeLessThanOrEqual(sustain.fired);
    expect(sustain.heat.every((h) => h >= 0 && h <= 100)).toBe(true);
  }
  const copy = structuredClone(r.scores);
  const repeat = fire(r, "base", 0);
  expect(repeat).toEqual(copy[0]);
  expect(r.scores).toHaveLength(6);
  expect(r.scores.slice(0, 5)).toEqual(copy.slice(1));
});
it("un essai interrompu ne remplace ni une mesure complète ni une expédition suspendue", () => {
  const b = freshLegacy(),
    run = depart(choose(createRun(123, "vanguard", b), 0), 0, b);
  const saved = snapshot(enterCombat(run, b)),
    before = structuredClone({ b, run, saved });
  const r = new RangeSession("base");
  const first = fire(r, "base", 0);
  r.restart("base", 0);
  r.ship.hull = 0;
  r.tick(newInput());
  expect(r.interrupted).toBe(true);
  expect(r.scores).toEqual([first]);
  expect({ b, run, saved }).toEqual(before);
  const resumed = enterCombat(run, b, saved);
  expect(resumed.fight!.drill).toBeUndefined();
  expect(resumed.fight!.enemies).toHaveLength(2);
});
