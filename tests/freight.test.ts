import { expect, it } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { ports, interact, switchPort, refinery } from "../src/flight/freight";
import { newInput, type ShipState } from "../src/flight/model";
import { craftIds } from "../src/flight/fleet";

function fly(ship: ShipState) {
  const input = newInput();
  input.keys.add("assist");
  for (let i = 0; i < 2400 && !ship.dockable; i++) {
    if (ship.tick(input) !== "flight") throw Error("Fin du vol");
  }
  expect(ship.dockable).toBe(true);
  expect(ship.shield).toBe(ship.specs.shield);
  expect(ship.hull).toBe(100);
  expect(ship.stage).toBe(0);
}
for (const craft of craftIds)
  it(
    craft + " livre dans les deux sens et ne touche la prime qu’une fois",
    () => {
      const pilot = { ...freshLegacy(), craft, credits: 43 };
      const ship = enterSector(pilot);
      expect(ship.dockable).toBe(true);
      expect(interact(ship, pilot)!.payout).toBe(0);
      expect(ship.target).toBe(ports.nacre);
      expect(switchPort(ship.freight!)).toBe(ship.freight);
      expect(interact(ship, pilot)).toBeUndefined();
      fly(ship);
      const { bank, payout } = interact(ship, pilot)!;
      expect(payout).toBe(70);
      expect(bank).toMatchObject({
        ...pilot,
        credits: 113,
        deliveries: 1,
        economy: { nacre: { trust: 2 } },
      });
      const saved = structuredClone(sectorSave(ship));
      const restored = enterSector(bank, saved);
      expect(restored.freight).toMatchObject({ from: "nacre", phase: "offer" });
      expect(interact(restored, bank)).toEqual({ payout: 0, bank });
      expect(interact(restored, bank)).toBeUndefined();
      expect(restored.target).toBe(ports.khepri);
      fly(restored);
      const second = interact(restored, bank)!;
      expect(second.bank).toMatchObject({
        ...pilot,
        credits: 198,
        deliveries: 2,
        economy: { khepri: { trust: 2 } },
      });
    },
  );
it("permet d’ignorer le contrat, de changer de cible et de voyager sans prime", () => {
  const bank = freshLegacy(),
    s = enterSector(bank);
  s.freight = switchPort(s.freight!);
  expect(s.target).toBe(ports.nacre);
  s.freight = switchPort(s.freight);
  expect(s.target).toBe(ports.khepri);
  s.freight = switchPort(s.freight);
  fly(s);
  expect(interact(s, bank)).toEqual({ bank, payout: 0 });
  expect(s.freight).toMatchObject({ phase: "offer", from: "nacre" });
});
it("conserve l’état du vol et refuse une livraison trop rapide, trop éloignée ou après destruction", () => {
  const bank = freshLegacy(),
    ship = enterSector({ ...bank, craft: "sillage" });
  interact(ship, bank);
  const input = newInput();
  input.keys.add("boost");
  for (let i = 0; i < 90; i++) ship.tick(input);
  const saved = structuredClone(sectorSave(ship)),
    s = enterSector(bank, saved);
  expect(sectorSave(s)).toEqual(saved);
  expect(s.craft).toBe("sillage");
  expect(interact(s, bank)).toBeUndefined();
  s.pos.copyFrom(ports.nacre.pos);
  expect(interact(s, bank)).toBeUndefined();
  s.vel.setAll(0);
  s.hull = 0;
  expect(interact(s, bank)).toBeUndefined();
});
it("la raffinerie intercepte les vaisseaux qui dépassent le quai", () => {
  const ship = enterSector(freshLegacy());
  ship.pos.copyFrom(refinery.pos);
  ship.pos.z -= refinery.radius + 4;
  ship.vel.z = 150;
  ship.tick(newInput());
  expect(ship.shield).toBeLessThan(100);
  expect(ship.vel.z).toBeLessThan(0);
});
