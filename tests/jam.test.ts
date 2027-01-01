import { expect, it } from "vitest";
import {
  assignVariant,
  jamMode,
  ownsMastery,
  type JamMode,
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
import { prepareVolley } from "../src/flight/manta";
import type { Shot } from "../src/flight/combat";
const bank: Legacy = {
  ...freshLegacy(),
  credits: 150,
  archives: ["jam", "repair"],
  nano: "weave",
  phaseShift: "veil",
  rupture: "burst",
};
const launch = (b: Legacy) =>
  depart(choose(createRun(123, "vanguard", b), 0), 0, b);
it("réserve un seul point au Stratège, indépendamment des trois autres maîtrises", () => {
  for (const b of [
    { ...bank, credits: 149 },
    { ...bank, archives: [] },
  ])
    expect(assignVariant(b, "purge")).toBe(b);
  const paid = assignVariant(bank, "purge"),
    classic = assignVariant(paid, "jam");
  expect(ownsMastery(bank, "jam")).toBe(false);
  expect(ownsMastery(classic, "jam")).toBe(true);
  expect(assignVariant(classic, "silence")).toEqual({
    ...bank,
    equipped: "jam",
    credits: 0,
    jammer: "silence",
  });
  expect(jamMode({ jammer: "unknown" as JamMode })).toBe("jam");
});
it("conserve les anciens vols et protège le défi du jour", () => {
  const b = assignVariant(bank, "silence"),
    run = launch(b);
  delete run.abilityKit!.jammer;
  expect(enterCombat(run, b).fight!.abilityInfo?.name).toBe("Brouillage");
  delete run.abilityKit;
  expect(enterCombat(run, b).fight!.mods!.jammer).toBe("jam");
  expect(
    enterCombat(depart(choose(dailyRun(), 0), 0, b), b).fight!.mods!.ability,
  ).toBeUndefined();
});
it("distingue lasers, visée, tirs hostiles et munitions du pilote", () => {
  for (const mode of masteries.jam.options) {
    const b = assignVariant(bank, mode),
      s = enterCombat(launch(b), b),
      f = s.fight!;
    f.beam = { source: 0, aim: s.pos.asArray(), charge: 0, burn: 0.6 };
    f.volley = prepareVolley(s, 0, 0);
    const times = f.enemies.map((e) => e.shot);
    for (const kind of [
      "plasma",
      "hostile",
      "missile",
      "laser",
      "shell",
    ] as Shot["kind"][])
      f.shots.push({
        kind,
        pos: s.pos.clone(),
        vel: s.vel.clone(),
        damage: 1,
        life: 1,
      });
    expect(f.activate(s)).toBe(true);
    expect(f.activate(s)).toBe(false);
    expect(f.shots.map((p) => p.kind)).toEqual([
      ...(mode === "silence" ? ["plasma", "hostile"] : []),
      "missile",
      "laser",
      "shell",
    ]);
    expect(Boolean(f.beam)).toBe(mode === "purge");
    expect(Boolean(f.volley)).toBe(mode === "purge");
    f.enemies.forEach((e, i) =>
      expect(e.shot).toBeCloseTo(
        times[i] + { jam: 4, purge: 0, silence: 8 }[mode],
      ),
    );
  }
});
it("reprend la dernière image de purge et redonne la charge au saut suivant", () => {
  const b = assignVariant(bank, "purge"),
    run = launch(b),
    s = enterCombat(run, b),
    f = s.fight!;
  f.activate(s);
  for (const e of f.enemies) e.shot = 20;
  const hit = () => ({
    kind: "hostile" as const,
    pos: s.pos.clone(),
    vel: s.vel.clone(),
    damage: 8,
    life: 1,
  });
  for (let n = 0; n < 358; n++) s.tick(newInput());
  f.shots.push(hit());
  const changed = assignVariant(b, "silence"),
    t = enterCombat(run, changed, structuredClone(snapshot(s))),
    g = t.fight!;
  expect(g.activate(t)).toBe(false);
  expect(g.abilityInfo?.name).toBe("Onde de purge");
  t.tick(newInput());
  expect(g.intercepted).toBe(1);
  expect(t.shield).toBe(100);
  g.shots.push(hit());
  t.tick(newInput());
  expect(g.activeJam).toBeUndefined();
  expect(t.shield).toBeLessThan(100);
  const next = enterCombat(
    depart(choose(finishSector(run, t, false), 0), 0, changed),
    changed,
  );
  expect(next.fight!.activate(next)).toBe(true);
  expect(next.fight!.skillTime).toBe(6);
});
it("laisse le premier plasma toucher sous Silence radio et retarde les salves suivantes", () => {
  const r = new EvasionSession("silence");
  r.tick({ ...newInput(), tap: true });
  const f = r.ship.fight!;
  for (let i = 1; i < 120; i++) r.tick(newInput());
  expect(f.shots).toHaveLength(5);
  expect(f.message).toBe("Salve en vol");
  f.activate(r.ship);
  for (let i = 0; i < 480; i++) r.tick(newInput());
  expect(r.trial.damage).toBe(26);
  expect(r.trial.salvos).toBe(1);
  expect(f.activeJam).toBeUndefined();
});
it("compare les salves à visée fixe et garde les bilans complets jusqu’à la sortie", () => {
  const r = new EvasionSession("jam");
  for (const mode of masteries.jam.options) {
    r.restart(mode);
    const f = r.ship.fight!;
    r.tick(newInput());
    expect(r.trial.ticks).toBe(0);
    expect(f.activate(r.ship)).toBe(false);
    for (let n = 0; n < 900; n++) {
      if (n === 120) f.activate(r.ship);
      r.tick({ ...newInput(), tap: n === 0 });
    }
    expect(r.finished).toBe(true);
    expect(r.trial.damage).toBe(52);
    expect(r.trial.salvos).toBe({ jam: 3, purge: 5, silence: 2 }[mode]);
    expect(r.trial.cleared).toBe({ jam: 5, purge: 15, silence: 0 }[mode]);
    expect(f.volley).toBeUndefined();
  }
  expect(r.scores.size).toBe(3);
  r.restart("purge");
  for (let n = 0; n < 900; n++) {
    if (n === 1) r.ship.fight!.activate(r.ship);
    r.tick({ ...newInput(), tap: n === 0 });
  }
  expect(r.trial.cleared).toBe(10);
  expect(r.trial.damage).toBe(78);
});
