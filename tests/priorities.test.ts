import { it, expect } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { cargo, jump, plot, transact } from "../src/flight/atlas";
import {
  advanceSurvey,
  cargoGoal,
  goal,
  jobs,
  plotGoal,
  updateJob,
} from "../src/flight/missions";
import { accept, decisionAt, current, objectiveFor } from "../src/flight/pacts";
import { interact } from "../src/flight/freight";
import {
  flightDecision,
  focusOf,
  journalFocus,
  priorities,
  priorityCount,
  journalLabel,
} from "../src/flight/priorities";
import { data } from "./capsules";

it("classe les activités sans changer les ordres, les crédits ou les missions", () => {
  let b = freshLegacy();
  const s = enterSector(b);
  b = updateJob(s, b, 0, "accept");
  b = updateJob(s, b, 6, "accept");
  b = accept(s, b, "veil");
  expect(plot(s, b, -1)).toBe(true);
  interact(s, b);
  const before = structuredClone([b, sectorSave(s)]);
  const items = priorities(s, b);
  expect(items.map((i) => i.id)).toEqual([0, 6, "freight", "pact"]);
  expect(items[3]).toMatchObject({
    jumps: 2,
    warning: expect.stringContaining("soute"),
  });
  expect(priorityCount(s, b)).toBe(items.length);
  expect([b, sectorSave(s)]).toEqual(before);
  expect(journalFocus(s, b)).toBe("freight");
  expect(plotGoal(s, b, items[0].target, 0)).toBe(true);
  b = updateJob(s, b, 0, "pin");
  expect(focusOf(s, b)).toBe(0);
  expect(journalLabel(s, b, undefined)).toContain("Onde de marée");
  expect(plot(s, b, 1)).toBe(true);
  expect(focusOf(s, b)).toBeUndefined();
  expect(cargo(s)).toBe(8);
});

it("préserve le retour épinglé en acceptant une deuxième tâche et vérifie la portée réelle", () => {
  let b = freshLegacy();
  const s = enterSector(b);
  b = updateJob(s, b, 0, "accept");
  b.scans = ["khepri"];
  expect(priorities(s, b)[0].ready).toBe(true);
  s.vel.x = 35;
  expect(priorities(s, b)[0].ready).toBe(false);
  s.vel.x = 0;
  expect(plotGoal(s, b, goal(b, jobs[0]), 0)).toBe(true);
  b = updateJob(s, b, 6, "accept");
  expect(b.missions).toMatchObject({ pin: 0, active: [0, 6] });
  expect(journalFocus(s, b)).toBe(0);
});

it("partage une anomalie avec les capsules sans retirer le contrat ni consommer la synchronisation", () => {
  const b = structuredClone(data.legacy!);
  b.missions = { active: [2], done: [], pin: 2 };
  b.scans = ["oris"];
  const s = enterSector(b, structuredClone(data.sector!));
  expect(plotGoal(s, b, goal(b, jobs[2]), 2)).toBe(true);
  expect(decisionAt(s, b)).toBe("Synchroniser");
  expect(flightDecision(s, b)).toBeUndefined();
  expect(journalFocus(s, b)).toBe(2);
  const next = transact(s, b, "analyze");
  expect(advanceSurvey(s, next)).toBe(true);
  expect(s.nav?.destination).toBe("oris");
  expect(next.pacts).toEqual(b.pacts);
  expect(plotGoal(s, next, objectiveFor(current(next)!, false))).toBe(true);
  s.nav!.mandate = next.pacts!.active!.serial;
  expect(flightDecision(s, next)).toBe("Synchroniser");
  expect(journalFocus(s, next)).toBe("pact");
});

it("reprend une livraison entre systèmes puis rend la main à la campagne sans double paiement", () => {
  const b = structuredClone(data.legacy!);
  b.pacts!.active!.rescued = 1;
  b.missions = { active: [2], done: [], pin: 2 };
  const s = enterSector(b, structuredClone(data.sector!));
  s.haul = { kind: "aid", fee: 115 };
  expect(plotGoal(s, b, cargoGoal(s)!)).toBe(true);
  expect(priorityCount(s, b)).toBe(3);
  s.pos.copyFrom(s.target.pos);
  expect(jump(s)).toBe(true);
  const restored = enterSector(b, structuredClone(sectorSave(s)));
  expect(focusOf(restored, b)).toBe("freight");
  restored.pos.copyFrom(restored.target.pos);
  restored.vel.setAll(0);
  const next = transact(restored, b, "deliver");
  expect(next.credits).toBe(b.credits + 115);
  expect(transact(restored, next, "deliver")).toBe(next);
  expect(focusOf(restored, next)).toBeUndefined();
  expect(journalFocus(restored, next)).toBe("pact");
  expect(priorityCount(restored, next)).toBe(2);
  expect(next.pacts?.active?.rescued).toBe(1);
  expect(next.missions).toEqual(b.missions);
});

it("n'offre ni second ordre de contrebande ni détour en pleine escorte", () => {
  const b = freshLegacy();
  const s = enterSector(b);
  const sealed = accept(s, b, "masks");
  expect(cargo(s)).toBe(6);
  expect(priorityCount(s, sealed)).toBe(1);
  expect(priorities(s, sealed).map((i) => i.id)).toEqual(["pact"]);
  const escort = enterSector(b);
  const active = accept(escort, b, "ferry");
  expect(escort.courier?.escort).toBeDefined();
  expect(priorityCount(escort, active)).toBe(0);
  expect(priorities(escort, active)).toEqual([]);
});
