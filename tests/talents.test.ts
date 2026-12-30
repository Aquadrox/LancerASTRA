import { it, expect } from "vitest";
import {
  createRun,
  choose,
  destinations,
  depart,
  build,
  freshLegacy,
  settle,
  type Legacy,
} from "../src/flight/expedition";
import { buy, specialize, learned, equip, trees } from "../src/flight/talents";
import { snapshot, finishSector, enterCombat } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";

const first = choose(createRun(36721), 0);
it("garde les rangs de la 0.3 et applique les coûts et prérequis sans double achat", () => {
  const old: Legacy = { credits: 750, ranks: [2, 1, 3], wins: 1, extracts: 3 };
  expect(specialize(old, "policy")).toBe(old);
  expect(equip(old, "rupture")).toBe(old);
  expect(build([], old).drive.cooldownSeconds).toBeCloseTo(1.8);
  const next = buy(old, 4);
  expect(next.ranks).toEqual([2, 1, 3, 0, 1]);
  const bank = specialize(next, "breech");
  expect(bank.credits).toBe(500);
  expect(specialize(bank, "breech")).toBe(bank);
  expect(equip(bank, "rupture").equipped).toBe("rupture");
  expect(learned(specialize(bank, "flux"), "repair")).toBe(false);
  expect(destinations(first, bank)[0].credits).toBe(105);
  expect(
    settle({ ...first, cargo: 100 }, specialize(bank, "policy"), true).report
      .income,
  ).toBe(35);
  expect(specialize({ ...bank, credits: 149 }, "flux").paths).toEqual([
    "breech",
  ]);
});

it("guide vers l’archive, autorise le détour ou le saut et ne valide la découverte qu’à l’extraction", () => {
  const bank = freshLegacy(),
    run = depart(first, 0, bank),
    ship = enterCombat(run, bank);
  const f = ship.fight!,
    input = newInput();
  input.keys.add("assist");
  input.fire = true;
  for (let i = 0; i < 4000 && f.enemies.length; i++) ship.tick(input);
  expect(f.searching).toBe(true);
  expect(f.archive?.archive).toBe("salvage");
  const save = structuredClone(snapshot(ship));
  f.selectNext();
  expect(f.goal.name).toBe("Noyau");
  ship.pos.copyFrom(f.archive!.pos);
  ship.tick(newInput());
  expect(f.archived).toBeUndefined();
  ship.pos.copyFrom(f.goal.pos);
  expect(ship.tick(newInput())).toBe("success");
  expect(finishSector(run, ship, false).recoveredSkills).toBeUndefined();
  const restored = enterCombat(run, bank, save);
  let status = "flight";
  for (let i = 0; i < 4000 && status === "flight"; i++)
    status = restored.tick(input);
  expect(status).toBe("success");
  const cargo = finishSector(run, restored, false);
  expect(cargo.recoveredSkills).toEqual(["salvage"]);
  expect(destinations(cargo, bank).some((s) => s.archive === "salvage")).toBe(
    false,
  );
  expect(learned(settle(cargo, bank, true).bank, "salvage")).toBe(false);
  const unlocked = settle(cargo, bank, false).bank;
  expect(learned(unlocked, "salvage")).toBe(true);
  expect(destinations(first, unlocked)[0].archive).not.toBe("salvage");
  expect(
    destinations(first, { ...bank, archives: trees.map((t) => t.skill) })[0]
      .archive,
  ).toBeUndefined();
});

for (const { skill } of trees)
  it(
    skill + " fonctionne une seule fois par secteur, même après reprise",
    () => {
      const bank = equip({ ...freshLegacy(), archives: [skill] }, skill);
      const run = depart(first, 0, bank),
        ship = enterCombat(run, bank),
        f = ship.fight!;
      ship.shield = 10;
      ship.hull = 35;
      f.missiles = 1;
      const time = f.enemies[0].shot;
      f.shots.push({
        kind: "hostile",
        pos: ship.pos.clone(),
        vel: ship.vel.clone(),
        damage: 25,
        life: 1,
      });
      expect(f.activate(ship)).toBe(true);
      if (skill === "repair")
        expect([ship.hull, ship.shield]).toEqual([65, 35]);
      if (skill === "salvage")
        expect([f.missiles, ship.shield]).toEqual([3, 55]);
      if (skill === "jam") {
        expect(f.enemies[0].shot).toBeCloseTo(time + 4);
        expect(f.shots).toHaveLength(0);
      }
      if (skill === "phase") {
        expect(f.skillTime).toBe(3);
        ship.tick(newInput());
        expect(ship.shield).toBeGreaterThanOrEqual(10);
        expect(ship.hull).toBe(35);
      }
      if (skill === "rupture") {
        const control = enterCombat(run, bank),
          input = newInput();
        input.fire = true;
        control.tick(input);
        ship.tick(input);
        expect(f.shots.find((p) => p.kind === "laser")!.damage).toBeCloseTo(
          control.fight!.shots[0].damage * 1.6,
        );
      }
      const restored = enterCombat(run, bank, structuredClone(snapshot(ship)));
      expect(restored.fight!.activate(restored)).toBe(false);
      expect(restored.fight!.skillTime).toBe(f.skillTime);
      const next = enterCombat(
        depart(choose(finishSector(run, restored, false), 0), 0, bank),
        bank,
      );
      expect(next.fight!.activate(next)).toBe(true);
    },
  );
