import { expect, it } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy, type Legacy } from "../src/flight/expedition";
import {
  network,
  aidPrice,
  price,
  jump,
  options,
  plot,
  simulate,
  technology,
  transact,
  war,
  type System,
} from "../src/flight/atlas";
import { pledge, reconcile, sides } from "../src/flight/accord";
import { mediate, sign } from "../src/flight/diplomacy";
import { dockServices } from "../src/flight/services";
import { cargoGoal, plotGoal } from "../src/flight/missions";
import { priorities } from "../src/flight/priorities";
import { accept, lock, briefs } from "../src/flight/pacts";
import type { ShipState } from "../src/flight/model";
import { sectorText, translate } from "../src/ui/language";

function visit(s: ShipState, system: System, index = 2) {
  s.nav = { system, index, seed: 414 };
  s.pos.copyFrom(s.target.pos);
  s.vel.setAll(0);
}
const base = freshLegacy();
function mine(b = base) {
  const s = enterSector(b);
  visit(s, "oris");
  return s;
}
it("aucun accord implicite sur les anciens profils, à distance ou à pleine charge", () => {
  const s = enterSector(base);
  expect(sign(s, base, "watch")).toBe(base);
  expect(mediate(s, base)).toBe(false);
  visit(s, "oris");
  s.haul = { kind: "cells", fee: 145 };
  expect(sign(s, base, "watch")).toBe(base);
  expect(s.haul.fee).toBe(145);
  s.haul = undefined;
  s.vel.x = 35;
  expect(sign(s, base, "rebels")).toBe(base);
  expect(aidPrice(network(base))).toBe(115);
  expect(price(network(base))).toBe(140);
});
it("aucune signature ou médiation pendant le transit de Tessa", () => {
  const s = mine();
  const signed = sign(s, base, "watch");
  const busy = transact(s, signed, "delegate");
  expect(busy.network?.convoy).toBeDefined();
  expect(mediate(s, busy)).toBe(false);
  const neutral = { ...busy, network: { ...network(busy), accord: undefined } };
  expect(sign(s, neutral, "rebels")).toBe(neutral);
  expect(s.haul).toBeUndefined();
});
it("les Veilleurs ouvrent le scanner, Tessa et le tarif du minerai dès la signature", () => {
  const s = mine(),
    b = sign(s, base, "watch");
  expect(sign(s, b, "rebels")).toBe(b);
  expect(sign(s, b, "watch")).toBe(b);
  expect(technology(b)).toMatchObject({ scanner: true, stealth: false });
  expect(options(s, b).map((o) => o.job)).toContain("delegate");
  const loaded = transact(s, b, "take");
  expect(s.haul).toEqual({ kind: "ore", fee: 195 });
  expect(mediate(s, loaded)).toBe(false);
  visit(s, "khepri", 3);
  const paid = transact(s, loaded, "deliver");
  expect(paid.credits).toBe(base.credits + 195);
  expect(reconcile(network(paid)).watch).toBe(1);
});
it("les Déliés protègent le passage et ferment le quai minier et la prime de Mordant", () => {
  const s = mine(),
    b = sign(s, base, "rebels");
  expect(technology(b)).toMatchObject({ scanner: false, stealth: true });
  expect(lock(s, b, briefs(b).dust)).toContain("Veilleurs");
  expect(transact(s, b, "take")).toBe(b);
  visit(s, "khepri");
  const loaded = transact(s, b, "take");
  visit(s, "oris");
  const repaired = transact(s, loaded, "deliver");
  expect(network(repaired).watch).toBe(0);
  expect(price(network(repaired))).toBe(85);
  expect(options(s, repaired).map((o) => o.job)).toContain("take");
});
for (const side of sides) {
  it(side + " · secours au tarif annoncé en français et en anglais", () => {
    const s = mine(),
      b = sign(s, base, side),
      fee = side === "watch" ? 95 : 155;
    visit(s, "voile");
    const quote = options(s, b).find((o) => o.job === "take")!;
    expect(sectorText(quote.label, translate)).toContain(
      "Aid the Unbound · +" + fee,
    );
    const loaded = transact(s, b, "take");
    expect(s.haul?.fee).toBe(fee);
    visit(s, "umbra");
    expect(
      options(s, loaded).find((o) => o.job === "deliver")?.label,
    ).toContain("+" + fee);
    expect(transact(s, loaded, "deliver").credits).toBe(base.credits + fee);
  });
  it(side + " · rangs bornés et restitution exacte aux plafonds", () => {
    for (let watch = -2; watch <= 10; watch++)
      for (let rebels = -2; rebels <= 10; rebels++) {
        const n = { ...network(base), watch, rebels };
        const signed = pledge(n, side);
        const end = reconcile(signed);
        expect(end.watch).toBe(Math.max(0, watch));
        expect(end.rebels).toBe(Math.max(0, rebels));
        expect(pledge(signed, side)).toBe(signed);
        expect(reconcile(end)).toBe(end);
      }
  });
}
it("les délégués survivent aux détours et sauvegardes, seule Lyr valide une trêve unique", () => {
  const s = mine();
  const b = sign(
    s,
    { ...base, network: { ...network(base), elapsed: 90 } },
    "watch",
  );
  expect(mediate(s, b)).toBe(true);
  expect(mediate(s, b)).toBe(false);
  expect(priorities(s, b)[0]).toMatchObject({
    id: "freight",
    jumps: 2,
    target: { star: "lyr", index: 2 },
  });
  expect(s.nav?.destination).toBe("lyr");
  s.pos.copyFrom(s.target.pos);
  expect(jump(s)).toBe(true);
  expect(s.nav?.system).toBe("khepri");
  const saved = structuredClone(sectorSave(s));
  const resumed = enterSector(structuredClone(b), saved);
  expect(resumed.haul?.kind).toBe("delegation");
  expect(resumed.target.name).toBe("Portail · Lyr");
  expect(plot(resumed, b, 2)).toBe(true);
  expect(resumed.nav?.delivery).toBeUndefined();
  expect(plotGoal(resumed, b, cargoGoal(resumed)!)).toBe(true);
  expect(resumed.nav?.delivery).toBe(true);
  expect(plot(resumed, b, -1)).toBe(false);
  resumed.pos.copyFrom(resumed.target.pos);
  expect(jump(resumed)).toBe(true);
  expect(resumed.target.name).toBe("Observatoire de Lyr");
  expect(transact(resumed, b, "deliver")).toBe(b);
  resumed.pos.copyFrom(resumed.target.pos);
  expect(dockServices(resumed, b)?.actions[0].job).toBe("deliver");
  const done = transact(resumed, b, "deliver");
  expect(done.credits).toBe(base.credits);
  expect(done.network?.accord).toBeUndefined();
  expect(resumed.haul).toBeUndefined();
  expect(transact(resumed, done, "deliver")).toBe(done);
  expect(war(network(done))).toBe("Trêve négociée");
  let next: Legacy = done;
  for (let i = 0; i < 90; i++) next = simulate(next);
  expect(war(network(next))).not.toBe("Trêve négociée");
  visit(resumed, "oris");
  expect(network(sign(resumed, next, "rebels")).accord?.side).toBe("rebels");
});
it("un abandon du vol permet de réembarquer sans signer à nouveau", () => {
  const s = mine(),
    b = sign(s, base, "rebels");
  expect(mediate(s, b)).toBe(true);
  const retry = mine(b);
  expect(mediate(retry, b)).toBe(true);
  expect(retry.haul).toEqual(s.haul);
});
it("préserve le montant et le suivi d’une prime déjà acceptée", () => {
  const s = mine();
  const b = accept(s, base, "dust");
  const course = s.nav;
  visit(s, "oris");
  const after = sign(s, b, "rebels");
  expect(course?.mandate).toBeDefined();
  expect(after.pacts).toBe(b.pacts);
  expect(after.pacts?.active?.id).toBe("dust");
  expect(after.pacts?.active?.fee).toBe(0);
});

it("la trêve protège Tessa sans avancer son horloge ni payer deux fois", () => {
  const n = pledge({ ...network(base), elapsed: 111 }, "watch");
  const convoy = { remaining: 1, fee: 60, paused: false, intercepted: true };
  const peace = reconcile({ ...n, convoy });
  expect(peace.convoy).toEqual({ ...convoy, intercepted: false });
  expect(convoy.intercepted).toBe(true);
  const once = simulate({ ...base, network: peace });
  expect(once.credits).toBe(base.credits + 60);
  expect(simulate(once).credits).toBe(once.credits);
});
