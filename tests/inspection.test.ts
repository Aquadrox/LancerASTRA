import { expect, it } from "vitest";
import { jump, network, plot } from "../src/flight/atlas";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { allCraft, type Craft } from "../src/flight/fleet";
import {
  inspection,
  skirtPatrol,
  canSkirt,
  scanRadius,
} from "../src/flight/inspection";
import { docks } from "../src/flight/missions";
import { newInput } from "../src/flight/model";
import { accept, briefs, objectiveFor } from "../src/flight/pacts";

const contracts = ["masks", "ice", "passage", "doses"] as const;
function start(
  id: (typeof contracts)[number] = "masks",
  craft: Craft = "vanguard",
) {
  const b = freshLegacy();
  b.craft = craft;
  b.network = { ...network(b), seed: 81, rebels: id === "passage" ? 2 : 0 };
  if (id === "doses")
    b.pacts = {
      serial: 1,
      history: [],
      story: [
        {
          id: "ferry",
          choice: 0,
          title: "Les noms effacés",
          decision: "Cacher les passagers",
          after: "",
          delta: "",
          pay: 165,
        },
      ],
    };
  const s = enterSector(b),
    m = briefs(b)[id];
  const [system, index] = docks[m.from];
  s.nav = { system, index, seed: 81 };
  s.pos.copyFrom(s.target.pos);
  if (system !== "khepri") s.pos.z -= 76;
  const bank = accept(s, b, id);
  if (s.haul?.kind !== "sealed") throw Error(id);
  return { s, bank, m };
}
it.each(contracts)(
  "contrebande %s · chaque coque peut éviter la patrouille ou passer au ralenti",
  (id) => {
    for (const craft of allCraft)
      for (const mode of ["skirt", "quiet", "direct"]) {
        const { s, m } = start(id, craft);
        const legs = id === "passage" ? 3 : id === "ice" ? 2 : 1;
        for (let leg = 0; leg < legs; leg++) {
          if (s.haul?.kind !== "sealed") throw Error(id);
          expect(inspection(s)).toBeDefined();
          const input = newInput();
          input.cruise = true;
          s.haul.quiet = mode === "quiet";
          let planned = false,
            closest = Infinity;
          for (let i = 0; i < 4700 && !s.dockable; i++) {
            const p = inspection(s)!;
            closest = Math.min(closest, p.distance);
            if (mode === "skirt" && !planned && p.distance < 475)
              planned = skirtPatrol(s, input);
            s.tick(input);
            if (s.hit || (!input.cruise && !s.dockable))
              throw Error([id, craft, mode, leg].join("/"));
          }
          expect(s.dockable).toBe(true);
          if (mode === "skirt") {
            expect(planned).toBe(true);
            expect(closest).toBeGreaterThan(scanRadius);
            expect(s.haul.watch?.bend).toBeUndefined();
          }
          if (mode === "direct") expect(s.haul.trace).toBeGreaterThan(0);
          else expect(s.haul.trace).toBe(0);
          const trace = s.haul.trace;
          expect(jump(s, objectiveFor(m, false))).toBe(true);
          expect(s.haul.trace).toBe(trace);
        }
        expect(inspection(s)).toBeUndefined();
        expect(s.customs).toBe(false);
      }
  },
  20000,
);

it("la patrouille se déplace sans suivre la cible et la sauvegarde conserve le détour", () => {
  const { s, bank } = start(),
    input = newInput();
  const first = inspection(s)!;
  s.time += 2;
  expect(inspection(s)!.pos.equals(first.pos)).toBe(false);
  expect(skirtPatrol(s, input)).toBe(true);
  for (let i = 0; i < 120; i++) s.tick(input);
  const saved = sectorSave(s),
    resumed = enterSector(bank, structuredClone(saved));
  expect(inspection(resumed)!.pos.equals(inspection(s)!.pos)).toBe(true);
  const next = newInput();
  resumed.tick(next);
  expect(next.cruise).toBe(false);
  expect(resumed.throttle).toBe(0);
  expect(next.bypass?.points[0].equals(input.bypass!.points[0])).toBe(true);
  next.keys.add("brake");
  resumed.tick(next);
  expect(next.bypass).toBeUndefined();
  expect(resumed.haul).not.toEqual(saved.flight.haul);
  const before = inspection(s)!;
  expect(plot(s, bank, 2)).toBe(true);
  expect(inspection(s)!.pos.equals(before.pos)).toBe(true);
  expect(canSkirt(s)).toBe(false);
  expect(s.haul).not.toEqual(saved.flight.haul);
});

it("la vitesse réelle et la poussée règlent le relevé, plafonné à 100 %", () => {
  const measure = (speed: number, boost = false, trace = 0) => {
    const { s } = start(),
      input = newInput();
    if (s.haul?.kind !== "sealed") throw Error();
    s.haul.trace = trace;
    s.pos.copyFrom(inspection(s)!.pos);
    s.vel.z = speed;
    if (boost) input.keys.add("boost");
    expect(skirtPatrol(s, input)).toBe(false);
    s.tick(input);
    expect(inspection(s)).toBeDefined();
    return s.haul.trace;
  };
  expect(measure(72)).toBe(0);
  expect(measure(73)).toBeGreaterThan(0);
  expect(measure(73, true)).toBeCloseTo(measure(73) * 2, 6);
  expect(measure(73, true, 0.999)).toBe(1);
  expect(measure(73, true, 1)).toBe(1);
});
it("une ancienne soute garde les contrôles fixes en approche seulement", () => {
  const { s, bank } = start();
  s.haul = { kind: "sealed", fee: 0, trace: 0.4, quiet: false };
  const old = enterSector(bank, sectorSave(s));
  old.pos.copyFrom(old.target.pos).z -= 320;
  old.vel.z = 100;
  expect(inspection(old)).toBeUndefined();
  expect(old.customs).toBe(true);
  old.tick(newInput());
  expect(old.haul?.kind === "sealed" && old.haul.trace).toBeGreaterThan(0.4);
  old.vel.z = -100;
  expect(old.customs).toBe(false);
});
