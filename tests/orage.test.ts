import { craftIds } from "../src/flight/fleet";
import { it, expect } from "vitest";
import {
  freshLegacy,
  createRun,
  depart,
  choose,
} from "../src/flight/expedition";
import { enterCombat, snapshot } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
import { install, workshopOf, preview } from "../src/flight/equipment";

const bank = freshLegacy();
const run = depart(choose(createRun(36721, "orage"), 0), 0);
for (const count of [12, 2, 1, 0]) {
  it(
    "Orage · tire au maximum trois missiles sur " +
      count +
      " et conserve la salve à la reprise",
    () => {
      expect(run.missiles).toBe(12);
      const s = enterCombat(run, bank);
      const f = s.fight!;
      f.missiles = count;
      f.lock = 1;
      f.focus!.pos.copyFrom(s.pos).addInPlace(s.forward.scale(470));
      s.tick({ ...newInput(), missile: true });
      const t = enterCombat(run, bank, structuredClone(snapshot(s)));
      const shots = t.fight!.shots.filter((p) => p.kind === "missile");
      expect(shots).toHaveLength(Math.min(3, count));
      expect(new Set(shots.map((p) => p.pos.x)).size).toBe(shots.length);
      for (const p of shots) expect(p.seek).toBe(t.fight!.focus);
      expect(t.fight!.missiles).toBe(Math.max(0, count - 3));
      t.tick({ ...newInput(), missile: true });
      expect(t.fight!.missiles).toBe(Math.max(0, count - 3));
    },
  );
}
it("conserve l’atelier de l’alpha 5 et ajoute un seul équipement d’Orage", () => {
  const pilot = install(
    { ...bank, ships: craftIds, credits: 500 },
    "cormoran",
    "prism",
  );
  const w = pilot.workshop!;
  const { orage, rempart, alcyon, ...kits } = w.kits;
  const save = structuredClone(pilot);
  save.workshop!.kits = kits as typeof w.kits;
  save.workshop!.owned = { ...w.owned, coreM: 2, twin: 3, heavy: 3 };
  expect(workshopOf(save)).toEqual(w);
  expect(workshopOf(save).kits.orage).toEqual(orage);
  expect(preview(save, "orage", "siege").reason).toMatch(/26 MW/);
  expect(
    preview(install(save, "orage", "forge"), "orage", "siege").reason,
  ).toBe("");
});
