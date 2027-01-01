import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { alertKind } from "../src/flight/alerts";
import { enterCombat, snapshot, finishSector } from "../src/flight/checkpoint";
import { patrol } from "../src/flight/combat";
import {
  choose,
  createRun,
  dailyRun,
  depart,
  destinations,
  freshLegacy,
  mantaAvailable,
  settle,
  offers,
  switchTech,
} from "../src/flight/expedition";
import { allCraft } from "../src/flight/fleet";
import {
  arrivalDelay,
  entryPoint,
  mantaId,
  safeEntry,
  volleyDelay,
  volleyRays,
} from "../src/flight/manta";
import { newInput, type ShipState } from "../src/flight/model";

const bank = freshLegacy();
const map = choose(createRun(123), 0);
const challenge = depart(map, 1, bank, "manta");

function battleUntil(s: ShipState, done: () => boolean) {
  const input = newInput();
  input.keys.add("assist");
  input.fire = true;
  for (let i = 0; i < 4500; i++) {
    input.missile = s.fight!.lock === 1 && !s.fight!.reload;
    const status = s.tick(input);
    if (status !== "flight") return status;
    if (done()) return "flight";
  }
  throw Error("Combat bloqué");
}
function betweenWaves() {
  const s = enterCombat(challenge, bank);
  expect(battleUntil(s, () => !!s.fight!.arrival)).toBe("flight");
  return s;
}
function charging() {
  const s = betweenWaves();
  expect(battleUntil(s, () => !!s.fight!.volley)).toBe("flight");
  return s;
}
function resume(s: ShipState) {
  return enterCombat(challenge, bank, structuredClone(snapshot(s)));
}
it("propose le défi sur les routes dangereuses selon la graine et la profondeur sans changer les autres tirages", () => {
  expect(mantaAvailable(map)).toBe(true);
  expect(mantaAvailable(switchTech(map, "ember"))).toBe(true);
  expect(depart(map, 0, bank, "manta")).toBe(map);
  const base = depart(map, 1);
  expect(base.path[0].credits).toBe(165);
  expect(challenge.path[0]).toEqual({
    ...base.path[0],
    credits: 255,
    manta: true,
  });
  expect(offers(challenge)).toEqual(offers(base));
  const absent = choose(createRun(36721), 0);
  expect(depart(absent, 1, bank, "manta")).toBe(absent);
  expect(mantaAvailable(choose(dailyRun(), 0))).toBe(false);
  const counts = [0, 0, 0, 0, 0];
  for (let seed = 0; seed < 500; seed++) {
    for (let n = 0; n < 5; n++) {
      const candidate = { ...map, seed, path: Array(n).fill(base.path[0]) };
      if (mantaAvailable(candidate)) counts[n]++;
    }
  }
  expect(counts[0]).toBeGreaterThan(100);
  for (let i = 1; i < 4; i++) expect(counts[i]).toBeGreaterThan(counts[i - 1]);
  expect(counts[4]).toBe(0);
  expect(destinations(map)[1]).toEqual(base.path[0]);
});
it("conserve le combat d’origine après reprise sans défi et sans prime", () => {
  const plain = depart(map, 1);
  const s = enterCombat(plain, bank);
  const saved = structuredClone(snapshot(s));
  delete saved.combat.arrival;
  delete saved.combat.volley;
  const old = enterCombat(plain, bank, saved);
  expect(old.fight!.total).toBe(4);
  expect(battleUntil(old, () => !!old.fight!.arrival)).toBe("success");
  expect(finishSector(plain, old, false).cargo).toBe(165);
});
it("annonce une position libre et la recalcule si le pilote rejoint la balise", () => {
  const s = betweenWaves(),
    f = s.fight!;
  expect(f.kills).toBe(3);
  expect(f.total).toBe(5);
  expect(f.enemies).toHaveLength(0);
  expect(alertKind(s)).toBe("arrival");
  expect(f.arrival!.at - f.time).toBeCloseTo(arrivalDelay);
  expect(f.goal.name).toBe("Manta");
  expect(safeEntry(s, f.goal.pos)).toBe(true);
  const t = resume(s),
    g = t.fight!;
  expect(g.arrival).toEqual(f.arrival);
  t.pos.copyFrom(g.goal.pos);
  t.vel.setAll(0);
  t.throttle = 0;
  for (let i = 0; i < 158; i++) t.tick(newInput());
  expect(g.arrival!.at).toBeGreaterThan(f.arrival!.at);
  expect(g.enemies).toHaveLength(0);
  expect(safeEntry(t, g.goal.pos)).toBe(true);
  for (const body of t.bodies.slice(-45)) {
    t.pos.copyFrom(body.pos);
    const p = entryPoint(t, patrol, 22);
    expect(safeEntry(t, p)).toBe(true);
    expect(V.Distance(p, patrol)).toBeLessThan(800);
  }
});
it("la salve garde son point de visée après suspension et les cinq projectiles suivent les lignes annoncées", () => {
  const s = charging(),
    f = s.fight!;
  expect(alertKind(s)).toBe("manta");
  expect(f.volley!.fireAt - f.time).toBeCloseTo(volleyDelay);
  expect(f.focus!.id).toBe(mantaId);
  const stage = structuredClone(snapshot(s));
  const t = enterCombat(challenge, bank, stage);
  const guide = newInput();
  guide.keys.add("assist");
  guide.keys.add("right");
  for (let i = 0; i < 95; i++) t.tick(guide);
  expect(t.fight!.volley).toEqual(stage.combat.volley);
  expect(t.fight!.shots.some((p) => p.tint === "manta")).toBe(false);
  for (let i = 0; i < 3 && t.fight!.volley; i++) t.tick(guide);
  const shots = t.fight!.shots.filter((p) => p.tint === "manta");
  expect(shots).toHaveLength(5);
  const rays = volleyRays(t.fight!.focus!, stage.combat.volley!);
  shots.forEach((p, i) =>
    expect(V.Distance(p.vel.normalizeToNew(), rays[i])).toBeLessThan(1e-6),
  );
  const u = resume(t);
  expect(u.fight!.volley).toBeUndefined();
  for (let i = 0; i < 90; i++) u.tick(guide);
  expect(
    u.fight!.shots.filter((p) => p.tint === "manta").length,
  ).toBeLessThanOrEqual(5);
  expect(u.fight!.impact?.at).toBe(stage.combat.impact?.at);
});
it("le brouillage interrompt la visée et la destruction ne rappelle pas Manta", () => {
  const s = charging(),
    f = s.fight!;
  f.mods!.ability = "jam";
  expect(f.activate(s)).toBe(true);
  expect(f.volley).toBeUndefined();
  expect(battleUntil(s, () => !!f.focus?.boss)).toBe("flight");
  expect(f.kills).toBe(4);
  const t = resume(s);
  expect(t.fight!.focus?.boss).toBe(true);
  expect(finishSector(challenge, t, true).cargo).toBe(0);
  expect(battleUntil(t, () => !!t.fight!.arrival)).toBe("success");
  expect(t.fight!.kills).toBe(5);
  expect(t.fight!.pickups.filter((p) => p.core)).toHaveLength(1);
  const end = finishSector(challenge, t, false);
  expect(end.cargo).toBe(255);
  expect(settle(end, bank, false).bank.credits).toBe(255);
});
it("les huit coques peuvent esquiver les cinq tirs de Manta en translation", () => {
  for (const craft of allCraft) {
    const run = depart(choose(createRun(123, craft), 0), 1, bank, "manta");
    const s = enterCombat(run, bank);
    expect(battleUntil(s, () => !!s.fight!.volley)).toBe("flight");
    const f = s.fight!;
    const stay = enterCombat(run, bank, structuredClone(snapshot(s)));
    const hold = newInput();
    hold.keys.add("assist");
    const evade = newInput();
    evade.keys.add("assist");
    evade.keys.add("right");
    const contact = f.impact?.at;
    for (let i = 0; i < 190; i++) {
      s.tick(evade);
      stay.tick(hold);
    }
    expect(f.impact?.at, craft).toBe(contact);
    expect(stay.fight!.impact?.at, craft).not.toBe(contact);
  }
});
