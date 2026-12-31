import { expect, it } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy, type Legacy } from "../src/flight/expedition";
import { plotGoal, updateJob } from "../src/flight/missions";
import { accept, resolve } from "../src/flight/pacts";
import {
  jump,
  network,
  plot,
  sites,
  surveyIndex,
  transact,
  type System,
} from "../src/flight/atlas";
import { dockServices } from "../src/flight/services";
import { departureLeg, nextCourse } from "../src/flight/departure";
import { arrival } from "./dockArrival";
import type { ShipState } from "../src/flight/model";

function suggest(ship: ShipState, bank: Legacy) {
  return nextCourse(ship, bank, dockServices(ship, bank)!);
}

it("attend les trois remises et annonce le véritable portail sans toucher au profil", () => {
  const { ship, legacy } = arrival();
  expect(suggest(ship, legacy)).toBeUndefined();
  const unloaded = transact(ship, legacy, "deliver");
  expect(suggest(ship, unloaded)).toBeUndefined();
  const paid = resolve(ship, unloaded, 0);
  expect(suggest(ship, paid)).toBeUndefined();
  const b = updateJob(ship, paid, 0, "claim");
  ship.nav!.tracking = undefined;
  const before = structuredClone([sectorSave(ship), b]);
  const course = suggest(ship, b)!;
  expect(course.id).toBe(6);
  const leg = departureLeg(ship, b, course.target);
  expect(leg.path).toEqual(["khepri", "lyr"]);
  expect([sectorSave(ship), b]).toEqual(before);
  expect(plotGoal(ship, b, course.target, 6)).toBe(true);
  expect(ship.target.name).toBe(leg.first.name);
  expect(Math.round(ship.distance)).toBe(leg.meters);
  ship.pos.copyFrom(ship.target.pos);
  expect(jump(ship)).toBe(true);
  expect(ship.nav?.index).toBe(surveyIndex);
  expect(b.credits).toBe(420);
});

it("préfère la livraison à une interception impossible avec une soute pleine", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  const signed = accept(s, b, "veil");
  plot(s, signed, 2);
  const hunt = suggest(s, signed)!;
  expect(hunt.id).toBe("pact");
  expect(departureLeg(s, signed, hunt.target).path).toEqual([
    "khepri",
    "oris",
    "voile",
  ]);
  const loaded = transact(s, signed, "take");
  s.nav!.mandate = signed.pacts!.active!.serial;
  const course = suggest(s, loaded)!;
  expect(course.id).toBe("freight");
  expect(plotGoal(s, loaded, course.target)).toBe(true);
  s.pos.copyFrom(s.target.pos);
  expect(jump(s)).toBe(true);
  expect(s.target.name).toBe("Mines d’Oris");
});

it("prévient du contrôle au trou de ver sans dissocier le fret scellé du contrat", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  const signed = accept(s, b, "masks");
  plot(s, signed, 2);
  const course = suggest(s, signed)!;
  expect(course.id).toBe("pact");
  expect(departureLeg(s, signed, course.target)).toMatchObject({
    warning: "Contrôle douanier",
    first: { to: "umbra" },
  });
});

it("distingue le mauvais côté de la mine, le blocus et la route dégagée", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  b.missions = { active: [0], pin: 0, done: [] };
  b.scans = ["khepri"];
  s.nav = { system: "oris", index: 2, seed: 81 };
  const center = sites.oris[2].pos;
  const offset = sites.oris[0].pos.subtract(center).normalize().scale(77);
  s.pos.copyFrom(center.subtract(offset));
  const course = suggest(s, b)!;
  const leg = () => departureLeg(s, b, course.target);
  expect(leg().warning).toBe("Contourne la station");
  s.pos.copyFrom(center.add(offset));
  expect(leg().warning).toBeUndefined();
  b.network = { ...network(b), elapsed: 100 };
  expect(leg().warning).toContain("Blocus");
  b.network.rebels = 2;
  expect(leg().warning).toBeUndefined();
});

it("propose un relevé facultatif après livraison et ne répète aucun relevé terminé", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  expect(suggest(s, b)).toBeUndefined();
  b.deliveries = 1;
  expect(suggest(s, b)).toMatchObject({
    id: "explore",
    target: { star: "khepri", index: surveyIndex },
  });
  b.scans = (Object.keys(sites) as System[]).filter((x) => x !== "solis");
  expect(suggest(s, b)?.target.star).toBe("solis");
  b.scans.push("solis");
  expect(suggest(s, b)).toBeUndefined();
});
