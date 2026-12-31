import { it, expect } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { interact, divert, purchase, switchPort } from "../src/flight/freight";
import {
  toggleLane,
  pulse,
  pulseReady,
  canJoin,
  calibrationPay,
  crossGate,
  laneSpeed,
} from "../src/flight/lane";
import { craftIds } from "../src/flight/fleet";
import { newInput, type ShipState } from "../src/flight/model";
import { escort } from "../src/flight/convoy";

const bank = { ...freshLegacy(), deliveries: 1, credits: 500 };
function fly(s: ShipState, until = () => !!s.dockable) {
  const i = newInput();
  let speed = 0;
  for (let n = 0; n < 950 && !until(); n++) {
    if (s.tick(i) !== "flight") throw Error("Fin de vol");
    speed = Math.max(speed, s.speed);
  }
  expect(until()).toBe(true);
  return speed;
}
for (const craft of craftIds)
  it(
    craft + " traverse la voie dans les deux sens, freine et encaisse une fois",
    () => {
      const s = enterSector({ ...bank, craft });
      expect(canJoin(s)).toBe(false);
      interact(s, bank);
      expect(toggleLane(s, bank)).toBe(true);
      expect(fly(s)).toBeCloseTo(laneSpeed, 0);
      expect(s.freight?.scans).toBe(3);
      expect(s.freight?.lane).toBe(false);
      expect(s.shield).toBe(s.specs.shield);
      expect(s.time).toBeLessThan(10);
      expect(s.energy).toBe(100);
      const delivered = interact(s, bank)!;
      expect(delivered.bank.credits).toBe(570 + calibrationPay);
      expect(delivered.bank.laneMapped).toBe(true);
      expect(delivered.bank.economy!.nacre.trust).toBe(2);
      interact(s, delivered.bank);
      expect(toggleLane(s, delivered.bank)).toBe(true);
      fly(s);
      expect(s.freight?.scans).toBeUndefined();
      expect(s.shield).toBe(s.specs.shield);
      expect(interact(s, delivered.bank)!.bank.credits).toBe(
        655 + calibrationPay,
      );
    },
  );
it("découvre la voie avant Yuna puis calibre à vide au retour, même après une suspension", () => {
  const fresh = freshLegacy(),
    s = enterSector(fresh);
  interact(s, fresh);
  toggleLane(s, fresh);
  fly(s);
  const b = interact(s, fresh)!.bank;
  expect(b.credits).toBe(70);
  expect(b.laneMapped).toBeUndefined();
  s.freight = switchPort(s.freight!);
  toggleLane(s, b);
  fly(s, () => s.freight?.scans === 1);
  const save = structuredClone(sectorSave(s));
  const resumed = enterSector(b, save);
  expect(resumed.freight?.lane).toBe(true);
  fly(resumed);
  expect(resumed.freight?.scans).toBe(3);
  expect(s.freight?.scans).toBe(1);
  const result = interact(resumed, b)!;
  expect(result.bank.credits).toBe(70 + calibrationPay);
  expect(result.bank.deliveries).toBe(1);
  expect(result.bank.economy).toEqual(b.economy);
});
it("sort vers l’Aurore avec son lot, son prix et ses mesures", () => {
  const s = enterSector(bank);
  const b = purchase(s, bank, 3)!.bank;
  const order = s.freight!.order;
  toggleLane(s, b);
  fly(s, () => s.freight?.scans === 1 && !!s.freight.discovered);
  expect(divert(s)).toBe(true);
  expect(s.freight?.lane).toBe(false);
  expect(s.freight?.order).toEqual(order);
  expect(canJoin(s)).toBe(false);
  expect(divert(s)).toBe(true);
  expect(toggleLane(s, b)).toBe(true);
  fly(s);
  const sale = interact(s, b)!;
  expect(sale.bank.credits).toBe(500 + 3 * 17 + calibrationPay);
  expect(sale.payout).toBe(141);
});
it("ignore la voie en escorte, hors axe ou après un choc", () => {
  const s = enterSector(bank);
  escort(s, bank);
  expect(toggleLane(s, bank)).toBe(false);
  s.courier = undefined;
  s.pos.x = 80;
  expect(canJoin(s)).toBe(false);
  s.pos.x = 0;
  s.hit = 1;
  expect(canJoin(s)).toBe(false);
});
it("une commande de pilotage rend la main, un anneau manqué ne paie rien", () => {
  const s = enterSector(bank);
  interact(s, bank);
  toggleLane(s, bank);
  fly(s, () => s.freight?.scans === 1);
  const i = newInput();
  i.keys.add("brake");
  s.tick(i);
  expect(s.freight?.lane).toBe(false);
  s.pos.z = 990;
  toggleLane(s, bank);
  fly(s);
  const sale = interact(s, bank)!;
  expect(sale.bank.credits).toBe(570);
  expect(sale.bank.laneMapped).toBeUndefined();
  expect(s.freight?.scans).toBeUndefined();
});
it("valide uniquement une traversée à vitesse suffisante dans le bon sens", () => {
  const s = enterSector(bank);
  interact(s, bank);
  toggleLane(s, bank);
  s.pos.z = 357;
  s.vel.z = 82;
  crossGate(s, 353);
  expect(s.freight?.scans).toBe(0);
  s.vel.z = 350;
  crossGate(s, 360);
  expect(s.freight?.scans).toBe(0);
  crossGate(s, 353);
  crossGate(s, 353);
  expect(s.freight?.scans).toBe(1);
});
for (const craft of craftIds)
  it(
    craft + " quitte la voie sans percuter le quai lors d’un détour tardif",
    () => {
      const s = enterSector({ ...bank, craft });
      for (const port of ["khepri", "nacre"] as const) {
        interact(s, bank);
        toggleLane(s, bank);
        for (const metres of [520, 350, 210, 120, 90]) {
          fly(s, () => s.distance <= metres);
          const out = enterSector(bank, structuredClone(sectorSave(s)));
          expect(out.freight!.from).toBe(port);
          expect(divert(out)).toBe(true);
          const input = newInput();
          for (let i = 0; i < 240; i++) out.tick(input);
          expect(out.shield).toBe(out.specs.shield);
          expect(out.speed).toBeLessThan(1);
          expect(out.hull).toBe(100);
        }
        fly(s);
        interact(s, bank);
      }
    },
  );
it("accorde un seul bonus par anneau, y compris après rechargement", () => {
  let s = enterSector(bank);
  interact(s, bank);
  toggleLane(s, bank);
  expect(pulse(s)).toBe(false);
  for (let i = 0; i < 3; i++) {
    fly(s, () => pulseReady(s));
    expect(pulse(s)).toBe(true);
    s = enterSector(bank, structuredClone(sectorSave(s)));
    expect(pulse(s)).toBe(false);
    fly(s, () => s.freight?.scans === i + 1);
    expect(s.freight?.synced).toBe(i + 1);
  }
  fly(s);
  const paid = interact(s, bank)!;
  expect(paid.calibrated).toBe(120);
  expect(paid.bank.credits).toBe(690);
  expect(s.freight?.synced).toBeUndefined();
  expect(s.freight?.armed).toBeUndefined();
});
it("annule une impulsion préparée en quittant la voie", () => {
  const s = enterSector(bank);
  interact(s, bank);
  toggleLane(s, bank);
  fly(s, () => pulseReady(s));
  pulse(s);
  toggleLane(s, bank);
  expect(s.freight?.armed).toBe(false);
  toggleLane(s, bank);
  fly(s);
  expect(interact(s, bank)!.calibrated).toBe(90);
});
