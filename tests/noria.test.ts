import { expect, it } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { network, noria, noriaIndex, plot, sites } from "../src/flight/atlas";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { line } from "../src/flight/express";
import { newInput } from "../src/flight/model";
import {
  linkProgress,
  startLink,
  tickNoria,
  toggleNoria,
  yieldToNoria,
} from "../src/flight/noria";

function freighter() {
  const b = freshLegacy(),
    s = enterSector(b);
  s.nav = {
    system: "voile",
    index: 0,
    seed: 81,
    tracking: 2,
    mandate: 3,
    destination: "oris",
    endpoint: 4,
    delivery: true,
    reverse: true,
  };
  s.haul = { kind: "ore", fee: 143 };
  s.express = { from: "prism", start: 0 };
  const { a, b: end } = line("voile");
  s.pos.copyFrom(V.Lerp(a, end, 0.2));
  return { s, b };
}

it("reçoit une seule fois sur la ligne sans détourner le pilote, même en voyage", () => {
  const { s, b } = freighter();
  const course = s.nav;
  s.vel.z = 2200;
  expect(toggleNoria(s, network(b), true)).toBe(false);
  const heard = tickNoria(s, b)!;
  expect(heard.event).toBe("heard");
  expect(s.nav).toBe(course);
  expect(s.speed).toBe(2200);
  expect(tickNoria(s, heard.bank)).toBeUndefined();
  s.pos.copyFrom(sites.voile[5].pos);
  expect(toggleNoria(s, network(heard.bank))).toBe(true);
  expect(toggleNoria(s, network(heard.bank))).toBe(true);
  s.time += 11;
  expect(toggleNoria(s, network(heard.bank))).toBe(false);
  expect(toggleNoria(s, network(heard.bank), true)).toBe(true);
  expect(s.target).toBe(noria);
  const resumed = enterSector(heard.bank, structuredClone(sectorSave(s)));
  expect(toggleNoria(resumed, network(heard.bank))).toBe(true);
  expect(resumed.nav).toEqual(course);
  expect(resumed.haul).toEqual(s.haul);
  expect(resumed.express).toEqual(s.express);
});
it("rejoint le cargo depuis le couloir, reprend à mi-transfert puis paie une seule fois", () => {
  const { s, b } = freighter(),
    course = s.nav;
  const heard = tickNoria(s, b)!.bank;
  const n = network(heard);
  toggleNoria(s, n);
  expect(startLink(s, n)).toBe(false);
  const input = newInput();
  input.cruise = true;
  for (let i = 0; i < 60 * 75 && input.cruise; i++) s.tick(input, n);
  expect(s.dockable).toBe(true);
  expect(startLink(s, n)).toBe(true);
  for (let i = 0; i < 120; i++) s.tick(input, n);
  expect(startLink(s, n)).toBe(false);
  expect(tickNoria(s, heard)).toBeUndefined();
  const restored = enterSector(heard, structuredClone(sectorSave(s)));
  expect(linkProgress(restored)).toBeCloseTo(0.5);
  for (let i = 0; i < 121; i++) restored.tick(input, n);
  const paid = tickNoria(restored, heard)!;
  expect(paid.event).toBe("saved");
  expect(paid.bank.credits).toBe(b.credits + 75);
  expect(restored.nav).toEqual(course);
  expect(restored.haul).toEqual(s.haul);
  expect(restored.express).toEqual(s.express);
  expect(toggleNoria(restored, network(paid.bank), true)).toBe(false);
  expect(tickNoria(restored, paid.bank)).toBeUndefined();
  expect(tickNoria(s, paid.bank)).toBeUndefined();
  expect(s.nav).toEqual(course);
});
it("interrompt hors portée et à 35 m/s, laisse réessayer ou changer de destination", () => {
  const { s, b } = freighter();
  const heard = tickNoria(s, b)!.bank;
  const n = network(heard);
  toggleNoria(s, n);
  s.pos.copyFrom(noria.pos).z -= 95;
  s.vel.setAll(0);
  expect(startLink(s, n)).toBe(true);
  s.vel.x = 35;
  expect(tickNoria(s, heard)?.event).toBe("broken");
  s.vel.x = 0;
  expect(startLink(s, n)).toBe(true);
  s.pos.z--;
  expect(tickNoria(s, heard)?.event).toBe("broken");
  s.pos.z++;
  expect(startLink(s, n)).toBe(true);
  expect(plot(s, heard, 5)).toBe(true);
  expect(s.nav?.index).toBe(5);
  expect(s.nav?.linkStarted).toBeUndefined();
  s.time += 10;
  expect(tickNoria(s, heard)).toBeUndefined();
  expect(s.target).toBe(sites.voile[5]);
});
it("aucun SOS sur les quais ou dans un autre système, séparation douce près de Noria", () => {
  const { s, b } = freighter();
  s.pos.copyFrom(sites.voile[4].pos);
  expect(tickNoria(s, b)).toBeUndefined();
  s.pos.copyFrom(noria.pos).z -= 8;
  s.nav!.system = "oris";
  expect(tickNoria(s, b)).toBeUndefined();
  s.nav!.system = "voile";
  s.vel.set(5, 0, 24);
  yieldToNoria(s);
  expect(s.vel.asArray()).toEqual([5, 0, 0]);
  expect(V.Distance(noria.pos, s.pos)).toBe(16);
  s.moored = true;
  expect(tickNoria(s, b)).toBeUndefined();
  expect(s.nav?.index).not.toBe(noriaIndex);
});
