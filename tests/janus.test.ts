import { it, expect } from "vitest";
import {
  enterSector,
  enterCombat,
  snapshot,
  sectorSave,
  finishSector,
} from "../src/flight/checkpoint";
import { newInput, type ShipState } from "../src/flight/model";
import {
  type System,
  network,
  surveyIndex,
  jump,
  technology,
} from "../src/flight/atlas";
import { freshLegacy, type Legacy, createRun } from "../src/flight/expedition";
import {
  book,
  briefs,
  offersAt,
  accept,
  resolve,
  current,
  result,
  returnCourse,
  afterBattle,
  abandon,
  encounter,
  bonus,
  decisionAt,
  visiblePods,
  rescueDial,
  synchronize,
  objectiveFor,
  chapters,
} from "../src/flight/pacts";
import { waypoint } from "../src/flight/missions";
function legacy(choice: 0 | 1): Legacy {
  const base = freshLegacy();
  return {
    ...base,
    network: { ...network(base), seed: 77 },
    pacts: {
      history: [],
      serial: 9,
      story: chapters.slice(0, 3).map((id) => ({
        id,
        choice,
        title: id,
        pay: 200,
        decision: "0.9",
        delta: "",
        after: "",
      })),
    },
  };
}
function visit(s: ShipState, system: System, index = 2) {
  s.nav = { system, index, seed: 77 };
  s.vel.setAll(0);
  s.pos.copyFrom(s.target.pos);
}
function travel(s: ShipState, b: Legacy) {
  const goal = objectiveFor(current(b)!, !!b.pacts?.active?.ready);
  for (let i = 0; i < 6; i++) {
    const input = newInput();
    input.cruise = true;
    for (let j = 0; j < 4200 && !s.dockable; j++) s.tick(input, b.network);
    expect(s.dockable).toBe(true);
    if (s.nav?.system === goal.star) return;
    expect(jump(s)).toBe(true);
    s.nav!.index = waypoint(s.nav!.system, goal);
  }
  throw Error("Itinéraire sans arrivée");
}
function sync(s: ShipState, b: Legacy) {
  for (let i = 0; i < 240 && !rescueDial(s, b)?.hit; i++) s.tick(newInput());
  expect(rescueDial(s, b)?.hit).toBe(true);
  return synchronize(s, b);
}
it.each([0, 1] as const)(
  "reprend l’acte III (%i), suit chaque passage jusqu’aux trois capsules et retrace le retour",
  (choice) => {
    const start = legacy(choice);
    let s = enterSector(start);
    visit(s, "umbra");
    expect(offersAt(start, "refuge")).toContain("echoes");
    expect(accept(s, start, "janus")).toBe(start);
    let b = accept(s, start, "echoes");
    expect(objectiveFor(current(b)!, false).star).toBe(
      choice ? "lyr" : "voile",
    );
    expect(resolve(s, b, 0)).toBe(b);
    expect(synchronize(s, b)).toBe(b);
    travel(s, b);
    expect(visiblePods(s, b)).toBe(0);
    expect(decisionAt(s, b)).toBe("Synchroniser");
    s.time = 36;
    b = synchronize(s, b);
    expect(rescueDial(s, b)?.retry).toBe(1);
    expect(synchronize(s, b)).toBe(b);
    for (let i = 1; i <= 3; i++) {
      b = sync(s, b);
      expect(b.pacts?.active?.rescued).toBe(i);
      expect(synchronize(s, b)).toBe(b);
      const dial = rescueDial(s, b);
      b = structuredClone(b);
      s = enterSector(b, structuredClone(sectorSave(s)));
      expect(rescueDial(s, b)).toEqual(dial);
    }
    expect(visiblePods(s, b)).toBeUndefined();
    expect(s.nav?.mandate).toBe(b.pacts?.active?.serial);
    expect(resolve(s, b, 0)).toBe(b);
    travel(s, b);
    expect(decisionAt(s, b)).toBe("Choisir une issue");
    const next = resolve(s, b, choice);
    expect(next.credits).toBe(result(s, b, choice)!.pay);
    expect(offersAt(next, "refuge")).toContain("janus");
    expect(resolve(s, next, choice)).toBe(next);
    expect(book(next).story.slice(0, 3)).toEqual(book(start).story);
  },
);
it("élargit la fenêtre après chaque erreur et permet un détour, sans rendre le contrat obligatoire", () => {
  let b = legacy(0);
  const s = enterSector(b);
  visit(s, "umbra");
  b = accept(s, b, "echoes");
  visit(s, "voile", surveyIndex);
  for (let i = 0; i < 3; i++) {
    s.time = i * 3.6;
    b = synchronize(s, b);
  }
  s.time += 0.51;
  expect(rescueDial(s, b)?.hit).toBe(true);
  b = synchronize(s, b);
  visit(s, "oris", surveyIndex);
  expect(synchronize(s, b)).toBe(b);
  expect(visiblePods(s, b)).toBeUndefined();
  visit(s, "voile", surveyIndex);
  expect(visiblePods(s, b)).toBe(1);
  const lost = abandon(s, b);
  expect(lost.credits).toBe(0);
  expect(offersAt(lost, "refuge")).toContain("echoes");
  expect(book(lost).story).toEqual(book(b).story);
});
function finale(choice: 0 | 1) {
  let b = legacy(0);
  const s = enterSector(b);
  visit(s, "umbra");
  b = accept(s, b, "echoes");
  visit(s, "voile", surveyIndex);
  for (let i = 0; i < 3; i++) b = sync(s, b);
  visit(s, "umbra");
  b = resolve(s, b, choice);
  expect(accept(s, b, "janus", createRun(1))).toBe(b);
  b = accept(s, b, "janus");
  visit(s, "umbra", surveyIndex);
  const run = encounter(s, b)!;
  return { s, b, run };
}
it.each([0, 1] as const)(
  "combat, reprise en plein laser et bénéfices de l’épilogue %i",
  (choice) => {
    const { s, b, run } = finale(choice);
    expect(run.path[0].janus).toBe(choice ? "breach" : "jam");
    let ship = enterCombat(run, b);
    const input = newInput();
    input.keys.add("assist");
    input.fire = true;
    let status = "flight",
      saved = false,
      salvo = false;
    for (let i = 0; status === "flight" && i < 60 * 100; i++) {
      const f = ship.fight!;
      if (f.focus?.boss) {
        expect(f.focus.max).toBe(choice ? 675 : 900);
        if (f.shots.some((p) => p.kind === "plasma")) salvo = true;
        if (!salvo && !f.janusBeam) input.fire = false;
        else input.fire = true;
        if (f.beam && !saved) {
          const savedState = snapshot(ship);
          expect(savedState.combat.beam).not.toBe(f.beam);
          ship = enterCombat(run, b, savedState);
          expect(ship.fight!.splitAt).toBeDefined();
          expect(ship.fight!.beam).not.toBe(savedState.combat.beam);
          expect(ship.fight?.beam).toEqual(f.beam);
          saved = true;
        }
        if (f.warning || f.beam) input.keys.add("left");
        else input.keys.delete("left");
      }
      status = ship.tick(input);
    }
    expect({ salvo, saved, status }).toEqual({
      salvo: true,
      saved: true,
      status: "success",
    });
    const end = afterBattle(b, finishSector(run, ship, false), false);
    const original = sectorSave(s);
    const plotted = returnCourse(end, run, original)!;
    expect(plotted.flight.nav?.index).toBe(2);
    expect(plotted.flight.nav?.mandate).toBe(b.pacts?.active?.serial);
    expect(original.flight.nav?.index).toBe(surveyIndex);
    expect(returnCourse(b, run, original)).toBe(original);
    expect(afterBattle(end, run, true)).toBe(end);
    expect(resolve(s, end, choice)).toBe(end);
    visit(s, "umbra");
    const done = resolve(s, end, choice);
    expect(book(done).story).toHaveLength(5);
    expect(offersAt(done, "refuge")).not.toContain("janus");
    expect(bonus(done, briefs(done).outbound)).toBe(choice ? 60 : 0);
    expect(bonus(done, briefs(done).masks)).toBe(40);
    expect(technology(done).repair).toBe(!choice);
    const pilot = enterSector(done, sectorSave(s));
    pilot.hull = 75;
    pilot.hit = 0.5;
    for (let i = 0; i < 30; i++) pilot.tick(newInput());
    expect(pilot.hull).toBeCloseTo(75, 1);
    for (let i = 0; i < 60; i++) pilot.tick(newInput());
    expect(pilot.hull).toBeCloseTo(choice ? 75 : 76, 1);
    expect(resolve(s, done, choice)).toBe(done);
  },
);
it("la perte de Janus ne modifie pas les quatre actes précédents et un ancien combat ne peut pas valider le suivant", () => {
  const { s, b, run } = finale(1);
  expect(abandon(s, b, run)).toBe(b);
  const lost = afterBattle(b, run, true);
  expect(book(lost).story).toHaveLength(4);
  visit(s, "umbra");
  const next = accept(s, lost, "janus");
  expect(afterBattle(next, run, false)).toBe(next);
  expect(next.pacts?.active?.ready).toBeFalsy();
});
