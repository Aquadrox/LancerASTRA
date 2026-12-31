import { it, expect } from "vitest";
import {
  freshLegacy,
  createRun,
  depart,
  choose,
  settle,
  build,
  type Legacy,
} from "../src/flight/expedition";
import {
  available,
  starter,
  install,
  preview,
  workshopOf,
  inspectKit,
  validWorkshop,
  standard,
  catalogue,
  partIds,
  type Kit,
} from "../src/flight/equipment";
import {
  enterCombat,
  enterSector,
  snapshot,
  sectorSave,
} from "../src/flight/checkpoint";
import { craftIds } from "../src/flight/fleet";
import { newInput } from "../src/flight/model";

const bank = { ...equippedPilot(), credits: 500 };
const fit = (start: Legacy) =>
  install(
    install(install(start, "vanguard", "prism"), "vanguard", "cruise"),
    "vanguard",
    "siege",
  );
const sortie = (pilot?: Legacy) =>
  depart(choose(createRun(36721, "vanguard", pilot), 0), 0, pilot);

it("offre un Prisme, rend la pièce déposée et permet le transfert entre coques", () => {
  const pilot = equippedPilot();
  expect(workshopOf(pilot)).toEqual(starter());
  const a = install(pilot, "vanguard", "prism");
  expect(available(a.workshop!, "prism")).toBe(0);
  expect(available(a.workshop!, "twin")).toBe(1);
  expect(install(a, "sillage", "prism")).toBe(a);
  const b = install(install(a, "vanguard", "twin"), "sillage", "prism");
  expect(b.workshop!.kits.sillage.laser).toBe("prism");
  expect(b.credits).toBe(0);
  expect(workshopOf(pilot)).toEqual(starter());
});
it("facture uniquement le deuxième exemplaire et garde le stock après une défaite", () => {
  const a = install(install(bank, "vanguard", "prism"), "sillage", "prism");
  expect(a.credits).toBe(430);
  expect(install(a, "sillage", "prism")).toBe(a);
  expect(a.workshop!.owned.prism).toBe(2);
  expect(available(a.workshop!, "prism")).toBe(0);
  expect(settle(sortie(a), a, true).bank.workshop).toEqual(a.workshop);
});
it("refuse les mauvais supports et vérifie les limites cumulées de la coque", () => {
  expect(preview(bank, "vanguard", "impulse").reason).toMatch(/Connecteur M/);
  expect(preview(bank, "sillage", "siege").reason).toMatch(/Support moyen/);
  expect(install(bank, "sillage", "siege")).toBe(bank);
  const issues = inspectKit("sillage", {
    reactor: "relay",
    laser: "ruby",
    cannon: "ion",
  })!.problems;
  expect(issues.join(" ")).toMatch(/3 MW.*1 t.*6 kW/);
});
it("contrôle les deux armes à chaque échange de réacteur, sans débit en cas de refus", () => {
  expect(preview(bank, "vanguard", "siege").reason).toMatch(/26 MW/);
  const a = fit(bank);
  expect(a.credits).toBe(225);
  expect(preview(a, "vanguard", "twin").reason).toMatch(/6 MW/);
  expect(install(a, "vanguard", "coreM")).toBe(a);
  expect(install(a, "vanguard", "twin")).toBe(a);
  const b = install(install(a, "vanguard", "heavy"), "vanguard", "coreM");
  expect(fit(b)).toEqual(a);
  expect(available(b.workshop!, "siege")).toBe(1);
});
it("conserve le montage au saut et à la reprise, y compris les projectiles", () => {
  const pilot = fit(bank);
  const run = sortie(pilot);
  const s = enterCombat(run, bank);
  expect(s.drive.spec.boostSpeed).toBe(195);
  s.tick({ ...newInput(), fire: true });
  const fight = s.fight!;
  const shots = fight.shots.filter((p) => p.tint === "prism");
  expect(shots).toHaveLength(2);
  expect(shots[0].vel.length()).toBeCloseTo(1180);
  expect(shots[0].damage).toBeCloseTo(
    6 * fight.mods!.damage * (fight.sector!.anomaly === 2 ? 1.25 : 1),
  );
  const t = enterCombat(run, bank, structuredClone(snapshot(s)));
  expect(t.fight!.shots[0].vel.length()).toBeCloseTo(1180);
  expect(t.fight!.weapon).toEqual(catalogue.prism);
  t.fight!.gun = 1;
  t.fight!.cooldown = 0;
  t.tick({ ...newInput(), fire: true });
  const shell = t.fight!.shots.find((p) => p.tint === "siege")!;
  expect(shell.vel.length()).toBeCloseTo(470);
  expect(t.fight!.weapon.damage).toBe(64);
  expect(enterCombat(sortie(), pilot).fight!.weapon).toEqual(catalogue.twin);
});
it("fige le réacteur en secteur libre sans modifier les anciens vols", () => {
  const s = enterSector(fit(bank));
  expect(s.drive.spec.capacity).toBe(138);
  s.drive.tick(true, true, 1);
  const saved = structuredClone(sectorSave(s));
  const t = enterSector(bank, saved);
  expect(t.drive.spec.capacity).toBe(138);
  expect(t.drive.percent).toBeCloseTo(s.drive.percent);
  const old = sectorSave(enterSector(bank));
  delete old.flight.kit;
  expect(enterSector(fit(bank), old).drive.spec.capacity).toBe(100);
  const light = install(bank, "sillage", "impulse");
  expect(build([], light, "sillage").drive.boostSpeed).toBe(296);
});
it("rétablit les pièces de série en cas de stock incohérent ou de montage illisible", () => {
  const w = starter();
  w.kits.sillage.laser = "prism";
  w.kits.vanguard.laser = "prism";
  expect(validWorkshop(w)).toBe(false);
  expect(workshopOf({ ...bank, workshop: w })).toEqual(starter());
  const damaged = {
    ...sortie(),
    kit: { ...standard("vanguard"), laser: "siege" as const },
  };
  expect(enterCombat(damaged, bank).fight!.weapon).toEqual(catalogue.twin);
});

