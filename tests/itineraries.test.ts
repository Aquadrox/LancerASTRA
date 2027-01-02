import { expect, it } from "vitest";
import {
  jump,
  network,
  route,
  objective,
  stars,
  surveyIndex,
  type System,
} from "../src/flight/atlas";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { docks, plotGoal, pinned } from "../src/flight/missions";
import { priorities } from "../src/flight/priorities";
import { departureLeg } from "../src/flight/departure";
import { accept, briefs, objectiveFor } from "../src/flight/pacts";

function pilot(system: System, passage = true) {
  const b = freshLegacy();
  b.network = { ...network(b), seed: 81, passage };
  const s = enterSector(b);
  s.nav = { system, index: 0, seed: 81 };
  return { s, b };
}
it("les trente liaisons conservent les relevés et le cap à chaque reprise, huit gagnent des sauts", () => {
  const systems = Object.keys(stars) as System[];
  let alternatives = 0;
  for (const from of systems)
    for (const star of systems) {
      if (from === star) continue;
      const gates = route(from, star);
      const shorter = route(from, star, true).length < gates.length;
      if (shorter) alternatives++;
      for (const shortcut of shorter ? [false, true] : [false]) {
        const { s, b } = pilot(from);
        const target = { star, index: surveyIndex, label: "Signal", shortcut };
        expect(plotGoal(s, b, target, 7)).toBe(true);
        let ship = s;
        const path = route(from, star, shortcut);
        let worms = 0;
        for (const next of path.slice(1)) {
          ship = enterSector(b, structuredClone(sectorSave(ship)));
          expect(ship.nav).toMatchObject({
            tracking: 7,
            destination: star,
            endpoint: surveyIndex,
          });
          const gate = objective(ship.nav!);
          expect(gate.to).toBe(next);
          if (gate.worm) worms++;
          ship.pos.copyFrom(ship.target.pos);
          expect(jump(ship, target)).toBe(true);
          expect(ship.nav?.system).toBe(next);
        }
        expect(worms).toBe(Number(shortcut));
        expect(ship.nav?.index).toBe(surveyIndex);
        expect(ship.nav?.shortcut).toBeUndefined();
      }
    }
  expect(alternatives).toBe(8);
});
it("un profil sans découverte refuse le raccourci et corrige les sauvegardes en amont du passage", () => {
  for (const system of ["voile", "oris"] as const) {
    const { s, b } = pilot(system);
    const target = {
      star: "solis" as const,
      index: 4,
      label: "Aube",
      shortcut: true,
    };
    expect(plotGoal(s, b, target)).toBe(true);
    b.network!.passage = false;
    const ship = enterSector(b, sectorSave(s));
    expect(ship.nav?.shortcut).toBeFalsy();
    expect(objective(ship.nav!).worm).toBeFalsy();
    const before = structuredClone(ship.nav);
    expect(plotGoal(ship, b, target)).toBe(false);
    expect(ship.nav).toEqual(before);
    ship.pos.copyFrom(ship.target.pos);
    expect(jump(ship)).toBe(true);
    expect(objective(ship.nav!).worm).toBeFalsy();
    expect(ship.nav?.endpoint).toBe(4);
  }
});
it("Four solaire · le raccourci reste actif dans les priorités et au sas, puis les portes peuvent être rétablies", () => {
  const { s, b } = pilot("voile");
  b.missions = { active: [7], pin: 7, done: [] };
  const target = pinned(b)!;
  expect(target.star).toBe("solis");
  for (const shortcut of [true, false]) {
    expect(plotGoal(s, b, { ...target, shortcut }, 7)).toBe(true);
    const row = priorities(s, b)[0];
    expect(row.jumps).toBe(shortcut ? 1 : 4);
    const leg = departureLeg(s, b, row.target);
    expect(leg.path).toHaveLength(row.jumps + 1);
    expect(leg.first.pos).toEqual(s.target.pos);
    expect(plotGoal(s, b, row.target, 7)).toBe(true);
    expect(!!objective(s.nav!).worm).toBe(shortcut);
  }
});
it("une livraison clandestine conserve le mandat et les caisses via Le Voile", () => {
  const { s, b } = pilot("umbra");
  b.network!.rebels = 2;
  const m = briefs(b).passage;
  const [system, index] = docks[m.from];
  s.nav = { system, index, seed: 81 };
  s.pos.copyFrom(s.target.pos);
  s.pos.z -= 76;
  const next = accept(s, b, "passage", undefined, "direct", true);
  const target = objectiveFor(m, false);
  expect(next.pacts?.active?.id).toBe("passage");
  for (const dest of ["voile", "solis"]) {
    expect(objective(s.nav!).to).toBe(dest);
    s.pos.copyFrom(s.target.pos);
    expect(jump(s, target)).toBe(true);
    expect(s.nav?.mandate).toBe(next.pacts?.active?.serial);
    expect(s.haul?.kind).toBe("sealed");
  }
  expect(s.nav?.index).toBe(target.index);
});

it("les treize quais publics restent accessibles depuis chacun des six systèmes", () => {
  for (const system of Object.keys(stars) as System[]) {
    for (const [star, index] of Object.values(docks)) {
      const { s, b } = pilot(system, false);
      expect(plotGoal(s, b, { star, index, label: "Quai" })).toBe(true);
      for (const next of route(system, star).slice(1)) {
        expect(objective(s.nav!).to).toBe(next);
        s.pos.copyFrom(s.target.pos);
        expect(jump(s)).toBe(true);
      }
      expect(s.nav).toMatchObject({ system: star, index });
    }
  }
});
