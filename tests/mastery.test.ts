import { expect, it } from "vitest";
import {
  choose,
  depart,
  createRun,
  freshLegacy,
  dailyRun,
  type Legacy,
} from "../src/flight/expedition";
import {
  assignRupture,
  buy,
  specialize,
  equip,
  ownsMastery,
  ruptureMode,
} from "../src/flight/talents";
import { enterCombat, finishSector, snapshot } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
const profile: Legacy = {
  ...freshLegacy(),
  credits: 150,
  archives: ["rupture", "phase"],
};
const launch = (b: Legacy) =>
  depart(choose(createRun(123, "vanguard", b), 0), 0, b);
it("exige une compétence connue et le prix d'un seul point", () => {
  const novice = { ...freshLegacy(), credits: 600 };
  expect(assignRupture(novice, "burst")).toBe(novice);
  const trained = specialize(buy(buy(novice, 0), 0), "breech");
  const short = { ...trained, credits: 149 };
  expect(assignRupture(short, "sustain")).toBe(short);
  expect(assignRupture(trained, "burst")).toMatchObject({
    credits: 0,
    equipped: "rupture",
    rupture: "burst",
    paths: ["breech"],
  });
  expect(ownsMastery(assignRupture(trained, "base"))).toBe(false);
  expect(ruptureMode(trained)).toBe("base");
});
it("une archive permet l’achat puis les réaffectations gratuites sans créer de crédits", () => {
  const first = assignRupture(profile, "sustain");
  expect(first.credits).toBe(0);
  expect(assignRupture(first, "sustain")).toBe(first);
  const free = assignRupture(first, "base");
  expect(ownsMastery(free)).toBe(true);
  const other = equip(free, "phase");
  const second = assignRupture(other, "burst");
  expect(second).toEqual({ ...first, rupture: "burst" });
  expect(assignRupture(second, "sustain")).toEqual(first);
  expect(profile.credits).toBe(150);
});
for (const [mode, seconds, factor, heat] of [
  ["base", 4, 1.6, 1],
  ["burst", 2.5, 2.2, 1.3],
  ["sustain", 6, 1.4, 0.6],
] as const) {
  it(
    mode +
      " modifie seulement les tirs principaux et expire après la durée prévue",
    () => {
      const b = assignRupture(profile, mode),
        run = launch(b);
      for (const gun of [0, 1]) {
        const s = enterCombat(run, b),
          control = enterCombat(run, b),
          f = s.fight!,
          g = control.fight!;
        f.gun = g.gun = gun;
        f.lock = g.lock = 1;
        expect(f.activate(s)).toBe(true);
        expect(f.skillTime).toBe(seconds);
        const input = { ...newInput(), fire: true, missile: true };
        s.tick({ ...input });
        control.tick({ ...input });
        expect(f.heat).toBeCloseTo(g.heat * heat);
        expect(f.shots.at(-1)!.damage).toBeCloseTo(
          g.shots.at(-1)!.damage * factor,
        );
        expect(f.shots.at(-1)!.tint).toBe(
          mode === "base" ? g.weapon.tint : mode,
        );
        expect(f.shots.find((p) => p.kind === "missile")?.damage).toBe(82);
        for (let n = 1; n < seconds * 60 + 1; n++) s.tick(newInput());
        expect(f.activeRupture).toBeUndefined();
        expect(f.activate(s)).toBe(false);
        s.tick({ ...newInput(), fire: true });
        expect(f.shots.at(-1)!.damage).toBeCloseTo(g.shots.at(-1)!.damage);
      }
    },
  );
}
it("reprend la même variante, même après réaffectation au quai, et réarme au secteur suivant", () => {
  const b = assignRupture(profile, "sustain"),
    run = launch(b),
    s = enterCombat(run, b);
  s.fight!.activate(s);
  s.tick({ ...newInput(), fire: true });
  const other = equip(assignRupture(b, "burst"), "phase");
  const restored = enterCombat(run, other, structuredClone(snapshot(s)));
  expect(restored.fight!.abilityInfo?.name).toBe("Tir soutenu");
  expect(restored.fight!.shots[0].tint).toBe("sustain");
  expect(restored.fight!.skillTime).toBe(s.fight!.skillTime);
  expect(restored.fight!.activate(restored)).toBe(false);
  const next = depart(choose(finishSector(run, restored, false), 0), 0, other);
  const further = enterCombat(next, other);
  expect(further.fight!.activate(further)).toBe(true);
  expect(further.fight!.skillTime).toBe(6);
  expect(enterCombat(launch(other), other).fight!.abilityInfo?.name).toBe(
    "Déphasage",
  );
});
it("conserve le comportement des anciennes expéditions et du défi quotidien", () => {
  const b = assignRupture(profile, "burst");
  const old = launch(profile);
  delete old.abilityKit;
  const restored = enterCombat(old, b);
  expect(restored.fight!.activate(restored)).toBe(true);
  expect(restored.fight!.skillTime).toBe(4);
  const daily = depart(choose(dailyRun(), 0), 0, b);
  expect(enterCombat(daily, b).fight!.mods!.ability).toBeUndefined();
  expect(enterCombat(launch(profile), b).fight!.mods!.ability).toBeUndefined();
});
