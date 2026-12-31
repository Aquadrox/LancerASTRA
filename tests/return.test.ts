import { expect, it } from "vitest";
import { jump, plot, surveyIndex } from "../src/flight/atlas";
import {
  enterCombat,
  enterSector,
  finishSector,
  sectorSave,
  snapshot,
} from "../src/flight/checkpoint";
import { freshLegacy, createRun } from "../src/flight/expedition";
import { goal, hunt, jobs, plotGoal, updateJob } from "../src/flight/missions";
import { newInput, ShipState, station } from "../src/flight/model";
import {
  accept,
  encounter,
  resolve,
  objectiveFor,
  current,
  standing,
} from "../src/flight/pacts";
import { focusOf, priorities, flightDecision } from "../src/flight/priorities";
import { finishFlight } from "../src/flight/return";
import { alertKind, contactTime } from "../src/flight/alerts";
import { atNadir } from "./interception";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";

it("interception suspendue en charge, reprise, détour scientifique et remise unique du noyau", () => {
  const { s, b } = atNadir();
  const saved = sectorSave(s),
    original = structuredClone(saved);
  const run = encounter(s, b)!;
  const input = newInput();
  input.fire = true;
  input.keys.add("assist");
  let fighter = enterCombat(run, b);
  let resumed = false,
    status = "flight";
  for (let i = 0; i < 60 * 90 && status === "flight"; i++) {
    status = fighter.tick(input);
    if (!resumed && alertKind(fighter) === "charge") {
      fighter = enterCombat(run, b, structuredClone(snapshot(fighter)));
      expect(alertKind(fighter)).toBe("charge");
      resumed = true;
    }
  }
  expect({ status, resumed }).toEqual({ status: "success", resumed: true });
  const result = finishFlight(
    finishSector(run, fighter, false),
    b,
    saved,
    false,
  );
  expect(result.flightReturn).toEqual({
    systems: ["voile", "oris", "khepri"],
    site: "Station Khepri",
    handover: "pact",
    count: 3,
  });
  expect(saved).toEqual(original);
  const next = result.legacy;
  expect(next.credits).toBe(b.credits);
  expect(next.missions).toEqual(b.missions);
  const ship = enterSector(next, structuredClone(result.sector));
  expect(focusOf(ship, next)).toBe("pact");
  expect(priorities(ship, next)).toHaveLength(3);
  expect(resolve(ship, next, 0)).toBe(next);
  expect(plotGoal(ship, next, goal(next, jobs[0]), 0)).toBe(true);
  expect(focusOf(ship, next)).toBe(0);
  const target = objectiveFor(current(next)!, true);
  expect(plotGoal(ship, next, target)).toBe(true);
  ship.nav!.mandate = next.pacts!.active!.serial;
  for (let i = 0; i < 2; i++) {
    ship.pos.copyFrom(ship.target.pos);
    expect(jump(ship, target)).toBe(true);
  }
  ship.pos.copyFrom(ship.target.pos);
  expect(flightDecision(ship, next)).toBe("Choisir une issue");
  const paid = resolve(ship, next, 0);
  expect(paid.credits).toBe(next.credits + 255);
  expect(resolve(ship, paid, 0)).toBe(paid);
  expect(priorities(ship, paid)).toHaveLength(2);
});

it("échec sans paiement, sans cap périmé ni perte des deux relevés", () => {
  const { s, b } = atNadir();
  const run = encounter(s, b)!;
  const failed = finishFlight(run, b, sectorSave(s), true, "destruction");
  expect(failed.flightReturn).toMatchObject({ systems: ["voile"], count: 2 });
  expect(failed.sector!.flight.nav!.mandate).toBeUndefined();
  expect(failed.sector!.flight.nav!.index).toBe(surveyIndex);
  expect(failed.legacy.credits).toBe(b.credits);
  expect(standing(failed.legacy, "league")).toBe(-1);
  expect(failed.legacy.missions).toEqual(b.missions);
  expect(finishFlight(run, failed.legacy, failed.sector, true).legacy).toBe(
    failed.legacy,
  );
  const newer = enterSector(failed.legacy);
  const active = accept(newer, failed.legacy, "veil");
  const save = sectorSave(newer);
  expect(finishFlight(run, active, save, false).sector).toBe(save);
});

it("le Zénith vaincu redirige uniquement la chasse suivie et laisse le paiement de mission à Hélios", () => {
  let b = freshLegacy();
  const s = enterSector(b);
  s.nav = { system: "solis", index: 2, seed: 1 };
  s.pos.copyFrom(s.target.pos);
  b = updateJob(s, b, 5, "accept");
  b.scans = ["solis"];
  expect(plotGoal(s, b, goal(b, jobs[5]), 5)).toBe(true);
  s.pos.copyFrom(s.target.pos);
  const run = hunt(s, b)!;
  const save = sectorSave(s);
  const end = { ...run, cargo: 240, phase: "choice" as const };
  const result = finishFlight(end, b, save, false);
  expect(result.flightReturn).toMatchObject({
    site: "Station Hélios",
    handover: "mission",
    count: 1,
  });
  const ship = enterSector(result.legacy, result.sector);
  expect(ship.target.name).toBe("Station Hélios");
  expect(result.legacy.credits).toBe(240);
  expect(updateJob(ship, result.legacy, 5, "claim")).toBe(result.legacy);
  ship.pos.copyFrom(ship.target.pos);
  expect(updateJob(ship, result.legacy, 5, "claim").credits).toBe(440);
  expect(finishFlight(run, b, save, true).sector).toBe(save);
  plot(s, b, 3);
  const manual = sectorSave(s);
  expect(finishFlight(end, b, manual, false).sector).toBe(manual);
  expect(
    finishFlight(createRun(7878, "vanguard", b), b, save, false).flightReturn,
  ).toBeUndefined();
});

