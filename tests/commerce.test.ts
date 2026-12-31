import { it, expect } from "vitest";
import { freshLegacy, type Legacy } from "../src/flight/expedition";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { newInput, type ShipState } from "../src/flight/model";
import { craftIds } from "../src/flight/fleet";
import {
  install,
  workshopOf,
  starter,
  validWorkshop,
} from "../src/flight/equipment";
import {
  interact,
  purchase,
  divert,
  switchPort,
  market,
  quote,
  ports,
  units,
  wreck,
  rates,
} from "../src/flight/freight";

const rich = { ...freshLegacy(), credits: 1000 };
function guide(s: ShipState, until = () => s.dockable) {
  const input = newInput();
  input.keys.add("assist");
  for (let i = 0; i < 2700 && !until(); i++)
    expect(s.tick(input)).toBe("flight");
  expect(until()).toBe(true);
  expect(s.shield).toBe(s.specs.shield);
}
it("complète les anciens ateliers sans recréer un Prisme ni perdre les achats", () => {
  const old = install(install(rich, "vanguard", "prism"), "vanguard", "forge");
  const w = old.workshop!;
  const { cormoran, ...kits } = w.kits;
  const save = {
    ...old,
    workshop: { kits, owned: { ...w.owned, coreM: 1, heavy: 2, twin: 2 } },
  } as Legacy;
  expect(workshopOf(save)).toEqual(w);
  expect(workshopOf(save).kits.cormoran).toEqual(cormoran);
  expect(workshopOf(save).owned.prism).toBe(1);
  expect(validWorkshop(starter())).toBe(true);
});
it("refuse les achats sans fonds, hors quai, trop volumineux ou répétés", () => {
  const s = enterSector(rich),
    before = sectorSave(s);
  expect(purchase(s, freshLegacy(), 1)).toBeUndefined();
  for (const n of [0, -1, 0.3, NaN, Infinity, 13])
    expect(purchase(s, rich, n)).toBeUndefined();
  expect(before).toEqual(sectorSave(s));
  s.vel.z = 40;
  expect(purchase(s, rich, 1)).toBeUndefined();
  s.vel.z = 0;
  const order = purchase(s, rich, 8)!;
  expect(order.bank.credits).toBe(760);
  expect(market(order.bank, "khepri").stock).toBe(16);
  expect(market(order.bank, "nacre").imports).toBe(0);
  expect(purchase(s, order.bank, 8)).toBeUndefined();
  expect(switchPort(s.freight!)).toBe(s.freight);
  const resumed = enterSector(order.bank, structuredClone(sectorSave(s)));
  guide(resumed);
  const sold = interact(resumed, order.bank)!;
  expect(sold.payout).toBe(376);
  expect(sold.bank.credits).toBe(1136);
  expect(market(sold.bank, "nacre")).toMatchObject({ trust: 1, imports: 8 });
  expect(rates(sold.bank, "khepri").sell).toBeLessThan(47);
  expect(interact(resumed, sold.bank)!.payout).toBe(0);
});
it("fait évoluer les deux réputations indépendamment et plafonne les remises", () => {
  let b: Legacy = freshLegacy();
  const s = enterSector(b);
  for (let i = 0; i < 12; i++) {
    interact(s, b);
    s.pos.copyFrom(s.target.pos);
    b = interact(s, b)!.bank;
    if (i === 0) {
      expect(quote(s, b).buy).toBe(40);
      expect(market(b, "khepri").trust).toBe(0);
    }
  }
  expect(market(b, "nacre").trust).toBe(10);
  expect(market(b, "khepri").trust).toBe(10);
  expect(quote(s, b).buy).toBe(26);
  expect(b.credits).toBe(930);
});
for (const craft of craftIds)
  it(
    craft +
      " peut dévier du trajet aller ou retour pour secourir l’Aurore et terminer sa vente",
    () => {
      for (const from of ["khepri", "nacre"] as const) {
        const s = enterSector({ ...rich, craft });
        s.freight = { from, phase: "offer" };
        if (from === "nacre") s.pos.copyFrom(ports.nacre.pos);
        expect(divert(s)).toBe(false);
        const count = quote(s, rich).max;
        const bought = purchase(s, rich, count)!;
        guide(s, () => !!s.freight!.discovered);
        expect(divert(s)).toBe(true);
        expect(s.target).toBe(wreck);
        guide(s);
        const resumed = enterSector(
          bought.bank,
          structuredClone(sectorSave(s)),
        );
        const salvage = interact(resumed, bought.bank)!;
        expect(salvage.found).toMatch(/ionique/);
        expect(workshopOf(salvage.bank).owned.ion).toBe(1);
        expect(units(resumed.freight!)).toBe(count);
        expect(divert(resumed)).toBe(false);
        expect(resumed.target).toBe(ports[ports[from].to]);
        guide(resumed);
        expect(interact(resumed, salvage.bank)!.bank.credits).toBe(
          1000 + count * rates(rich, from).margin,
        );
        expect(enterSector(salvage.bank).freight!.salvaged).toBe(true);
      }
    },
  );
