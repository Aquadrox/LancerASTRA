import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import {
  line,
  service,
  arriveExpress,
  startExpress,
  settleExpress,
  expressGoal,
  expressResult,
} from "../src/flight/express";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import {
  lockBerth,
  requestBerth,
  undock,
  berthPose,
  berthSeconds,
} from "../src/flight/berth";
import {
  civilTraffic,
  outerTraffic,
  yieldToTraffic,
} from "../src/flight/traffic";
import { freshLegacy } from "../src/flight/expedition";
import { network, sites, stars, type System } from "../src/flight/atlas";
import { docks, plotGoal, type Port } from "../src/flight/missions";
import { newInput } from "../src/flight/model";
import { allCraft, type Craft } from "../src/flight/fleet";

function begin(from: Port = "outpost", craft: Craft = "vanguard") {
  const profile = freshLegacy();
  const b = { ...profile, craft, network: { ...network(profile), seed: 81 } };
  const s = enterSector(b);
  const [system, index] = docks[from];
  if (from !== "outpost") {
    s.nav = { system, index, seed: 81 };
    s.pos.copyFrom(s.target.pos).z += 79;
  }
  expect(requestBerth(s)).toBe(true);
  lockBerth(s);
  const pad = berthPose(s, berthSeconds);
  const legacy = startExpress(s, b, from)!;
  expect(legacy).toBeDefined();
  expect(undock(s, pad)).toBe(true);
  s.moored = undefined;
  return { s, b: legacy };
}

it.each(Object.keys(stars) as System[])(
  "%s · ligne civile, chronos et huit coques aller-retour",
  (system) => {
    for (const reverse of [false, true]) {
      const leg = line(system, reverse);
      expect(service(leg.to)?.to).toBe(leg.from);
      for (const craft of allCraft) {
        const { s, b } = begin(leg.from, craft);
        const i = newInput();
        i.cruise = true;
        expect(outerTraffic(s)).toHaveLength(5);
        for (let frame = 0; frame < 2400 && i.cruise; frame++) {
          s.tick(i);
          arriveExpress(s);
        }
        expect(s.collisionAt, craft).toBeUndefined();
        expect(s.express!.finish, craft).toBeLessThan(leg.limit);
        expect(settleExpress(s, b)).toBeUndefined();
        expect(requestBerth(s)).toBe(true);
        lockBerth(s);
        const copy = enterSector(b, structuredClone(sectorSave(s)));
        const paid = settleExpress(copy, b)!;
        expect(paid.credits).toBe(75);
        expect(paid.expressBests?.[leg.from]).toBe(s.express!.finish);
        expect(settleExpress(copy, paid)).toBeUndefined();
        expect(copy.express).toBeUndefined();
      }
    }
  },
  15000,
);

it("garde le fret, le temps et le cap après un détour et paie une livraison tardive", () => {
  const { s, b } = begin("mine");
  s.haul = { kind: "ore", fee: 121 };
  const goal = expressGoal(s.express!);
  s.time += 52;
  const save = structuredClone(sectorSave(s));
  const copy = enterSector(b, save);
  expect(copy.express).toEqual(s.express);
  expect(outerTraffic(copy)).toHaveLength(4);
  expect(startExpress(copy, b, "mine")).toBeUndefined();
  expect(arriveExpress(copy)).toBe(false);
  expect(
    plotGoal(copy, b, { star: "khepri", index: 2, label: "Station Khepri" }),
  ).toBe(true);
  expect(plotGoal(copy, b, goal)).toBe(true);
  copy.pos.copyFrom(copy.target.pos).x += 72;
  copy.vel.x = 35;
  expect(arriveExpress(copy)).toBe(false);
  copy.vel.x = 0;
  expect(arriveExpress(copy)).toBe(true);
  copy.time += 15;
  expect(arriveExpress(copy)).toBe(false);
  expect(save.flight.express?.finish).toBeUndefined();
  expect(expressResult(copy.express!)).toMatchObject({
    fee: 45,
    win: false,
    seconds: 52,
  });
  lockBerth(copy);
  const paid = settleExpress(copy, { ...b, expressBests: { mine: 27 } })!;
  expect(paid.credits).toBe(45);
  expect(paid.expressBests?.mine).toBe(27);
  expect(copy.haul).toEqual(s.haul);
});

it("réutilise les échantillons et retrouve les navettes à la reprise sans divulguer le passage", () => {
  const { s, b } = begin("prism");
  s.time += 13;
  const fleet = civilTraffic(s);
  expect(civilTraffic(s)).toBe(fleet);
  const copy = enterSector(b, structuredClone(sectorSave(s)));
  expect(civilTraffic(copy)).toEqual(fleet);
  expect(fleet.filter((x) => x.rival)).toHaveLength(1);
  expect(b.network?.passage).toBeUndefined();
  const fold = sites.voile.find((p) => p.worm)!;
  for (let tick = 0; tick < 360; tick++) {
    copy.time += 0.5;
    const contacts = civilTraffic(copy);
    for (const [i, c] of contacts.entries()) {
      expect(V.Distance(c.pos, fold.pos)).toBeGreaterThan(3000);
      for (const other of contacts.slice(i + 1))
        expect(V.Distance(c.pos, other.pos)).toBeGreaterThan(20);
    }
  }
  copy.nav = { system: "khepri", seed: 81, index: 2 };
  expect(civilTraffic(copy)).toHaveLength(8);
  copy.nav = undefined;
  expect(civilTraffic(copy)).toHaveLength(8);
});

it("limite l’impulsion au croisement et freine Ibis au sas", () => {
  const { s } = begin();
  s.time = 13;
  const rival = outerTraffic(s).find((c) => c.rival)!;
  expect(rival.vel.length()).toBeGreaterThan(1000);
  s.pos.copyFrom(rival.pos).addInPlace(rival.vel.normalizeToNew().scale(4));
  s.vel.setAll(0);
  yieldToTraffic(s);
  expect(s.speed).toBeCloseTo(85);
  expect(V.Distance(s.pos, rival.pos)).toBeCloseTo(16);
  const leg = service(s.express!.from)!;
  s.time = leg.limit;
  const finish = outerTraffic(s).find((c) => c.rival)!;
  expect(finish.vel.length()).toBeLessThan(35);
  expect(V.Distance(finish.pos, leg.b)).toBeLessThan(95);
  expect(expressResult({ ...s.express!, finish: s.time })?.fee).toBe(45);
});