it("permet de rejoindre chaque montage compatible et de revenir en série sans rachat", () => {
  const options = (slot: keyof Kit) =>
    partIds.filter((id) => catalogue[id].slot === slot);
  for (const craft of craftIds) {
    const reachable = new Map<string, Legacy>();
    const key = (kit: Kit) => [kit.reactor, kit.laser, kit.cannon].join("/");
    reachable.set(key(standard(craft)), { ...bank, credits: 5000 });
    // Each new configuration becomes another starting point for single-slot swaps.
    for (const pilot of reachable.values()) {
      for (const id of partIds) {
        const { kit, cost, check, mounted } = preview(pilot, craft, id);
        const updated = install(pilot, craft, id);
        if (mounted || check.problems.length) {
          expect(updated).toBe(pilot);
          continue;
        }
        expect(updated.credits).toBe(pilot.credits - cost);
        expect(updated.workshop!.kits[craft]).toEqual(kit);
        expect(validWorkshop(updated.workshop!)).toBe(true);
        const old = workshopOf(pilot).kits[craft][catalogue[id].slot];
        const reversed = install(updated, craft, old);
        expect(reversed.credits).toBe(updated.credits);
        expect(workshopOf(reversed).kits).toEqual(workshopOf(pilot).kits);
        if (!reachable.has(key(kit))) reachable.set(key(kit), updated);
      }
    }
    for (const reactor of options("reactor"))
      for (const laser of options("laser"))
        for (const cannon of options("cannon")) {
          const kit = { reactor, laser, cannon };
          expect(reachable.has(key(kit)), craft + " " + key(kit)).toBe(
            inspectKit(craft, kit)!.problems.length === 0,
          );
        }
  }
});

function equippedPilot() {
  return { ...freshLegacy(), ships: craftIds };
}
