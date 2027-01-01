import { expect, it } from "vitest";
import {
  assignVariant,
  ownsMastery,
  siphonMode,
  type SiphonMode,
  masteries,
} from "../src/flight/talents";
import {
  choose,
  createRun,
  depart,
  dailyRun,
  freshLegacy,
  type Legacy,
} from "../src/flight/expedition";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import { EvasionSession } from "../src/flight/evasion";
import { newInput } from "../src/flight/model";
import { allCraft, magazine, type Craft } from "../src/flight/fleet";
const bank: Legacy = {
  ...freshLegacy(),
  credits: 150,
  archives: ["salvage"],
  nano: "weave",
  phaseShift: "veil",
  rupture: "burst",
  jammer: "purge",
};
const launch = (b: Legacy, craft: Craft = "vanguard") =>
  depart(choose(createRun(123, craft, b), 0), 0, b);
it("réserve un point à l’Explorateur, sans modifier les quatre autres maîtrises", () => {
  for (const b of [
    { ...bank, credits: 149 },
    { ...bank, archives: [] },
  ])
    expect(assignVariant(b, "stock")).toBe(b);
  const paid = assignVariant(bank, "stock"),
    classic = assignVariant(paid, "salvage");
  expect(ownsMastery(bank, "salvage")).toBe(false);
  expect(ownsMastery(classic, "salvage")).toBe(true);
  expect(assignVariant(classic, "capacitor")).toEqual({
    ...bank,
    equipped: "salvage",
    credits: 0,
    siphon: "capacitor",
  });
  expect(siphonMode({ siphon: "unknown" as SiphonMode })).toBe("salvage");
});
it("préserve le Siphon classique dans les anciens vols et les règles du défi", () => {
  const b = assignVariant(bank, "stock"),
    run = launch(b);
  delete run.abilityKit!.siphon;
  const old = enterCombat(run, b);
  old.shield = 10;
  old.fight!.missiles = 0;
  old.fight!.activate(old);
  expect([old.shield, old.fight!.missiles]).toEqual([55, 2]);
  delete run.abilityKit;
  expect(enterCombat(run, b).fight!.mods!.siphon).toBe("salvage");
  expect(
    enterCombat(depart(choose(dailyRun(), 0), 0, b), b).fight!.mods!.ability,
  ).toBeUndefined();
});
it("plafonne les gains sur chaque coque avec Arsenal et refuse une activation inutile", () => {
  for (const craft of allCraft) {
    for (const mode of masteries.salvage.options) {
      const b = assignVariant({ ...bank, paths: ["salvo"] }, mode),
        s = enterCombat(launch(b, craft), b),
        f = s.fight!;
      const cap = magazine(craft) + 1;
      expect(f.missiles).toBe(cap);
      expect(f.activate(s)).toBe(false);
      expect(f.skillUsed).toBe(false);
      s.shield -= 9;
      f.missiles--;
      expect(f.activate(s)).toBe(true);
      expect(f.shieldGain).toBe(mode === "stock" ? 0 : 9);
      expect(f.missileGain).toBe(mode === "capacitor" ? 0 : 1);
      expect(s.shield).toBe(s.specs.shield - (mode === "stock" ? 9 : 0));
      expect(f.missiles).toBe(cap - (mode === "capacitor" ? 1 : 0));
      expect(f.activate(s)).toBe(false);
    }
  }
});
it("conserve la réserve, la charge dépensée et la variante de départ au saut", () => {
  const b = assignVariant(bank, "stock"),
    run = launch(b),
    s = enterCombat(run, b),
    f = s.fight!;
  f.missiles = 0;
  f.reload = 1.2;
  f.activate(s);
  const changed = assignVariant(b, "capacitor"),
    t = enterCombat(run, changed, structuredClone(snapshot(s))),
    g = t.fight!;
  expect(g.activate(t)).toBe(false);
  expect(g.abilityInfo?.name).toBe("Réarmement");
  expect([g.missiles, g.reload, g.missileGain]).toEqual([4, 1.2, 4]);
  const next = enterCombat(
    depart(choose(finishSector(run, t, false), 0), 0, changed),
    changed,
  );
  expect(next.fight!.missiles).toBe(4);
  expect(next.fight!.activate(next)).toBe(true);
  expect(next.fight!.missiles).toBe(6);
});
it("exige le départ et le verrouillage, bloque les canons et respecte le rechargement", () => {
  const r = new EvasionSession("stock"),
    s = r.ship,
    f = s.fight!;
  r.tick({ ...newInput(), missile: true });
  expect(r.trial.started).toBe(false);
  expect(f.activate(s)).toBe(false);
  r.tick({ ...newInput(), tap: true });
  f.activate(s);
  r.tick({ ...newInput(), fire: true, missile: true });
  expect(f.missiles).toBe(4);
  for (let i = 0; i < 60; i++) r.tick({ ...newInput(), fire: true });
  expect(f.shots).toHaveLength(0);
  expect(f.lock).toBe(1);
  expect(f.canInterrupt(s)).toBe(true);
  const z = f.focus!.pos.z;
  f.focus!.pos.z += 450;
  expect(f.canInterrupt(s)).toBe(false);
  f.focus!.pos.z = z;
  expect(f.events.filter((event) => event === "siphon")).toHaveLength(1);
  for (let n = 0; n < 2; n++) r.tick({ ...newInput(), missile: true });
  expect(f.missiles).toBe(3);
  expect(f.canInterrupt(s)).toBe(false);
  for (let i = 0; i < 50; i++) r.tick(newInput());
  expect(r.trial.outcomes).toEqual(["Interrompu"]);
  expect(f.kills).toBe(0);
  expect(f.focus?.hp).toBe(f.focus?.max);
});
it("compare les charges en dix secondes et isole les interruptions de la simulation", () => {
  const r = new EvasionSession("stock");
  for (const mode of masteries.salvage.options) {
    r.restart(mode);
    const f = r.ship.fight!;
    for (let n = 0; n < 600; n++) {
      if (n === 1) f.activate(r.ship);
      r.tick({
        ...newInput(),
        tap: n === 0,
        missile: !!f.beam && f.beam.charge > 1 && !f.reload && f.missiles > 0,
      });
    }
    expect(r.finished).toBe(true);
    expect(r.trial.damage).toBe(
      { salvage: 51, stock: 0, capacitor: 102 }[mode],
    );
    expect(r.trial.outcomes).toHaveLength(4);
    expect(r.trial.supplied).toBe({ salvage: 2, stock: 4, capacitor: 0 }[mode]);
    expect(r.trial.avoided).toBe(r.trial.launched);
    expect(f.missiles).toBe(0);
  }
  expect(r.scores.size).toBe(3);
  r.restart("stock");
  expect(r.trial.launched).toBe(0);
  expect(r.ship.fight!.skillUsed).toBe(false);
});
