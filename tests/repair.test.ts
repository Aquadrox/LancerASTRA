import { expect, it } from "vitest";
import {
  assignVariant,
  ownsMastery,
  repairMode,
  type RepairMode,
  masteries,
} from "../src/flight/talents";
import {
  choose,
  createRun,
  depart,
  dailyRun,
  freshLegacy,
  type Legacy,
} from "../src/flight/expedition";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
import { EvasionSession } from "../src/flight/evasion";

const bank: Legacy = {
  ...freshLegacy(),
  credits: 150,
  archives: ["repair", "phase", "rupture"],
  phaseShift: "veil",
  rupture: "burst",
};
const launch = (b: Legacy) =>
  depart(choose(createRun(123, "vanguard", b), 0), 0, b);
it("sépare les points, les archives et les sélections des trois branches", () => {
  const novice = { ...freshLegacy(), credits: 600 },
    short = { ...bank, credits: 149 };
  expect(assignVariant(novice, "patch")).toBe(novice);
  expect(assignVariant(short, "weave")).toBe(short);
  expect(ownsMastery(assignVariant(bank, "repair"), "repair")).toBe(false);
  const paid = assignVariant(bank, "patch"),
    free = assignVariant(paid, "repair");
  expect(paid).toMatchObject({
    credits: 0,
    equipped: "repair",
    nano: "patch",
    rupture: "burst",
    phaseShift: "veil",
  });
  expect(ownsMastery(free, "repair")).toBe(true);
  expect(assignVariant(free, "weave")).toEqual({ ...paid, nano: "weave" });
  expect(assignVariant(assignVariant(free, "phase"), "patch")).toEqual({
    ...paid,
    phaseShift: "phase",
  });
  expect(repairMode({ nano: "unknown" as RepairMode })).toBe("repair");
});
it("plafonne la soudure à 100 et préserve le choix classique des anciens vols", () => {
  const b = assignVariant(bank, "patch"),
    run = launch(b),
    s = enterCombat(run, b);
  s.shield = 10;
  s.hull = 80;
  expect(s.fight!.activate(s)).toBe(true);
  expect([s.hull, s.shield]).toEqual([100, 10]);
  expect(s.fight!.activate(s)).toBe(false);
  delete run.abilityKit!.nano;
  const legacy = enterCombat(run, b);
  legacy.hull = 40;
  legacy.shield = 10;
  legacy.fight!.activate(legacy);
  expect([legacy.hull, legacy.shield]).toEqual([70, 35]);
  delete run.abilityKit;
  expect(enterCombat(run, b).fight!.abilityInfo?.name).toBe("Nanoréparation");
  expect(
    enterCombat(depart(choose(dailyRun(), 0), 0, b), b).fight!.mods!.ability,
  ).toBeUndefined();
});
it("reprend la régénération à une image de la deuxième impulsion sans en ajouter une", () => {
  const b = assignVariant(bank, "weave"),
    run = launch(b),
    s = enterCombat(run, b),
    f = s.fight!;
  s.shield = 20;
  s.hull = 30;
  s.hit = 12;
  for (const enemy of f.enemies) enemy.shot = 20;
  f.activate(s);
  for (let n = 0; n < 119; n++) s.tick(newInput());
  expect([s.hull, s.shield]).toEqual([37, 25]);
  const changed = assignVariant(b, "patch"),
    restored = enterCombat(run, changed, structuredClone(snapshot(s)));
  expect(restored.fight!.activate(restored)).toBe(false);
  restored.tick(newInput());
  expect([restored.hull, restored.shield]).toEqual([44, 30]);
  restored.damage(2);
  // Keep passive recharge on cooldown with a second hit and account for armour cards.
  const loss = 30 - restored.shield;
  for (let n = 120; n < 380; n++) {
    if (n === 250) restored.damage(2);
    restored.tick(newInput());
  }
  expect(restored.hull).toBe(72);
  expect(restored.shield).toBeCloseTo(50 - 2 * loss);
  expect(restored.fight!.skillTime).toBe(0);
  const next = enterCombat(
    depart(choose(finishSector(run, restored, false), 0), 0, changed),
    changed,
  );
  expect(next.fight!.activate(next)).toBe(true);
  expect(next.fight!.skillTime).toBe(6);
});
it("ne ressuscite pas une coque détruite et ne reporte pas le soin au secteur suivant", () => {
  const b = assignVariant(bank, "weave"),
    run = launch(b),
    s = enterCombat(run, b);
  s.hull = 35;
  s.fight!.activate(s);
  for (let n = 0; n < 59; n++) s.tick(newInput());
  const next = enterCombat(
    depart(choose(finishSector(run, s, false), 0), 0, b),
    b,
  );
  expect(next.fight!.skillTime).toBe(0);
  s.hull = 0;
  expect(s.tick(newInput())).toBe("lost");
  expect(s.hull).toBe(0);
});
it("compare les gains réels sur un Vanguard endommagé et conserve les scores après destruction", () => {
  const r = new EvasionSession("repair");
  for (const mode of masteries.repair.options) {
    r.restart(mode);
    const s = r.ship,
      f = s.fight!;
    expect(f.activate(s)).toBe(false);
    for (let n = 0; n < 100; n++) r.tick(newInput());
    expect([s.hull, s.shield]).toEqual([40, 15]);
    r.tick({ ...newInput(), tap: true });
    f.activate(s);
    for (let n = 0; n < 540; n++) r.tick(newInput());
    expect(r.interrupted).toBe(false);
    expect(r.trial.damage).toBe(102);
    expect(r.trial.hullLeft).toBe({ repair: 8, patch: 13, weave: 25 }[mode]);
    expect(r.trial.rebuilt + r.trial.restored).toBe(r.trial.hullLeft + 47);
  }
  const previous = r.trial;
  r.restart("weave");
  for (let n = 0; n < 540; n++) {
    if (n === 270) r.ship.fight!.activate(r.ship);
    r.tick({ ...newInput(), tap: n === 0 });
  }
  expect(r.interrupted).toBe(true);
  expect(r.scores.size).toBe(3);
  expect(r.scores.get("weave")).toBe(previous);
});
it("ne compte que les points réellement rendus quand la coque ou le bouclier atteint le plafond", () => {
  const r = new EvasionSession("weave"),
    s = r.ship;
  r.tick({ ...newInput(), tap: true });
  s.hull = 99;
  s.shield = 98;
  s.fight!.activate(s);
  for (let n = 0; n < 60; n++) r.tick(newInput());
  expect([s.hull, s.shield]).toEqual([100, 100]);
  expect([r.trial.rebuilt, r.trial.restored]).toEqual([1, 2]);
});
