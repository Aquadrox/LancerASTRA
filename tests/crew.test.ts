import { it, expect } from "vitest";
import {
  freshLegacy,
  createRun,
  build,
  depart,
  choose,
  destinations,
  settle,
} from "../src/flight/expedition";
import { assign, aboard, contacts } from "../src/flight/crew";
import { enterCombat, snapshot, finishSector } from "../src/flight/checkpoint";
import { install } from "../src/flight/equipment";
const fresh = freshLegacy();
const veteran = {
  ...fresh,
  deliveries: 1,
  escorts: 1,
  aurore: true,
  extracts: 1,
  credits: 500,
};
it("débloque les contacts sans modifier les crédits et ne réserve qu’un siège", () => {
  for (const id of contacts) {
    if (id !== "noor") expect(assign(fresh, id)).toBe(fresh);
    const b = assign(assign(veteran, "noor"), id);
    expect(aboard(b)).toBe(id);
    expect(b.credits).toBe(500);
    expect(aboard(assign(b))).toBeUndefined();
  }
  expect(aboard({ ...fresh, crew: "pax" })).toBeUndefined();
});
it("fige le choix au départ et limite la réparation de Noor aux victoires", () => {
  const pilot = assign(veteran, "noor"),
    b = assign(pilot, "sol");
  const run = depart(choose(createRun(36721, "vanguard", pilot), 0), 0, pilot);
  const s = enterCombat(run, b);
  const t = enterCombat(structuredClone(run), b, structuredClone(snapshot(s)));
  const base = build(run.cards, veteran);
  expect(t.fight!.mods!.lockSpeed).toBe(base.lockSpeed);
  expect(t.fight!.mods!.repair).toBe(base.repair + 8);
  t.hull = 95;
  expect(finishSector(run, t, false).hull).toBe(100);
  expect(finishSector(run, t, true).hull).toBe(0);
  expect(
    enterCombat({ ...run, crew: undefined }, b).fight!.mods!.lockSpeed,
  ).toBe(base.lockSpeed);
});
it("Pax ajoute sa prime à la route dangereuse et la verse seulement avec le fret", () => {
  const b = assign(veteran, "pax"),
    run = choose(createRun(36721, "vanguard", b), 0);
  const routes = destinations(run, b),
    normal = destinations({ ...run, crew: undefined }, b);
  expect(routes[0]).toEqual(normal[0]);
  expect(routes[1]).toEqual({ ...normal[1], credits: normal[1].credits + 25 });
  const next = depart(run, 1, b);
  const won = finishSector(next, enterCombat(next, b), false);
  expect(won.cargo).toBe(routes[1].credits);
  expect(settle(won, b, false).bank.credits).toBe(500 + won.cargo);
  expect(finishSector(next, enterCombat(next, b), true).cargo).toBe(0);
});
it("les bonus de Sol, Lio et Yuna se cumulent avec les talents et modules", () => {
  const bank = install(
    { ...veteran, ranks: [0, 0, 4, 2, 0] },
    "sillage",
    "impulse",
  );
  const cards = [
    { id: 4, tier: 1 },
    { id: 5, tier: 1 },
  ];
  const stats = build(cards, bank, "sillage");
  expect(build(cards, assign(bank, "sol")).lockSpeed).toBeCloseTo(
    1.35 * stats.lockSpeed,
  );
  expect(build(cards, assign(bank, "lio")).cooling).toBeCloseTo(
    1.25 * stats.cooling,
  );
  const cooldown = build(cards, assign(bank, "yuna"), "sillage").drive
    .cooldownSeconds;
  expect(cooldown).toBeGreaterThan(0);
  expect(cooldown).toBeLessThanOrEqual(stats.drive.cooldownSeconds);
  expect(build([], assign(bank, "yuna")).drive.cooldownSeconds).toBeCloseTo(
    0.9,
  );
});
