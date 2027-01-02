import { expect, it } from "vitest";
import {
  Quaternion as Q,
  Vector3 as V,
} from "@babylonjs/core/Maths/math.vector";
import {
  hiddenGate,
  sites,
  discoverPassage,
  targets,
} from "../src/flight/atlas";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { passageSignal } from "../src/flight/passage";

function approach(system: "voile" | "solis" = "voile", range = 3000) {
  const b = freshLegacy();
  const s = enterSector(b);
  s.nav = { system, index: 4, seed: 81 };
  b.scans = [system];
  const gate = hiddenGate(system)!;
  s.pos.copyFrom(gate.pos).z -= range;
  s.q.copyFrom(Q.Identity());
  s.vel.setAll(0);
  return { b, s, gate };
}

for (const system of ["voile", "solis"] as const) {
  it(
    system + " · le relevé ouvre cinq paliers, sans dévoiler le passage",
    () => {
      const { b, s, gate } = approach(system);
      s.pos.copyFrom(sites[system][4].pos);
      expect(passageSignal(s, b)).toBeDefined();
      for (const [range, level] of [
        [5299, 1],
        [4100, 2],
        [3000, 3],
        [2100, 4],
        [901, 5],
      ]) {
        s.pos.copyFrom(gate.pos).z -= range;
        expect(passageSignal(s, b)).toEqual({
          level,
          trend: "Stable",
          direction: "Devant",
          turn: undefined,
        });
        expect(discoverPassage(s, b)).toBe(b);
        expect(
          targets(s.nav!, true, b.network?.passage).some((x) => x.site.worm),
        ).toBe(false);
      }
      s.pos.z++;
      expect(passageSignal(s, b)).toBeUndefined();
      const known = discoverPassage(s, b);
      expect(known.network?.passage).toBe(true);
      expect(
        targets(s.nav!, true, known.network?.passage).some((x) => x.site.worm),
      ).toBe(true);
      s.pos.z -= 1500;
      expect(passageSignal(s, known)).toBeUndefined();
    },
  );
}

it("écoute locale uniquement, découverte fortuite toujours possible sans relevé", () => {
  const { s, b, gate } = approach("voile", 5300);
  expect(passageSignal(s, b)).toBeUndefined();
  s.pos.z += 100;
  b.scans = ["solis"];
  expect(passageSignal(s, b)).toBeUndefined();
  b.scans = undefined;
  expect(passageSignal(s, b)).toBeUndefined();
  s.pos.copyFrom(gate.pos);
  expect(discoverPassage(s, b).network?.passage).toBe(true);
});

it("le déplacement réel prime sur les gaz et le cap, même après reprise", () => {
  const { s, b } = approach();
  s.throttle = 100;
  s.vel.set(200, 0, -50);
  expect(passageSignal(s, b)).toMatchObject({
    trend: "Faiblit",
    direction: "Devant",
  });
  s.q.copyFrom(Q.RotationAxis(V.Up(), Math.PI));
  s.vel.z = 20;
  const before = sectorSave(s);
  const cue = passageSignal(s, b);
  expect(cue).toMatchObject({
    trend: "Se renforce",
    direction: "Demi-tour",
    turn: undefined,
  });
  expect(sectorSave(s)).toEqual(before);
  expect(passageSignal(enterSector(b, before), b)).toEqual(cue);
  for (const speed of [-1, 0, 1]) {
    s.vel.z = speed;
    expect(passageSignal(s, b)?.trend).toBe("Stable");
  }
});

it("la flèche suit le roulis et distingue l’hémisphère arrière", () => {
  const { s, b, gate } = approach();
  s.pos.x -= 2000;
  expect(passageSignal(s, b)).toMatchObject({ turn: 90, direction: "Droite" });
  s.q.copyFrom(Q.RotationAxis(V.Forward(), Math.PI / 2));
  expect(passageSignal(s, b)).toMatchObject({ turn: 180, direction: "Bas" });
  s.pos.z = gate.pos.z + 100;
  expect(passageSignal(s, b)).toMatchObject({ direction: "Derrière" });
});

it("le compas cède la place aux alertes, au saut et à l’arrimage", () => {
  const { b, s } = approach();
  s.contact = 0.5;
  expect(passageSignal(s, b)).toBeUndefined();
  s.contact = Infinity;
  s.nav!.arrival = s.time;
  expect(passageSignal(s, b)).toBeUndefined();
  s.time += 3;
  expect(passageSignal(s, b)).toBeDefined();
  s.moored = true;
  expect(passageSignal(s, b)).toBeUndefined();
});
