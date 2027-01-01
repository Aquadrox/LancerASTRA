import { expect, it } from "vitest";
import {
  assignVariant,
  ownsMastery,
  phaseMode,
  type PhaseMode,
} from "../src/flight/talents";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import {
  choose,
  createRun,
  depart,
  freshLegacy,
  dailyRun,
  type Legacy,
} from "../src/flight/expedition";
import { newInput } from "../src/flight/model";
import { EvasionSession } from "../src/flight/evasion";
const bank: Legacy = {
  ...freshLegacy(),
  archives: ["phase", "rupture"],
  credits: 300,
};
const launch = (b: Legacy) =>
  depart(choose(createRun(123, "vanguard", b), 0), 0, b);

it("réserve un point au Déphasage, indépendant de Rupture", () => {
  const novice = { ...freshLegacy(), credits: 600 };
  expect(assignVariant(novice, "veil")).toBe(novice);
  const b = assignVariant(bank, "burst"),
    poor = { ...b, credits: 149 };
  expect(assignVariant(poor, "veil")).toBe(poor);
  expect(ownsMastery(b, "phase")).toBe(false);
  const veil = assignVariant(b, "veil");
  expect(veil).toMatchObject({
    credits: 0,
    equipped: "phase",
    phaseShift: "veil",
    rupture: "burst",
  });
  const free = assignVariant(veil, "phase");
  expect(ownsMastery(free, "phase")).toBe(true);
  expect(assignVariant(free, "refract")).toEqual({
    ...veil,
    phaseShift: "refract",
  });
  expect(assignVariant(free, "veil")).toEqual(veil);
  expect(phaseMode({ phaseShift: "unknown" as PhaseMode })).toBe("phase");
  expect(ownsMastery(assignVariant(bank, "phase"), "phase")).toBe(false);
});
it("réfracte une seule fois, sans dépasser le bouclier et sans protéger les collisions", () => {
  const b = assignVariant(bank, "refract"),
    s = enterCombat(launch(b), b),
    f = s.fight!;
  s.shield = s.specs.shield - 9;
  expect(f.activate(s)).toBe(true);
  expect(s.shield).toBe(s.specs.shield);
  expect(f.skillTime).toBe(1.5);
  f.incoming(s, 40, s.forward);
  expect(s.shield).toBe(s.specs.shield);
  s.damage(15);
  expect(s.shield).toBe(s.specs.shield - 15);
  expect(f.activate(s)).toBe(false);
  s.tick({ ...newInput(), fire: true });
  expect(f.shots.length).toBeGreaterThan(0);
  for (let n = 0; n < 91; n++) s.tick(newInput());
  expect(f.activePhase).toBeUndefined();
  const before = s.shield;
  f.incoming(s, 10, s.forward);
  expect(s.shield).toBeCloseTo(before - 10);
});
it("suspend laser, missiles et drones sans supprimer les projectiles déjà lancés", () => {
  const b = assignVariant(bank, "veil");
  const run = depart(choose(createRun(123, "alcyon", b), 0), 0, b);
  const s = enterCombat(run, b),
    f = s.fight!;
  s.tick({ ...newInput(), fire: true });
  const shots = f.shots.length;
  expect(shots).toBeGreaterThan(0);
  f.lock = 1;
  const missiles = f.missiles;
  f.activate(s);
  f.cooldown = f.droneDelay = 0;
  const input = { ...newInput(), fire: true, missile: true };
  s.tick(input);
  expect(f.shots.length).toBe(shots);
  expect(f.missiles).toBe(missiles);
  expect(input.missile).toBe(false);
  expect(f.droneState).toBe("En attente");
  f.skillTime = 0.01;
  s.tick(input);
  expect(f.shots.length).toBeGreaterThan(shots);
});
it("conserve la protection à la reprise, au saut et laisse les anciens vols et le défi intacts", () => {
  const b = assignVariant(bank, "veil"),
    run = launch(b),
    s = enterCombat(run, b);
  s.fight!.activate(s);
  s.tick(newInput());
  const changed = assignVariant(b, "refract");
  const restored = enterCombat(run, changed, structuredClone(snapshot(s)));
  expect(restored.fight!.activePhase?.name).toBe("Évanescence");
  expect(restored.fight!.skillTime).toBe(s.fight!.skillTime);
  expect(restored.fight!.activate(restored)).toBe(false);
  const next = enterCombat(
    depart(choose(finishSector(run, restored, false), 0), 0, changed),
    changed,
  );
  expect(next.fight!.activate(next)).toBe(true);
  expect(next.fight!.skillTime).toBe(5);
  delete run.abilityKit!.phaseShift;
  expect(enterCombat(run, b).fight!.abilityInfo?.name).toBe("Déphasage");
  delete run.abilityKit;
  expect(enterCombat(run, b).fight!.abilityInfo?.name).toBe("Déphasage");
  expect(
    enterCombat(depart(choose(dailyRun(), 0), 0, b), b).fight!.abilityInfo,
  ).toBeUndefined();
});
it("attend le clic, verrouille le point visé et permet quatre esquives sans achat ni compétence", () => {
  const r = new EvasionSession("phase"),
    f = r.ship.fight!,
    i = newInput();
  for (let n = 0; n < 120; n++) r.tick(i);
  expect(r.trial.remaining).toBe(9);
  expect(r.ship.shield).toBe(60);
  expect(f.activate(r.ship)).toBe(false);
  i.tap = true;
  r.tick(i);
  const aim = r.ship.pos.asArray();
  expect(f.beam?.aim).toEqual(aim);
  i.keys.add("right");
  for (let n = 0; n < 25; n++) r.tick(i);
  expect(f.beam?.aim).toEqual(aim);
  expect(r.ship.pos.asArray()).not.toEqual(aim);
  for (let n = 0; n < 540; n++) r.tick(i);
  expect(f.shots.length).toBe(0);
  expect(r.trial.outcomes).toEqual(Array(4).fill("Esquivé"));
  expect(r.trial.damage).toBe(0);
  expect(r.trial.protectedDamage).toBe(0);
  expect(r.scores.size).toBe(1);
});
it("mesure les rayons partiels, sépare les scores et ne remplace pas un essai terminé en cas de perte", () => {
  const r = new EvasionSession("phase");
  for (const mode of ["phase", "refract", "veil"] as const) {
    r.restart(mode);
    const i = newInput();
    i.fire = true;
    for (let n = 0; n < 540; n++) {
      if (n === 78) expect(r.ship.fight!.activate(r.ship)).toBe(true);
      r.tick(i);
    }
    expect(r.finished).toBe(true);
    expect(r.trial.avoided).toBe(mode === "refract" ? 1 : 2);
    expect(r.trial.restored).toBe(mode === "refract" ? 30 : 0);
    expect(r.trial.damage + r.trial.protectedDamage).toBeCloseTo(102);
  }
  expect(r.scores.size).toBe(3);
  const previous = r.trial;
  expect(previous.outcomes[2]).toBe("Touché");
  expect(previous.damage).toBeLessThan(r.scores.get("phase")!.damage);
  r.restart("veil");
  r.ship.hull = 0;
  r.tick(newInput());
  expect(r.interrupted).toBe(true);
  expect(r.scores.get("veil")).toBe(previous);
});
