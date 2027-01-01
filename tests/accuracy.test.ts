import { it, expect } from "vitest";
import {
  choose,
  createRun,
  dailyRun,
  freshLegacy,
  depart,
  destinations,
  canLure,
  toggleLure,
  switchTech,
  retryDaily,
  settle,
  type Run,
} from "../src/flight/expedition";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
import { emptyGunnery, totals } from "../src/flight/gunnery";
import { tickScan, stormDamage } from "../src/flight/pax";

const bank = freshLegacy();
const seed = "2030-12-31";
const first = choose(dailyRun(seed), 0);
function second(map: Run) {
  const run = depart(map, 0);
  return choose(finishSector(run, enterCombat(run, bank), false), 0);
}

it("réserve l’appel au dernier saut du défi et laisse annuler sans changer les rencontres", () => {
  for (const map of [
    first,
    second(choose(createRun(123), 0)),
    depart(first, 0),
  ]) {
    expect(toggleLure(map)).toBe(map);
    expect(destinations({ ...map, lure: true })).toEqual(destinations(map));
  }
  const map = second(first),
    on = toggleLure(map);
  expect(canLure(map)).toBe(true);
  expect(destinations(toggleLure(on))).toEqual(destinations(map));
  for (const route of [0, 1]) {
    const old = destinations(map)[route];
    const run = depart(structuredClone(on), route);
    expect(run.lure).toBeUndefined();
    expect(run.path[1]).toEqual({
      ...old,
      shadow: true,
      elite: true,
      credits: old.credits + 75,
    });
    expect(enterCombat(run, bank).fight!.focus?.name).toContain("Spectre");
    expect(
      settle(finishSector(run, enterCombat(run, bank), true), bank, true).bank,
    ).toBe(bank);
  }
});

it("ne double pas la prime du Spectre quand la corruption atteint le seuil", () => {
  const map = second(switchTech(first, "aegis"));
  const called = toggleLure(map);
  const forced = switchTech(called, "ember");
  expect(canLure(forced)).toBe(false);
  expect(forced.lure).toBeUndefined();
  expect(toggleLure(forced)).toBe(forced);
  expect(destinations(forced)).toEqual(destinations(called));
  expect(destinations(switchTech(forced, "ember"))[0].shadow).toBeUndefined();
  expect(depart(forced, 0).corruption).toBe(0);
});

it("attribue les impacts au mode de départ après reprise et ignore les ricochets et missiles", () => {
  const run = depart(first, 0);
  const ship = enterCombat(run, bank),
    f = ship.fight!,
    i = newInput();
  f.mods!.chain = true;
  f.enemies[0].pos.copyFrom(ship.pos);
  f.enemies[0].pos.z += 110;
  f.lock = 1;
  i.fire = i.missile = true;
  ship.tick(i);
  expect(f.shots.some((p) => p.kind === "missile")).toBe(true);
  expect(f.gunnery).toEqual({ ...emptyGunnery(), manual: 2 });
  const save = snapshot(ship);
  const resumed = enterCombat(run, bank, save);
  resumed.fight!.mods!.chain = true;
  i.keys.add("assist");
  i.fire = false;
  for (let n = 0; n < 42; n++) resumed.tick(i);
  expect(resumed.fight!.gunnery).toEqual({
    ...emptyGunnery(),
    manual: 2,
    manualHits: 2,
  });
  expect(save.combat.gunnery?.manualHits).toBe(0);
  expect(f.gunnery?.manualHits).toBe(0);
  resumed.fight!.gun = 1;
  i.tap = true;
  resumed.tick(i);
  expect(resumed.fight!.gunnery?.pursuit).toBe(1);
  expect(resumed.fight!.gunnery?.manual).toBe(2);
});
it("mesure les pertes après résistance sans compter deux fois l’onde ni les dégâts excédentaires", () => {
  const run = depart(switchTech(first, "aegis"), 1),
    s = enterCombat(run, bank);
  tickScan(s, 4);
  const back = enterCombat(run, bank, structuredClone(snapshot(s)));
  tickScan(back, 5);
  expect(back.fight!.gunnery?.damage).toBeCloseTo(
    stormDamage * back.fight!.mods!.resistance,
  );
  back.damage(10000);
  expect(back.fight!.gunnery?.damage).toBeCloseTo(200);
  expect(finishSector(run, back, true).legs![0].damage).toBeCloseTo(200);
});
it("rejoint le même défi avec un seul bilan antérieur et garde la prime unique", () => {
  const run = depart(toggleLure(second(first)), 0);
  const s = enterCombat(run, bank);
  s.damage(10);
  const done = finishSector(run, s, false),
    result = settle(done, bank, false);
  expect(result.report.income).toBe(180);
  expect(done.legs).toHaveLength(2);
  expect(totals(done.legs!).damage).toBeCloseTo(10 * s.fight!.mods!.resistance);
  const retry = retryDaily(result.report);
  expect(retry).toEqual({
    ...dailyRun(seed),
    previous: { legs: done.legs, score: result.report.score },
  });
  const repeat = settle(
    { ...done, previous: retry.previous },
    result.bank,
    false,
  );
  expect(repeat.report.income).toBe(0);
  expect(repeat.bank.credits).toBe(180);
  expect(retryDaily(repeat.report)).toEqual(retry);
});
it("reprend une ancienne sauvegarde sans afficher de précision partielle", () => {
  const run = depart(first, 0),
    s = enterCombat(run, bank);
  const save = snapshot(s);
  delete run.legs;
  delete save.combat.gunnery;
  const back = enterCombat(run, bank, save);
  back.tick({ ...newInput(), fire: true });
  const done = finishSector(run, back, false);
  expect(done.legs).toBeUndefined();
  expect(retryDaily(settle(done, bank, true).report)).toEqual(dailyRun(seed));
  expect(
    enterCombat(depart(choose(createRun(123), 0), 0), bank).fight!.gunnery,
  ).toBeUndefined();
});
