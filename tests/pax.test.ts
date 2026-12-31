import { it, expect } from "vitest";
import {
  createRun,
  depart,
  choose,
  settle,
  freshLegacy,
  destinations,
  type Run,
} from "../src/flight/expedition";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
import { craftIds, type Craft } from "../src/flight/fleet";
import { offer, toggleParcel, premium } from "../src/flight/pax";

const b = { ...freshLegacy(), crew: "pax" as const, extracts: 1 };
const map = (craft: Craft = "vanguard", seed = 36721) =>
  choose(createRun(seed, craft, b), 0);
const begin = (run: Run) => depart(toggleParcel(run, b), 0, b);
function play(run: Run, side?: "left" | "right") {
  const s = enterCombat(run, b);
  const i = newInput();
  i.keys.add("assist");
  i.fire = true;
  let status = "flight";
  for (let frame = 0; frame < 8000 && status === "flight"; frame++) {
    if (side && frame === 60) i.keys.add(side);
    if (side && s.fight!.scan?.cleared !== undefined) i.keys.delete(side);
    status = s.tick(i);
  }
  expect(status).toBe("success");
  return finishSector(run, s, false);
}
for (const craft of craftIds)
  for (const side of ["left", "right"] as const)
    it(craft + " esquive les deux contrôles en guidage vers " + side, () => {
      const first = play(begin(map(craft)), side);
      expect(first.parcel).toBe(1);
      expect(premium(first, b)).toBe(90);
      const second = play(begin(choose(first, 0)), side);
      expect(second.parcel).toBe(2);
      expect(premium(second, b)).toBe(180);
    });
it("laisse les routes, les primes ordinaires et les anciens combats intacts", () => {
  const plain = map(),
    accepted = toggleParcel(plain, b);
  expect(offer(plain, b)).toBe(1);
  expect(destinations(accepted, b)).toEqual(destinations(plain, b));
  expect(toggleParcel(accepted, b)).toEqual(plain);
  for (const index of [0, 1]) {
    const normal = depart(plain, index, b);
    expect(enterCombat(normal, b).fight!.scan).toBeUndefined();
    const risk = depart(accepted, index, b);
    expect(risk.path[0]).toEqual({ ...normal.path[0], passage: 1 });
    expect(risk.passage).toBeUndefined();
  }
  expect(offer({ ...plain, crew: "noor" }, b)).toBeUndefined();
  expect(offer(plain, { ...b, extracts: 0 })).toBeUndefined();
  expect(offer(plain, { ...b, paxPaid: 1 })).toBeUndefined();
});
it("n’assure pas le colis et ne débloque la récompense qu’à l’extraction", () => {
  const first = play(begin(map()), "left");
  const lost = settle(first, b, true);
  expect(lost.bank.credits).toBe(20);
  expect(lost.bank.paxPaid).toBeUndefined();
  const win = settle(first, b, false);
  expect(win.report.income).toBe(190);
  expect(win.bank.paxPaid).toBe(1);
  expect(win.bank.credits).toBe(190);
  expect(settle(first, win.bank, false).report.paxBonus).toBeUndefined();
  expect(offer(map(), win.bank)).toBeUndefined();
});
it("la saisie du second passage annule seulement la prime", () => {
  const first = play(begin(map()), "right");
  const second = play(begin(choose(first, 0)));
  expect(second.parcel).toBe("saisi");
  expect(second.cargo).toBe(250);
  const paid = settle(second, b, false);
  expect(paid.bank.credits).toBe(250);
  expect(paid.bank.paxPaid).toBeUndefined();
  expect(offer(map(), paid.bank)).toBe(1);
});
it("peut continuer avec la première prime ou la doubler, sans cumuler les deux", () => {
  const first = play(begin(map()), "right");
  const chart = choose(first, 0);
  const normal = depart(chart, 0, b);
  expect(normal.path[1].passage).toBeUndefined();
  expect(settle(play(normal), b, false).bank.credits).toBe(340);
  expect(settle(toggleParcel(chart, b), b, false).bank.credits).toBe(190);
  const doubled = play(begin(chart), "left");
  const paid = settle(doubled, b, false);
  expect(paid.report.paxBonus).toBe(180);
  expect(paid.bank.credits).toBe(430);
  expect(paid.bank.paxPaid).toBe(2);
  expect(offer(choose(doubled, 0), b)).toBeUndefined();
});
it("reprend le chronomètre et le verdict sans relancer le contrôle", () => {
  const run = begin(map());
  const s = enterCombat(run, b);
  const input = newInput();
  input.keys.add("assist");
  for (let i = 0; i < 60; i++) s.tick(input);
  const saved = snapshot(s);
  const t = enterCombat(structuredClone(run), b, structuredClone(saved));
  input.keys.add("left");
  for (let i = 0; i < 170; i++) t.tick(input);
  expect(saved.combat.scan?.remaining).toBeGreaterThan(2);
  expect(t.fight!.scan?.cleared).toBe(true);
  const restored = enterCombat(run, b, structuredClone(snapshot(t)));
  restored.pos.x = restored.fight!.scan!.center;
  restored.tick(newInput());
  expect(restored.fight!.scan?.cleared).toBe(true);
});
it("laisse passer le pilote en vol manuel, même sans tir", () => {
  const s = enterCombat(begin(map()), b),
    i = newInput();
  i.keys.add("right");
  for (let frame = 0; frame < 220; frame++) s.tick(i);
  expect(s.fight!.scan?.cleared).toBe(true);
});
it("évalue la position au terme des 3,6 secondes et non au premier franchissement", () => {
  const s = enterCombat(begin(map()), b),
    i = newInput();
  s.pos.x += 60;
  for (let frame = 0; frame < 215; frame++) s.tick(i);
  expect(s.fight!.scan?.cleared).toBeUndefined();
  s.pos.x -= 60;
  s.tick(i);
  expect(s.fight!.scan?.cleared).toBe(false);
});
it("cumule une route dangereuse et le contrat, sans toucher à la prime ordinaire de Pax", () => {
  const run = depart(toggleParcel(map(), b), 1, b);
  const cargo = play(run, "right");
  expect(cargo.cargo).toBe(190);
  expect(settle(cargo, b, false).bank.credits).toBe(280);
});
