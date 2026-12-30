import { it, expect } from "vitest";
import { fleet } from "../src/flight/fleet";
import { newInput, ShipState } from "../src/flight/model";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import {
  build,
  createRun,
  choose,
  depart,
  freshLegacy,
  settle,
} from "../src/flight/expedition";
import { buy, specialize } from "../src/flight/talents";

const bank = freshLegacy();
const departure = depart(choose(createRun(36721, "sillage"), 0), 0);
it("applique les performances du Sillage et préserve le Vanguard des anciens vols", () => {
  const old = { ...departure, craft: undefined };
  const pilot = { ...bank, craft: "sillage" as const };
  const vanguard = enterCombat(old, pilot),
    light = enterCombat(departure, bank);
  expect(vanguard.specs).toBe(fleet.vanguard);
  expect(new ShipState(true).specs).toBe(fleet.vanguard);
  const input = newInput();
  input.direct = true;
  input.x = 1;
  input.keys.add("forward");
  for (let i = 0; i < 100; i++) {
    vanguard.tick(input);
    light.tick(input);
  }
  expect(light.throttle).toBe(145);
  expect(vanguard.throttle).toBe(110);
  expect(light.spin.x).toBeGreaterThan(vanguard.spin.x);
  expect(light.shield).toBe(70);
  light.damage(80);
  expect(light.hull).toBe(90);
  expect(settle(departure, pilot, true).bank.craft).toBe("sillage");
});
it("cumule réservoir, radiateur et modules avec chaque réacteur sans changer la coque de base", () => {
  const pilot = specialize(buy({ ...bank, credits: 250 }, 2), "tank");
  const s = build([], pilot, "sillage"),
    v = build([], pilot);
  expect(s.drive.capacity).toBeCloseTo(78 * 1.2);
  expect(s.drive.cooldownSeconds).toBeCloseTo(1.8);
  expect(v.drive.cooldownSeconds).toBeCloseTo(2.6);
  const mods = build(
    [
      { id: 4, tier: 0 },
      { id: 5, tier: 0 },
    ],
    pilot,
    "sillage",
  );
  expect(mods.drive.cooldownSeconds).toBeCloseTo(0.9);
  expect(mods.drive.capacity).toBeGreaterThan(s.drive.capacity);
  expect(fleet.sillage.drive.capacity).toBe(78);
});
it("conserve le réacteur épuisé à la reprise et limite les réparations au bouclier de la coque", () => {
  const pilot = {
    ...bank,
    archives: ["salvage" as const],
    equipped: "salvage" as const,
  };
  const s = enterCombat(departure, pilot);
  s.drive.tick(true, true, 2.3);
  const resumed = enterCombat(departure, pilot, structuredClone(snapshot(s)));
  expect(resumed.drive.spec.boostSpeed).toBe(260);
  expect(resumed.drive.cooling).toBe(2.2);
  expect(resumed.drive.exhausted).toBe(true);
  resumed.shield = 50;
  resumed.fight!.activate(resumed);
  expect(resumed.shield).toBe(70);
});
it("récupère l’archive et passe le saut suivant en Sillage", () => {
  const ship = enterCombat(departure, bank),
    input = newInput();
  input.keys.add("assist");
  input.fire = true;
  let status = "flight";
  for (let i = 0; i < 4000 && status === "flight"; i++)
    status = ship.tick(input);
  expect(status).toBe("success");
  const next = depart(choose(finishSector(departure, ship, false), 0), 0);
  expect(next.recoveredSkills).toEqual(["salvage"]);
  expect(enterCombat(next, bank).specs).toBe(fleet.sillage);
});
