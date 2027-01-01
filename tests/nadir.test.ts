import { it, expect } from "vitest";
import {
  choose,
  createRun,
  depart,
  dailyRun,
  freshLegacy,
  nadirAvailable,
  offers,
} from "../src/flight/expedition";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import { newInput, type ShipState } from "../src/flight/model";
import { alertKind } from "../src/flight/alerts";
import { safeEntry } from "../src/flight/manta";

const bank = freshLegacy(),
  map = choose(createRun(123), 0),
  plain = depart(map, 0),
  run = depart(map, 0, bank, "nadir");
function fly(s: ShipState, until = () => false) {
  const i = newInput();
  i.keys.add("assist");
  i.fire = true;
  for (let frame = 0; frame < 5400; frame++) {
    const result = s.tick(i);
    if (result !== "flight" || until()) return result;
  }
  throw Error("Vol bloqué");
}
function resume(s: ShipState) {
  return enterCombat(run, bank, structuredClone(snapshot(s)));
}
it("réserve Nadir à une patrouille des trois premiers sauts, sans changer les tirages", () => {
  expect(run.path[0]).toEqual({ ...plain.path[0], credits: 250, nadir: true });
  expect(offers(run)).toEqual(offers(plain));
  expect(depart(map, 1, bank, "nadir")).toBe(map);
  expect(nadirAvailable(choose(dailyRun(), 0))).toBe(false);
  expect(nadirAvailable({ ...map, path: run.path })).toBe(false);
  for (let level = 1; level < 5; level++) {
    const later = { ...map, path: Array(level).fill(plain.path[0]) };
    expect(nadirAvailable(later)).toBe(level < 3);
    if (level >= 3) expect(depart(later, 0, bank, "nadir")).toBe(later);
  }
});
it("termine une ancienne patrouille au premier noyau sans renfort", () => {
  const saved = structuredClone(snapshot(enterCombat(plain, bank)));
  delete saved.combat.nadir;
  const s = enterCombat(plain, bank, saved);
  expect(fly(s, () => !!s.fight!.arrival)).toBe("success");
  expect(s.fight!.kills).toBe(2);
  expect(finishSector(plain, s, false).cargo).toBe(100);
});
it("respecte le choix de passer l’archive et ne la redépose pas après Nadir", () => {
  const s = enterCombat(run, bank),
    f = s.fight!;
  expect(fly(s, () => f.searching)).toBe("flight");
  f.selectNext();
  expect(f.goal.name).toBe("Balise de Nadir");
  expect(fly(s, () => !!f.arrival)).toBe("flight");
  expect(f.archive).toBeUndefined();
  expect(fly(s, () => f.nadir === "cleared")).toBe("flight");
  expect(f.pickups.filter((p) => p.core)).toHaveLength(1);
  expect(f.goal.name).toBe("Noyau");
  expect(f.archive).toBeUndefined();
  expect(fly(s)).toBe("success");
  expect(finishSector(run, s, false).recoveredSkills).toBeUndefined();
});
it("reprend les trois arrivées, le laser et le noyau sans dupliquer le butin", () => {
  let s = enterCombat(run, bank);
  for (const [phase, name, kills] of [
    ["approach", "Nadir", 2],
    ["escort", "Drone de Nadir", 2],
    ["laser", "Nadir", 3],
  ] as const) {
    expect(fly(s, () => !!s.fight!.arrival)).toBe("flight");
    const old = s.fight!;
    s = resume(s);
    const f = s.fight!;
    expect(f.arrival).toEqual(old.arrival);
    expect(f.nadir).toBe(phase);
    expect(f.kills).toBe(kills);
    expect(f.total).toBe(4);
    expect(f.archived).toBe(run.path[0].archive);
    expect(f.pickups.some((p) => p.core)).toBe(false);
    expect(alertKind(s)).toBe("arrival");
    expect(f.goal.name).toBe(name);
    expect(safeEntry(s, f.goal.pos)).toBe(true);
    expect(fly(s, () => !!f.focus)).toBe("flight");
    expect(f.focus?.name).toBe(name);
    expect(f.focus!.hp / f.focus!.max).toBe(phase === "laser" ? 0.5 : 1);
    expect(f.enemies).toHaveLength(1);
  }
  expect(fly(s, () => !!s.fight!.beam)).toBe("flight");
  const charging = resume(s);
  expect(charging.fight!.beam).toEqual(s.fight!.beam);
  expect(alertKind(charging)).toBe("charge");
  expect(fly(charging, () => charging.fight!.nadir === "cleared")).toBe(
    "flight",
  );
  const end = resume(charging);
  expect(end.fight!.kills).toBe(4);
  expect(end.fight!.beam).toBeUndefined();
  expect(end.fight!.pickups.filter((p) => p.core)).toHaveLength(1);
  expect(finishSector(run, end, true).cargo).toBe(0);
  expect(fly(end)).toBe("success");
  expect(finishSector(run, end, false)).toMatchObject({
    cargo: 250,
    kills: 4,
    recoveredSkills: [run.path[0].archive],
  });
});
