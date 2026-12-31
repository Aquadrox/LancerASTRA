import { expect, it } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { craftIds } from "../src/flight/fleet";
import { newInput, type ShipState } from "../src/flight/model";
import {
  divert,
  interact,
  ports,
  purchase,
  switchPort,
  units,
} from "../src/flight/freight";
import { freshLegacy } from "../src/flight/expedition";
import { echoes, archivePay } from "../src/flight/echo";
import { starter, validWorkshop, workshopOf } from "../src/flight/equipment";
import { toggleLane } from "../src/flight/lane";
import { escort } from "../src/flight/convoy";

const pilot = { ...freshLegacy(), aurore: true, credits: 500 };
function fly(s: ShipState, until = () => s.dockable) {
  const input = newInput();
  input.keys.add("assist");
  for (let i = 0; i < 2700 && !until(); i++) {
    if (s.tick(input) !== "flight" || s.hit)
      throw Error("Collision " + s.target.name + " " + s.pos);
  }
  expect(until()).toBe(true);
}
for (const craft of craftIds)
  for (const from of ["khepri", "nacre"] as const)
    it(
      craft +
        " relève les deux signaux depuis " +
        from +
        " dans les deux ordres, vend le fret et conserve son montage",
      () => {
        for (const reverse of [false, true]) {
          const s = enterSector({ ...pilot, craft });
          s.freight!.from = from;
          s.pos.copyFrom(ports[from].pos);
          const paid = purchase(s, pilot, 3)!;
          const order = s.freight!.order;
          expect(divert(s, paid.bank)).toBe(true);
          const first = s.target;
          if (reverse) s.freight = switchPort(s.freight!, paid.bank);
          expect(s.target === first).toBe(!reverse);
          fly(s);
          const one = interact(s, paid.bank)!;
          expect(one.bank.survey).toBeDefined();
          expect(interact(s, one.bank)).toBeUndefined();
          fly(s);
          const two = interact(s, one.bank)!;
          expect(two.bank.survey).toBe("localisée");
          expect(s.target).toBe(echoes.cache);
          fly(s);
          const found = interact(s, two.bank)!;
          expect(found.bank.survey).toBe("rubis");
          const w = workshopOf(found.bank);
          expect(validWorkshop(w)).toBe(true);
          expect(w.owned.ruby).toBe(1);
          expect(w.kits).toEqual(workshopOf(pilot).kits);
          expect(interact(s, found.bank)).toBeUndefined();
          expect(divert(s, found.bank)).toBe(false);
          expect(s.freight!.order).toEqual(order);
          fly(s);
          expect(interact(s, found.bank)!.payout).toBe(order!.price * 3);
        }
      },
    );
