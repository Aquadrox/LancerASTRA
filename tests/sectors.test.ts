import { expect, it } from "vitest";
import {
  choose,
  createRun,
  dailyRun,
  depart,
  destinations,
  freshLegacy,
  settle,
  switchTech,
  type Run,
} from "../src/flight/expedition";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
import { stakes, threat } from "../src/flight/risk";

const bank = freshLegacy();
const map = choose(createRun(123), 0);
const run = depart(map, 0);

it("compare les deux routes, les renforts, la corruption et la coque sans modifier le tirage", () => {
  const [patrol, risk] = destinations(map);
  expect(threat(patrol, 100)).toBe(1);
  expect(threat(risk, 100)).toBe(3);
  expect(threat(depart(map, 0, bank, "nadir").path[0], 100)).toBe(3);
  expect(threat(depart(map, 1, bank, "manta").path[0], 100)).toBe(4);
  expect(threat(risk, 35)).toBe(4);
  const shadow = destinations(
    switchTech({ ...map, corruption: 1 }, "ember"),
  )[1];
  expect(threat(shadow, 35)).toBe(5);
  expect(destinations(map)).toEqual([patrol, risk]);
});

it("calcule la perte assurée sur la soute et la perte entière sur le colis et le sauvetage", () => {
  const next: Run = {
    ...run,
    cargo: 165,
    salvage: 40,
    parcel: 1,
    crew: "pax",
    phase: "choice",
  };
  for (const policy of [false, true]) {
    const b = freshLegacy();
    if (policy) b.paths = ["policy"];
    const { extract, insured, atRisk } = stakes(next, b);
    expect(extract).toBe(295);
    expect(insured).toBe(policy ? 57 : 33);
    expect(atRisk).toBe(
      settle(next, b, false).report.income -
        settle(next, b, true).report.income,
    );
  }
});

it("sépare les pertes de coque des soins plafonnés après une suspension", () => {
  const start = { ...run, cards: [] },
    s = enterCombat(start, bank);
  s.time = 4.5;
  s.damage(42);
  expect(s.fight!.hullDamage).toBe(0);
  s.damage(83);
  s.hull += 12;
  const data = structuredClone(snapshot(s));
  const resumed = enterCombat(start, bank, data);
  resumed.damage(5);
  resumed.fight!.mods!.repair = 25;
  const end = finishSector(start, resumed, false);
  expect(end.hull).toBe(100);
  expect(end.path[0].log).toEqual({ damage: 30, repaired: 30, seconds: 4.5 });
  expect(data.combat.hullDamage).toBe(25);
  expect(start.path[0].log).toBeUndefined();
  const next = depart(choose(end, 0), 0);
  const other = enterCombat(next, bank);
  expect(other.fight!.hullDamage).toBe(0);
  other.damage(500);
  const loss = finishSector(next, other, true);
  expect(loss.path[0].log).toEqual(end.path[0].log);
  expect(loss.path[1].log).toMatchObject({ damage: 100, repaired: 0 });
});

it("ne compte ni le reste de coque abandonné ni les réparations de fin de combat en cas d’abandon", () => {
  const start = { ...run, cards: [] },
    s = enterCombat(start, bank);
  s.damage(110);
  s.fight!.mods!.repair = 30;
  expect(finishSector(start, s, true).path[0].log).toMatchObject({
    damage: 10,
    repaired: 0,
  });
});

it("laisse les anciens relevés inconnus, puis mesure le saut suivant et isole le défi quotidien", () => {
  const data = snapshot(enterCombat(run, bank));
  delete data.combat.hullDamage;
  const old = enterCombat(run, bank, data);
  old.damage(145);
  const end = finishSector(run, old, false);
  expect(end.path[0].log?.damage).toBeUndefined();
  const second = depart(choose(end, 0), 0);
  expect(enterCombat(second, bank).fight!.hullDamage).toBe(0);
  const daily = depart(choose(dailyRun("2027-01-01"), 0), 0);
  const done = finishSector(daily, enterCombat(daily, bank), false);
  expect(done.path[0].log).toBeUndefined();
  expect(done.legs).toHaveLength(1);
});

it("écarte les tirs du Gardien de près et conserve le motif à longue portée", () => {
  function salvo(range: number, half: boolean) {
    const s = enterCombat(
      { ...run, path: [{ ...run.path[0], level: 4, boss: true }] },
      bank,
    );
    const f = s.fight!,
      boss = f.enemies[0];
    f.enemies.length = 1;
    boss.boss = true;
    boss.shot = 0;
    if (half) boss.hp = boss.max / 2;
    boss.pos.copyFrom(s.pos);
    boss.pos.z += range;
    s.tick(newInput());
    const plasma = f.shots.filter((p) => p.kind === "plasma");
    expect(plasma).toHaveLength(half ? 9 : 5);
    return plasma
      .map((p) => Math.abs(p.vel.x / p.vel.z))
      .sort((a, b) => b - a)[0];
  }
  expect(salvo(260, false)).toBeCloseTo(0.12, 3);
  expect(salvo(260, true)).toBeCloseTo(0.12, 3);
  expect(salvo(100, true)).toBeCloseTo(0.22, 3);
});
