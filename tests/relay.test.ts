import { it, expect } from "vitest";
import {
  freshLegacy,
  createRun,
  choose,
  depart,
  destinations,
  settle,
} from "../src/flight/expedition";
import { assign } from "../src/flight/crew";
import { newInput } from "../src/flight/model";
import { snapshot, finishSector, enterCombat } from "../src/flight/checkpoint";
import { workshopOf, install } from "../src/flight/equipment";

const bank = assign(freshLegacy(), "noor");
const map = choose(createRun(36721, "vanguard", bank), 0);
const run = depart(map, 1, bank);
it("le relais est facultatif et indépendant des archives de talents", () => {
  const [patrol, risk] = destinations(map, bank);
  expect(patrol.archive).toBe("salvage");
  expect(patrol.relay).toBeUndefined();
  expect(risk.relay).toBe(true);
  expect(risk.archive).toBeUndefined();
  expect(
    destinations({ ...map, crew: undefined }, bank)[1].relay,
  ).toBeUndefined();
  expect(destinations(run, bank)[1].relay).toBeUndefined();
  expect(
    destinations(map, { ...bank, relayDelivered: true })[1].relay,
  ).toBeUndefined();
});
it("permet de contourner le relais ou de le récupérer après reprise puis de rapporter le journal", () => {
  const ship = enterCombat(run, bank);
  const input = newInput();
  input.keys.add("assist");
  input.fire = true;
  for (let i = 0; i < 4000 && ship.fight!.enemies.length; i++) ship.tick(input);
  const fight = ship.fight!;
  expect(fight.archive?.relay).toBe(true);
  const saved = structuredClone(snapshot(ship));
  fight.selectNext();
  ship.pos.copyFrom(fight.goal.pos);
  expect(ship.tick(newInput())).toBe("success");
  expect(finishSector(run, ship, false).relayLog).toBeUndefined();
  const restored = enterCombat(run, bank, saved);
  let status = "flight";
  for (let i = 0; i < 4000 && status === "flight"; i++)
    status = restored.tick(input);
  expect(status).toBe("success");
  const cargo = finishSector(run, restored, false);
  expect(cargo.relayLog).toBe(true);
  expect(cargo.recoveredSkills).toBeUndefined();
  expect(settle(cargo, bank, true).bank.relayDelivered).toBeUndefined();
  const result = settle(cargo, bank, false);
  expect(result.report.reward).toBe("Horizon M");
  expect(result.bank.credits).toBe(cargo.cargo);
  expect(result.bank.relayDelivered).toBe(true);
  expect(workshopOf(result.bank).owned.cruise).toBe(1);
  expect(workshopOf(result.bank).kits).toEqual(workshopOf(bank).kits);
  expect(settle(cargo, result.bank, false).report.reward).toBeUndefined();
});
it("compense un Horizon déjà installé une seule fois sans modifier le montage", () => {
  const equipped = install({ ...bank, credits: 120 }, "vanguard", "cruise");
  const cargo = { ...run, relayLog: true, cargo: 165 };
  const result = settle(cargo, equipped, false);
  expect(result.report.reward).toBe("120 CR");
  expect(result.bank.credits).toBe(285);
  expect(result.bank.workshop).toEqual(equipped.workshop);
  expect(settle(cargo, result.bank, false).bank.credits).toBe(450);
  expect(
    settle({ ...cargo, crew: undefined }, equipped, false).bank.credits,
  ).toBe(165);
});
