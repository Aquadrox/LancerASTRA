import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { newInput } from "../src/flight/model";
import { layouts } from "../src/flight/formation";
import { plot } from "../src/flight/atlas";
import { sectorSave, enterSector } from "../src/flight/checkpoint";
import { beltFlight } from "./beltFlight";

for (const system of ["oris", "lyr"] as const)
  it.each(layouts)(
    system + " · %s · freine puis rejoint le quai avec trois ailiers",
    (layout) => {
      const { s } = beltFlight(system, layout),
        input = newInput();
      const nav = { ...s.nav };
      input.cruise = true;
      let accepted = 0,
        separation = Infinity,
        clearance = Infinity,
        gap = Infinity,
        furthest = 0,
        contact = 0;
      for (let frame = 0; frame < 1600 && !s.dockable; frame++) {
        s.tick(input);
        gap = Math.min(gap, s.nearest);
        const group = [s.pos];
        for (const w of s.group!.members) {
          const p = V.FromArray(w.p);
          for (const v of group)
            separation = Math.min(separation, V.Distance(v, p));
          group.push(p);
          furthest = Math.max(furthest, V.Distance(p, s.pos));
          for (const b of s.bodies)
            clearance = Math.min(clearance, V.Distance(p, b.pos) - b.radius);
        }
        if (accepted && Number.isFinite(s.contact)) contact++;
        if (!input.cruise && input.bypass) {
          expect(s.speed).toBeLessThan(1);
          expect(input.bypass.points.length).toBeGreaterThan(0);
          accepted++;
          input.cruise = true;
        }
      }
      expect([accepted, contact]).toEqual([1, 0]);
      expect(s.dockable).toBe(true);
      expect(s.nav).toEqual(nav);
      expect(s.haul).toEqual({ kind: "ore", fee: 127 });
      expect(s.group?.layout).toBe(layout);
      expect(s.group?.members).toHaveLength(3);
      expect(input.bypass).toBeUndefined();
      expect(s.guidanceStop).toBeUndefined();
      expect(gap).toBeGreaterThan(0);
      expect(separation).toBeGreaterThan(19);
      expect(clearance).toBeGreaterThan(5.99);
      expect(furthest).toBeLessThan(215);
    },
  );
it("enchaîne deux étapes à Lyr et ne reprend pas seul après suspension", () => {
  const { s, b } = beltFlight("lyr", "V");
  s.pos.set(560, 45, -680);
  const i = newInput();
  i.cruise = true;
  for (let n = 0; n < 800 && !i.bypass; n++) s.tick(i);
  expect(i.bypass?.points).toHaveLength(2);
  const saved = structuredClone(sectorSave(s));
  const copy = enterSector(b, saved),
    j = newInput();
  for (let n = 0; n < 120; n++) copy.tick(j);
  expect(j.bypass?.points).toHaveLength(2);
  expect(j.cruise).toBe(false);
  expect(copy.speed).toBeLessThan(1);
  j.cruise = true;
  let second = false;
  for (let n = 0; n < 1200 && j.cruise; n++) {
    copy.tick(j);
    if (j.bypass?.index === 1) second = true;
  }
  expect(second).toBe(true);
  expect(copy.dockable).toBe(true);
  expect(copy.collisionAt).toBeUndefined();
  expect(saved.flight.guidanceStop).toBeDefined();
});
it("rend la main immédiatement et oublie les étapes après changement de cap", () => {
  const { s, b } = beltFlight("lyr", "V"),
    i = newInput();
  i.cruise = true;
  for (let n = 0; n < 90; n++) s.tick(i);
  expect(i.bypass?.points).toHaveLength(1);
  expect(plot(s, b, 0)).toBe(true);
  expect(s.waitingForBypass).toBe(false);
  i.keys.add("left");
  s.tick(i);
  expect(i.bypass).toBeUndefined();
  expect(i.cruise).toBe(false);
  expect(s.vel.x).toBeLessThan(0);
});
it("ne force pas un passage fermé et laisse le pilote se dégager", () => {
  const { s } = beltFlight("oris", "Auto"),
    i = newInput();
  const wall = [
    V.Up(),
    V.Right(),
    V.Forward(),
    V.Down(),
    V.Left(),
    V.Backward(),
  ].map((axis) => ({ pos: s.pos.add(axis.scale(21)), radius: 12 }));
  Object.defineProperty(s, "bodies", { value: wall });
  s.guidanceStop = s.time;
  s.tick(i);
  expect(i.bypass?.points).toEqual([]);
  expect(i.cruise).toBe(false);
  i.keys.add("right");
  s.tick(i);
  expect(s.waitingForBypass).toBe(false);
  expect(s.vel.x).toBeGreaterThan(0);
});
