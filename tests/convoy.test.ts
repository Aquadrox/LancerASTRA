import { it, expect } from "vitest";
import {
  command,
  collect,
  advance,
  routePosition,
  duration,
} from "../src/flight/convoy";
import { interact, market, purchase, ports } from "../src/flight/freight";
import { freshLegacy } from "../src/flight/expedition";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
const bank = { ...freshLegacy(), credits: 600, deliveries: 1 };
it("débloque Mira après une première livraison, sans double chargement à la reprise", () => {
  const pilot = freshLegacy(),
    s = enterSector(pilot);
  expect(command(s, pilot)).toBe(pilot);
  expect(s.courier).toBeUndefined();
  const assigned = command(s, bank);
  expect(market(assigned, "khepri").stock).toBe(19);
  advance(s, 8);
  expect(command(s, assigned)).toBe(assigned);
  const saved = sectorSave(s);
  advance(s, 30);
  expect(s.courier!.elapsed).toBe(8);
  const t = enterSector(assigned, saved);
  expect(command(t, assigned)).toBe(assigned);
  advance(t, 20);
  expect(saved.flight.courier!.elapsed).toBe(8);
  const receipt = collect(t, assigned)!;
  expect(receipt.credits).toBe(635);
  expect(receipt.mira).toBe("nacre");
  expect(collect(t, receipt)).toBeUndefined();
  expect(market(receipt, "nacre").trust).toBe(0);
  expect(market(receipt, "nacre").imports).toBe(5);
});
it("sépare les coques et conserve la marge du pilote pendant le déchargement du cargo", () => {
  const s = enterSector(bank);
  const start = purchase(s, bank, 8)!.bank;
  const b = command(s, start);
  expect(market(b, "khepri").stock).toBe(11);
  s.pos.copyFrom(routePosition(s.courier!));
  s.tick(newInput());
  expect(
    s.pos.subtract(routePosition(s.courier!)).length(),
  ).toBeGreaterThanOrEqual(15.99);
  expect(s.shield).toBe(100);
  advance(s, duration);
  const next = collect(s, b)!;
  s.pos.copyFrom(ports.nacre.pos);
  expect(interact(s, next)!.bank.credits).toBe(771);
  expect(s.courier).toBeUndefined();
});
