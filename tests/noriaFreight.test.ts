import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { network, cargo, plot, sites } from "../src/flight/atlas";
import { newInput } from "../src/flight/model";
import { freshLegacy } from "../src/flight/expedition";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import {
  berthPose,
  berthSeconds,
  lockBerth,
  requestBerth,
  undock,
} from "../src/flight/berth";
import {
  confirmConsignment,
  consignment,
  noriaFreight,
} from "../src/flight/berthCargo";
import { outerTraffic, yieldToTraffic } from "../src/flight/traffic";
import { cargoGoal, docks, plotGoal, station } from "../src/flight/missions";
import { line } from "../src/flight/express";
import { tickNoria } from "../src/flight/noria";
import { priorities } from "../src/flight/priorities";

function docked(from: "prism" | "echo" = "prism") {
  const b = freshLegacy();
  b.network = { ...network(b), noria: "saved" };
  b.missions = { active: [0], pin: 0, done: [] };
  const s = enterSector(b);
  s.nav = { system: "voile", seed: 81, index: docks[from][1] };
  const axis = line("voile", from === "echo").axis;
  s.pos.copyFrom(s.target.pos.add(axis.scale(80)));
  expect(requestBerth(s)).toBe(true);
  lockBerth(s);
  return { s, b };
}
it("Noria quitte le banc avant de rejoindre le trafic, y compris sur un profil β46", () => {
  const { s, b } = docked();
  const find = () => outerTraffic(s).find((c) => c.noria);
  expect(find()).toBeDefined();
  s.noriaDeparture = s.time;
  expect(find()).toBeUndefined();
  s.time += 5.99;
  const copy = enterSector(b, structuredClone(sectorSave(s)));
  expect(copy.noriaInService).toBe(false);
  s.time += 0.02;
  expect(find()).toBeDefined();
  s.nav!.system = "oris";
  expect(find()).toBeUndefined();
  const old = enterSector(
    { ...b, network: { ...network(b), noria: "heard" } },
    sectorSave(s),
  );
  old.nav!.system = "voile";
  expect(outerTraffic(old).some((c) => c.noria)).toBe(false);
});

it("un seul salut à portée, après les alertes, sans toucher au cap ni au pli express", () => {
  const { s, b } = docked();
  s.moored = undefined;
  s.express = { from: "prism", start: 0 };
  const target = s.nav,
    dispatch = s.express;
  const tug = outerTraffic(s).find((c) => c.noria)!;
  s.pos.copyFrom(tug.pos).x += 1060;
  expect(tickNoria(s, b)).toBeUndefined();
  s.pos.x -= 800;
  s.contact = 0.4;
  expect(tickNoria(s, b)).toBeUndefined();
  s.contact = Infinity;
  const call = tickNoria(s, b)!;
  expect(call.event).toBe("greeting");
  expect(s.nav).toBe(target);
  expect(s.express).toBe(dispatch);
  expect(call.bank.credits).toBe(b.credits);
  const copy = enterSector(call.bank, structuredClone(sectorSave(s)));
  expect(outerTraffic(copy)).toEqual(outerTraffic(s));
  expect(tickNoria(copy, call.bank)).toBeUndefined();
  expect(call.bank.network?.noriaGreeted).toBe(true);
});

it("un tour complet sans empiéter sur les quais, les civils ni Ibis", () => {
  const { s } = docked();
  s.moored = undefined;
  s.express = { from: "prism", start: 0 };
  let min = Infinity;
  const leg = line("voile");
  for (let i = 0; i <= 2100; i++) {
    s.time = i / 10;
    const all = outerTraffic(s),
      tug = all.find((c) => c.noria)!;
    min = Math.min(min, V.Distance(tug.pos, leg.a), V.Distance(tug.pos, leg.b));
    for (const other of all)
      if (other !== tug) min = Math.min(min, V.Distance(tug.pos, other.pos));
  }
  expect(min).toBeGreaterThan(80);
  const tug = outerTraffic(s).find((c) => c.noria)!;
  s.pos.copyFrom(tug.pos);
  yieldToTraffic(s);
  expect(V.Distance(tug.pos, s.pos)).toBeCloseTo(16);
  expect(s.hull).toBe(100);
});

it("aucun chargement à distance, sans secours, sur offre périmée ou soute occupée", () => {
  const { s, b } = docked();
  const offer = consignment(s, b)!;
  expect(consignment(s, freshLegacy())).toBeUndefined();
  s.moored = undefined;
  expect(noriaFreight(s, b)).toEqual(offer);
  expect(confirmConsignment(s, b, offer)).toBeUndefined();
  s.moored = true;
  expect(confirmConsignment(s, b, { ...offer, fee: 150 })).toBeUndefined();
  s.haul = { kind: "ore", fee: 99 };
  expect(confirmConsignment(s, b, offer)).toBeUndefined();
  expect(s.haul.kind).toBe("ore");
  s.haul = undefined;
  s.freight = { from: "khepri", phase: "loaded" };
  expect(consignment(s, b)).toBeUndefined();
  expect(s.target).toBe(sites.voile[4]);
});

it.each(["prism", "echo"] as const)(
  "livraison depuis %s, détour, reprise, paiement unique et retour facultatif",
  (from) => {
    const { s, b } = docked(from);
    const pad = berthPose(s, berthSeconds);
    const to = from === "prism" ? "echo" : "prism";
    const offer = consignment(s, b)!;
    expect(offer).toMatchObject({
      action: "load",
      count: 6,
      noriaTo: to,
      fee: 65,
    });
    expect(confirmConsignment(s, b, offer)).toBe(b);
    expect(cargo(s)).toBe(6);
    expect(undock(s, pad)).toBe(true);
    s.moored = undefined;
    expect(s.nav?.delivery).toBe(true);
    expect(plot(s, b, 2)).toBe(true);
    const copy = enterSector(b, structuredClone(sectorSave(s)));
    const goal = cargoGoal(copy)!;
    expect(goal.index).toBe(docks[to][1]);
    expect(priorities(copy, b).find((p) => p.id === "freight")?.target).toEqual(
      goal,
    );
    expect(plotGoal(copy, b, goal)).toBe(true);
    copy.time += 300;
    const input = newInput();
    input.cruise = true;
    for (let i = 0; i < 2600 && input.cruise; i++) copy.tick(input, b.network);
    expect(station(copy)).toBe(to);
    expect(copy.collisionAt).toBeUndefined();
    expect(consignment(copy, b)).toBeUndefined();
    expect(requestBerth(copy)).toBe(true);
    lockBerth(copy);
    const restored = enterSector(b, structuredClone(sectorSave(copy)));
    const delivery = consignment(restored, b)!;
    expect(delivery.action).toBe("deliver");
    expect(confirmConsignment(restored, b, offer)).toBeUndefined();
    const paid = confirmConsignment(restored, b, delivery)!;
    expect(paid.credits).toBe(b.credits + 65);
    expect(paid.missions?.pin).toBe(0);
    expect(paid.network).toEqual(b.network);
    expect(confirmConsignment(restored, paid, delivery)).toBeUndefined();
    expect(cargo(restored)).toBe(0);
    expect(consignment(restored, paid)).toMatchObject({
      action: "load",
      noriaTo: from,
    });
  },
);