it("distingue approche, passage tangent et éloignement sans modifier la trajectoire", () => {
  const s = new ShipState();
  s.vel.z = 100;
  const predict = (v: V) =>
    contactTime(s, v, 20, v.lengthSquared(), s.vel.lengthSquared());
  expect(predict(new V(0, 0, 140))).toBeCloseTo(1.2);
  expect(predict(new V(21, 0, 100))).toBe(Infinity);
  expect(predict(new V(0, 0, -40))).toBe(Infinity);
  expect(predict(new V(0, 0, 170))).toBe(Infinity);
  s.vel.z = 34;
  expect(predict(new V(0, 0, 38))).toBe(Infinity);
  s.pos.copyFrom(station).z += 225;
  s.vel.z = -100;
  s.tick(newInput());
  expect(alertKind(s)).toBe("collision");
  s.pos.copyFrom(station).z += 109.1;
  s.vel.z = -90;
  s.tick(newInput());
  expect(alertKind(s)).toBe("impact");
});

it("priorise le laser et la salve, puis le risque de collision, les dégâts et les messages", () => {
  const s = new ShipState(true);
  const f = s.fight!;
  f.note("Message");
  expect(alertKind(s)).toBe("message");
  s.nearest = 20;
  expect(alertKind(s)).toBe("near");
  s.hull = 29;
  s.shield = 0;
  f.incoming(s, 1, V.Forward());
  expect(alertKind(s)).toBe("hull");
  s.contact = 0.7;
  expect(alertKind(s)).toBe("collision");
  f.focus!.boss = true;
  f.focus!.shot = 0.6;
  expect(alertKind(s)).toBe("volley");
  f.beam = { charge: 1, burn: 0.8, aim: [0, 0, 0], source: 0 };
  expect(alertKind(s)).toBe("charge");
  f.beam.charge = 0;
  expect(alertKind(s)).toBe("beam");
});

it("anticipe la décélération au quai ciblé, mais signale la même trajectoire en pilotage manuel", () => {
  const b = freshLegacy();
  const s = enterSector(b);
  s.nav = { system: "solis", index: 2, seed: 81 };
  s.pos.copyFrom(s.target.pos).z -= 470;
  const input = newInput();
  input.cruise = true;
  let warnings = 0;
  for (let i = 0; i < 650 && input.cruise; i++) {
    s.tick(input);
    if (alertKind(s) === "collision") warnings++;
  }
  expect(s.dockable).toBe(true);
  expect(warnings).toBe(0);
  s.pos.copyFrom(s.target.pos).z -= 150;
  s.vel.z = s.throttle = 100;
  s.tick(newInput());
  expect(alertKind(s)).toBe("collision");
  const resumed = enterSector(b, structuredClone(sectorSave(s)));
  expect(alertKind(resumed)).toBe("collision");
  expect(plot(resumed, b, 0)).toBe(true);
  resumed.pos.copyFrom(resumed.target.pos);
  expect(jump(resumed)).toBe(true);
  expect(alertKind(resumed)).toBeUndefined();
});

it.each(["khepri", "nacre"] as const)(
  "la voie rapide depuis %s ne prédit pas d'impact avec le quai",
  (from) => {
    const s = enterSector(freshLegacy());
    s.freight = { phase: "loaded", from, lane: true };
    if (from === "nacre") {
      s.pos.z = 1840;
      s.q.copyFromFloats(0, 1, 0, 0);
    }
    const input = newInput();
    let warnings = 0;
    for (let i = 0; i < 1200 && s.freight.lane; i++) {
      s.tick(input);
      if (alertKind(s) === "collision") warnings++;
    }
    expect(s.dockable).toBe(true);
    expect(warnings).toBe(0);
  },
);

it("coupe le guidage automatique devant une roche à Lyr, puis rend la main au pilote", () => {
  const s = enterSector(freshLegacy());
  s.nav = { system: "lyr", index: 2, seed: 81 };
  s.pos.copyFrom(s.target.pos).z -= 470;
  const input = newInput();
  input.cruise = true;
  for (let i = 0; i < 90; i++) s.tick(input);
  expect(s.hit).toBe(0);
  expect(s.throttle).toBe(0);
  expect(input.cruise).toBe(false);
  expect(alertKind(s)).toBe("stop");
  input.keys.add("left");
  s.tick(input);
  expect(s.vel.x).toBeLessThan(0);
});