it("enchaîne depuis la fouille et ramène le contrat après suspension et vente des archives", () => {
  const b = freshLegacy();
  let s = enterSector(b);
  interact(s, b);
  fly(s, () => !!s.freight?.discovered);
  divert(s, b);
  fly(s);
  const wreck = interact(s, b)!.bank;
  expect(divert(s, wreck)).toBe(true);
  fly(s);
  const first = interact(s, wreck)!.bank;
  const target = s.target;
  expect(divert(s, first)).toBe(true);
  expect(s.target).toBe(ports.nacre);
  expect(divert(s, first)).toBe(true);
  expect(s.target).toBe(target);
  s = enterSector(first, structuredClone(sectorSave(s)));
  expect(s.target).toBe(target);
  fly(s);
  expect(interact(s, first, true)).toBeUndefined();
  const second = interact(s, first)!.bank;
  fly(s);
  const saved = sectorSave(s);
  const sold = interact(s, second, true)!.bank;
  expect(sold.credits).toBe(archivePay);
  expect(sold.survey).toBe("crédits");
  expect(workshopOf(sold).owned.ruby).toBeUndefined();
  expect(units(s.freight!)).toBe(8);
  const resumed = enterSector(sold, saved);
  expect(resumed.target).toBe(ports.nacre);
  expect(divert(resumed, sold)).toBe(false);
  fly(s);
  expect(interact(s, sold)!.bank.credits).toBe(archivePay + 70);
});
it("rend les relevés disponibles sur un ancien profil et garde la calibration de Yuna", () => {
  const s = enterSector(pilot, sectorSave(enterSector(freshLegacy())));
  const b = { ...pilot, deliveries: 1 };
  interact(s, b);
  toggleLane(s, b);
  fly(s, () => s.freight!.scans === 1);
  expect(divert(s, b)).toBe(true);
  expect(s.freight?.lane).toBe(false);
  expect(s.freight?.scans).toBe(1);
  expect(toggleLane(s, b)).toBe(false);
  fly(s);
  expect(interact(s, b)!.bank.survey).toBe("ambre");
});
it("bloque le détournement de l’escorte et la vente hors de la cache", () => {
  const s = enterSector(pilot);
  const b = { ...pilot, deliveries: 1 };
  expect(interact(s, b, true)).toBeUndefined();
  escort(s, b);
  expect(divert(s, b)).toBe(false);
});
it("compense un Rubis déjà acheté sans dupliquer le matériel", () => {
  const workshop = starter();
  workshop.owned.ruby = 1;
  const b = { ...pilot, workshop, survey: "localisée" as const };
  const s = enterSector(b);
  divert(s, b);
  expect(s.target).toBe(echoes.cache);
  fly(s);
  const found = interact(s, b)!;
  expect(found.bank.credits).toBe(615);
  expect(found.bank.workshop).toEqual(workshop);
  expect(found.found).toContain("115 CR");
});
it("lit une balise à pleine vitesse sans freiner ni accepter la cache à distance", () => {
  const s = enterSector(pilot);
  divert(s, pilot);
  s.pos.copyFrom(echoes.ambre.pos);
  s.pos.z -= 136;
  s.vel.z = 205;
  expect(interact(s, pilot)).toBeUndefined();
  s.pos.z += 2;
  const first = interact(s, pilot)!.bank;
  expect(s.speed).toBe(205);
  s.pos.copyFrom(echoes.azur.pos);
  const second = interact(s, first)!.bank;
  expect(interact(s, second, true)).toBeUndefined();
  s.pos.copyFrom(echoes.cache.pos);
  expect(interact(s, second)).toBeUndefined();
  s.vel.z = 34;
  expect(interact(s, second)!.bank.survey).toBe("rubis");
});
it("conserve la première mesure après perte du vaisseau et protège le choix final contre une ancienne sauvegarde", () => {
  const s = enterSector(pilot);
  divert(s, pilot);
  fly(s);
  const snap = sectorSave(s);
  const first = interact(s, pilot)!.bank;
  s.hull = 0;
  expect(divert(s, first)).toBe(false);
  const retry = enterSector(first);
  divert(retry, first);
  expect(retry.target).toBe(echoes.azur);
  const stale = enterSector(first, snap);
  expect(interact(stale, first)).toBeUndefined();
});
for (const craft of craftIds)
  it(
    craft + " peut enchaîner les deux lectures sans arrêt depuis l’épave",
    () => {
      for (const from of ["khepri", "nacre"] as const)
        for (const reverse of [false, true]) {
          const b = { ...freshLegacy(), craft };
          const s = enterSector(b);
          s.freight!.from = from;
          s.pos.copyFrom(ports[from].pos);
          interact(s, b);
          toggleLane(s, b);
          fly(s, () => !!s.freight?.discovered);
          divert(s, b);
          fly(s);
          const unlocked = interact(s, b)!.bank;
          divert(s, unlocked);
          if (reverse) s.freight = switchPort(s.freight!, unlocked);
          fly(s, () => s.distance <= 135);
          expect(s.speed).toBeGreaterThan(35);
          const one = interact(s, unlocked)!.bank;
          fly(s, () => s.distance <= 135);
          const both = interact(s, one)!.bank;
          fly(s);
          const reward = interact(s, both)!.bank;
          fly(s);
          expect(interact(s, reward)!.payout).toBe(ports[from].reward);
        }
    },
  );
