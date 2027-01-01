import { expect, it } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import {
  berthPose,
  berthSeconds,
  nacreDeckZ,
  requestBerth,
} from "../src/flight/berth";
import { consignment, confirmConsignment } from "../src/flight/berthCargo";
import { freshLegacy } from "../src/flight/expedition";
import { allCraft } from "../src/flight/fleet";
import { interact, market, purchase, units } from "../src/flight/freight";
import { organize } from "../src/flight/formation";
import { newInput, type ShipState } from "../src/flight/model";
import { transact } from "../src/flight/atlas";
import { arrival } from "./dockArrival";

function guide(s: ShipState) {
  const input = newInput();
  input.keys.add("assist");
  for (let i = 0; i < 3600 && !s.dockable; i++) s.tick(input);
  expect(requestBerth(s)).toBe(true);
}
it.each(allCraft)(
  "%s · deux trajets guidés, deux paiements, aucun chargement implicite",
  (craft) => {
    let b: ReturnType<typeof freshLegacy> = { ...freshLegacy(), craft };
    let s = enterSector(b);
    organize(s, 3, "Escorte");
    for (const [destination, count, fee] of [
      ["Nacre", 8, 70],
      ["Khepri", 5, 85],
    ] as const) {
      const offer = consignment(s, b)!;
      expect(offer).toMatchObject({ action: "load", destination, count, fee });
      expect(confirmConsignment(s, b, offer)).toBe(b);
      expect(confirmConsignment(s, b, offer)).toBeUndefined();
      expect(units(s.freight!)).toBe(count);
      guide(s);
      const before = structuredClone(sectorSave(s));
      const pose = berthPose(s, berthSeconds);
      expect(pose.nacre).toBe(destination === "Nacre");
      if (pose.nacre) {
        expect(nacreDeckZ - berthPose(s, 0).z).toBeCloseTo(s.pos.z);
        expect(pose).toMatchObject({ z: 14, y: -1.1, lift: 1 });
      }
      expect(sectorSave(s)).toEqual(before);
      s = enterSector(b, before);
      const delivery = consignment(s, b)!;
      expect(delivery).toEqual({ ...offer, action: "deliver" });
      const next = confirmConsignment(s, b, delivery)!;
      expect(next.credits - b.credits).toBe(fee);
      expect(confirmConsignment(s, next, delivery)).toBeUndefined();
      expect(s.freight?.phase).toBe("offer");
      expect(s.group?.members.length).toBe(3);
      b = next;
    }
    expect(b.credits).toBe(155);
    expect(market(b, "nacre").trust).toBe(2);
    expect(market(b, "khepri").trust).toBe(2);
  },
);
it("respecte le prix garanti du lot personnel et la prime de Yuna", () => {
  const b = { ...freshLegacy(), credits: 500, deliveries: 1 };
  const s = enterSector(b);
  const paid = purchase(s, b, 4)!.bank;
  s.freight = { ...s.freight!, scans: 3, synced: 2 };
  s.pos.copyFrom(s.target.pos);
  const sell = consignment(s, paid)!;
  expect(sell).toMatchObject({
    action: "sell",
    count: 4,
    fee: 188,
    bonus: 110,
  });
  expect(confirmConsignment(s, paid, { ...sell, fee: 187 })).toBeUndefined();
  expect(confirmConsignment(s, paid, sell)).toMatchObject({
    credits: 678,
    laneMapped: true,
  });
});
it("préserve la calibration à vide avant le retour", () => {
  const b = { ...freshLegacy(), deliveries: 1 };
  const s = enterSector(b);
  s.freight = { phase: "free", from: "khepri", scans: 3 };
  s.pos.copyFrom(s.target.pos);
  const bonus = consignment(s, b)!;
  expect(bonus).toMatchObject({ action: "calibrate", bonus: 90 });
  const next = confirmConsignment(s, b, bonus)!;
  expect(next.credits).toBe(90);
  expect(consignment(s, next)).toMatchObject({ action: "load", fee: 85 });
});
it.each([false, true])(
  "charge à vide depuis la carte ou la liaison · carte %s",
  (map) => {
    const b = freshLegacy(),
      s = enterSector(b);
    if (map) s.nav = { system: "khepri", index: 3, seed: 5 };
    else s.freight = { from: "khepri", phase: "free" };
    s.pos.copyFrom(s.target.pos);
    const next = confirmConsignment(s, b, consignment(s, b)!)!;
    expect(next.credits).toBe(0);
    expect(s.nav).toBeUndefined();
    expect(s.freight).toMatchObject({ from: "nacre", phase: "loaded" });
    expect(s.forward.z).toBeCloseTo(-1);
  },
);
it("à la raffinerie, livre le minerai au prix promis comme au quai extérieur", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  s.haul = { kind: "ore", fee: 197 };
  s.nav = { system: "khepri", index: 3, seed: 7 };
  s.pos.copyFrom(s.target.pos);
  const other = enterSector(b, sectorSave(s));
  const cargo = consignment(s, b)!;
  expect(cargo).toMatchObject({ cargo: "Minerai", count: 6, fee: 197 });
  expect(confirmConsignment(s, b, cargo)).toEqual(
    transact(other, b, "deliver"),
  );
  expect(s.haul).toBeUndefined();
  expect(s.nav).toEqual(other.nav);
});
it("ne livre ni un fret destiné à un autre port ni un chargement clandestin", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  interact(s, b);
  s.nav = { system: "khepri", index: 2, seed: 1 };
  s.pos.copyFrom(s.target.pos);
  expect(consignment(s, b)).toBeUndefined();
  s.freight = { from: "khepri", phase: "offer" };
  s.haul = { kind: "sealed", fee: 0, trace: 0, quiet: true };
  expect(consignment(s, b)).toBeUndefined();
});
it("ne désépingle pas un rapport suivi et garde la prime séparée", () => {
  const { ship: s, legacy: b } = arrival();
  const next = confirmConsignment(s, b, consignment(s, b)!)!;
  expect(next.credits - b.credits).toBe(85);
  expect(next.missions).toEqual(b.missions);
  expect(next.pacts).toEqual(b.pacts);
  expect(s.nav?.tracking).toBe(0);
});
