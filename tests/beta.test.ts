import { expect, it } from "vitest";
import {
  ShipState,
  newInput,
  steering,
  turnResponse,
} from "../src/flight/model";
import { AdaptiveResolution } from "../src/scene/quality";
import {
  choose,
  dailyRun,
  depart,
  destinations,
  freshLegacy,
  scoreParts,
  createRun,
  switchTech,
} from "../src/flight/expedition";
import { enterCombat, snapshot, finishSector } from "../src/flight/checkpoint";
import { tickScan, stormDamage } from "../src/flight/pax";

it("conserve l’angle de la souris en diagonale, la zone neutre et la limite du réacteur", () => {
  for (const a of [1, 16 / 9, 21 / 9]) {
    const d = steering(0.3 / a, 0.3, a, 1);
    expect(d.x).toBeCloseTo(d.y);
    expect(steering(0.3 / a, 0, a, 1).x).toBeCloseTo(steering(0, 0.3, a, 1).y);
    expect(steering(0.01, 0.01, a, 2)).toEqual({ x: 0, y: 0 });
    const t = steering(1, 1, a, 2);
    expect(Math.hypot(t.x, t.y)).toBeCloseTo(1);
  }
});
it("inverse un virage en deux pas de simulation et garde un retour sans dépassement", () => {
  const reverse = turnResponse(1, -1, false);
  expect(reverse).toBeGreaterThan(0);
  expect(turnResponse(reverse, -1, false)).toBeLessThan(0);
  const release = turnResponse(1, 0, false);
  expect(release).toBeGreaterThan(0);
  expect(release).toBeLessThan(1);
});
it("stabilise la vue sans changer la trajectoire, les gaz ou la consommation", () => {
  const s = new ShipState(),
    b = new ShipState(),
    i = newInput();
  i.keys.add("boost");
  i.x = 0.4;
  s.stable = true;
  const { chase, fov } = s;
  for (let k = 0; k < 60; k++) {
    s.tick(i);
    b.tick(i);
  }
  expect(s.view()).toEqual(s.q);
  expect(s.fov).toBe(fov);
  expect(s.chase).toEqual(chase);
  expect(s.pos).toEqual(b.pos);
  expect(s.energy).toBe(b.energy);
  expect(b.fov).toBeGreaterThan(s.fov);
});
it("allège le rendu plus vite sous 25 images par seconde", () => {
  const slow = new AdaptiveResolution(),
    medium = new AdaptiveResolution();
  for (let n = 0; n < 55; n++) {
    slow.sample(0.05);
    medium.sample(0.033);
  }
  expect(slow.scale).toBe(0.8);
  expect(medium.scale).toBe(0.9);
});
const b = freshLegacy(),
  day = dailyRun("2026-06-08");
it("réserve les ondes aux nouvelles routes dangereuses du défi", () => {
  expect(destinations(choose(day, 0)).map((s) => !!s.storm)).toEqual([
    false,
    true,
  ]);
  for (const base of [createRun(day.seed), { ...day, storms: undefined }]) {
    expect(
      enterCombat(depart(choose(base, 0), 1), b).fight!.scan,
    ).toBeUndefined();
  }
});
it("résout une seule fois l’impact après suspension, avec protection facultative", () => {
  for (const guard of [true, false]) {
    const map = choose(day, 0),
      run = depart(guard ? switchTech(map, "aegis") : map, 1);
    const start = enterCombat(run, b);
    tickScan(start, 2);
    const s = enterCombat(run, b, structuredClone(snapshot(start)));
    tickScan(s, 1.6);
    tickScan(s, 4);
    expect(s.shield + s.hull).toBeCloseTo(
      200 - stormDamage * (guard ? 0.65 : 1),
    );
    expect(s.fight!.scan?.cleared).toBe(false);
  }
});
it("esquive sous guidage dans les deux sens et sépare le score des primes de Pax", () => {
  for (const side of ["left", "right"] as const) {
    let run = day;
    for (let n = 1; n <= 2; n++) {
      run = depart(choose(run, 0), 1);
      const s = enterCombat(run, b),
        i = newInput();
      i.keys.add("assist");
      i.fire = true;
      let status = "flight";
      for (let k = 0; k < 5400 && status === "flight"; k++) {
        if (k === 60) i.keys.add(side);
        if (s.fight!.scan?.cleared !== undefined) i.keys.delete(side);
        i.missile = s.fight!.lock === 1 && !s.fight!.reload;
        status = s.tick(i);
      }
      expect(status).toBe("success");
      run = finishSector(run, s, false);
      expect(run.parcel).toBeUndefined();
      expect(scoreParts(run).dodge).toBe(n * 25);
    }
  }
});
