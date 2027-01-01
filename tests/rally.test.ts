import { expect, it } from "vitest";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { jump, sites, type System } from "../src/flight/atlas";
import { newInput } from "../src/flight/model";
import { escort } from "../src/flight/convoy";
import {
  gateApproach,
  gateExit,
  layouts,
  organize,
  wingDistance,
  toggleRally,
} from "../src/flight/formation";
import { data } from "./wingArrival";

const bank = freshLegacy();
function departing() {
  const s = enterSector(bank);
  s.freight = { from: "khepri", phase: "loaded" };
  s.pos.z = 800;
  s.vel.z = s.throttle = 110;
  organize(s, 3, "Escorte");
  s.group!.members[2].p = [0, 0, 125];
  return s;
}
it("rattrapage sans téléporter, puis reprise du cap et des gaz", () => {
  const s = departing(),
    i = newInput();
  const g = s.group!;
  const laggard = g.members[2];
  const old = laggard.p.slice();
  expect(toggleRally(s)).toBe(true);
  expect(laggard.p).toEqual(old);
  i.cruise = true;
  for (let n = 0; n < 90; n++) s.tick(i);
  expect(s.speed).toBeCloseTo(58, 0);
  expect(s.throttle).toBe(110);
  expect(i.cruise).toBe(true);
  expect(g.rallyUntil).toBeDefined();
  const saved = structuredClone(sectorSave(s));
  const copy = enterSector(bank, saved);
  for (let n = 0; n < 390; n++) copy.tick(i);
  expect(copy.group?.rallyUntil).toBeUndefined();
  expect(copy.group?.layout).toBe("Escorte");
  expect(copy.group?.order).toBe("Protéger");
  expect(copy.speed).toBeGreaterThan(108);
  expect(wingDistance(copy, copy.group!.members[2])).toBeLessThan(110);
  expect(saved.flight.group).toEqual(g);
  expect(copy.freight).toEqual(s.freight);
});
it.each(["brake", "forward", "boost", "drift"] as const)(
  "commande %s prioritaire sur le rappel",
  (action) => {
    const s = departing(),
      i = newInput();
    toggleRally(s);
    for (let n = 0; n < 80; n++) s.tick(i);
    const speed = s.speed;
    i.keys.add(action);
    s.tick(i);
    expect(s.group!.rallyUntil).toBeUndefined();
    if (action === "brake") expect(s.speed).toBeLessThan(speed);
  },
);
it("annulation, expiration et respect de la voie rapide et de Mira", () => {
  const s = departing(),
    i = newInput();
  expect(toggleRally(s)).toBe(true);
  expect(toggleRally(s)).toBe(true);
  expect(s.group!.rallyUntil).toBeUndefined();
  s.group!.members[2].p[2] = -3000;
  toggleRally(s);
  for (let n = 0; n < 722; n++) s.tick(i);
  expect(s.group!.rallyUntil).toBeUndefined();
  s.freight!.lane = true;
  expect(toggleRally(s)).toBe(false);
  const m = enterSector(bank);
  expect(toggleRally(m)).toBe(false);
  organize(m, 3, "Auto");
  escort(m, { ...bank, deliveries: 1 });
  expect(m.courier?.escort).toBeDefined();
  expect(toggleRally(m)).toBe(false);
});
it("le portail reste franchissable avec le Cormoran en retard", () => {
  const s = enterSector(data.legacy, data.sector);
  expect(gateApproach(s)).toBe(true);
  expect(toggleRally(s)).toBe(true);
  s.tick(newInput());
  expect(s.group!.members.filter((w) => w.ready)).toHaveLength(2);
  expect(jump(s)).toBe(true);
  expect(s.nav?.system).toBe("voile");
  expect(s.haul).toEqual({ kind: "ore", fee: 127 });
  expect(gateExit(s)).toBe(true);
  expect(s.group?.sync).toBe(true);
  expect(s.group?.rallyUntil).toBeUndefined();
  for (const w of s.group!.members) {
    const delta = V.FromArray(w.p).subtract(s.pos);
    expect(V.Dot(delta, s.forward)).toBeLessThan(-30);
    expect(delta.length()).toBeLessThan(55);
  }
  for (let j = 0; j < 245; j++) s.tick(newInput());
  expect(gateExit(s)).toBe(false);
  expect(s.group?.layout).toBe("Escorte");
  expect(s.group?.members.every((w) => w.ready)).toBe(true);
});
it.each(layouts)("arrivée par le haut aux six quais · %s", (layout) => {
  for (const system of Object.keys(sites) as System[]) {
    for (const [index, site] of sites[system].entries()) {
      if (
        !["mine", "outpost", "forge", "solar", "ice", "refuge"].includes(
          site.action ?? "",
        )
      )
        continue;
      let s = enterSector(bank);
      s.nav = { system, index, seed: 81 };
      s.pos.copyFrom(site.pos).y += 84;
      s.q.copyFrom(Q.RotationYawPitchRoll(0, Math.PI / 2, 0));
      organize(s, 3, layout);
      const input = newInput();
      for (let frame = 0; frame < 530 && s.group!.berth?.count !== 3; frame++) {
        const before = s.group!.berth?.count ?? 0;
        s.tick(input);
        if (s.group!.berth!.count > before + 1)
          throw Error("amarrage simultané");
        if (frame === 75) s = enterSector(bank, structuredClone(sectorSave(s)));
      }
      expect(s.group!.berth?.count, site.name).toBe(3);
      expect(toggleRally(s)).toBe(false);
      for (const w of s.group!.members)
        expect(wingDistance(s, w)).toBeGreaterThan(20);
    }
  }
});
it("reprend une ancienne file sans places enregistrées", () => {
  const s = enterSector(bank);
  organize(s, 3, "File");
  s.group!.berth = { site: s.target.name, count: 1 };
  const save = structuredClone(sectorSave(s)),
    copy = enterSector(bank, save);
  for (let n = 0; n < 480; n++) copy.tick(newInput());
  expect(copy.group!.berth?.count).toBe(3);
  expect(save.flight.group?.berth).toEqual({ site: s.target.name, count: 1 });
});
it("le Sillage peut distancer puis rappeler le Cormoran sur la liaison locale", () => {
  const s = enterSector({ ...bank, craft: "sillage" }),
    i = newInput();
  s.freight = { from: "khepri", phase: "free" };
  organize(s, 3, "File");
  const group = s.group!;
  i.keys.add("forward");
  for (let n = 0; n < 255; n++) {
    if (n === 120) i.keys.add("boost");
    s.tick(i);
  }
  i.keys.clear();
  expect(wingDistance(s, group.members[2])).toBeGreaterThan(215);
  expect(toggleRally(s)).toBe(true);
  for (let n = 0; n < 240; n++) s.tick(i);
  expect(group.rallyUntil).toBeUndefined();
  expect(wingDistance(s, group.members[2])).toBeLessThan(140);
  expect(group.layout).toBe("File");
  expect(s.collisionAt).toBeUndefined();
});
it("inclut les roches voisines d’un ailier éloigné dans l’évitement", () => {
  const s = departing(),
    i = newInput();
  s.nav = { system: "oris", index: 1, seed: 81 };
  const rock = s.bodies.find(
    (b) => V.Distance(b.pos, s.pos) > 900 && b.radius > 30,
  )!;
  const w = s.group!.members[2];
  w.p = rock.pos.asArray();
  s.tick(i);
  expect(w.avoiding).toBe(true);
  expect(V.Distance(V.FromArray(w.p), rock.pos)).toBeGreaterThan(
    rock.radius + 5,
  );
});

it("les trois ailiers suivent le voyage jusqu’au portail d’Oris sans prendre de retard", () => {
  const s = enterSector(bank);
  s.nav = { system: "khepri", index: 0, seed: 81 };
  organize(s, 3, "Escorte");
  const input = newInput();
  input.cruise = true;
  let traveled = 0;
  let gap = 0;
  for (let frame = 0; frame < 2400 && input.cruise; frame++) {
    s.tick(input);
    if (input.travel?.axis) traveled++;
    for (const w of s.group!.members) gap = Math.max(gap, wingDistance(s, w));
  }
  expect(traveled).toBeGreaterThan(300);
  expect(gap).toBeLessThan(215);
  expect(s.dockable).toBe(true);
  for (let frame = 0; frame < 180; frame++) s.tick(input);
  expect(s.group!.members.filter((w) => w.ready)).toHaveLength(3);
});
