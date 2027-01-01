import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import {
  berthPose,
  berthSeconds,
  launchPose,
  launchSeconds,
  lockBerth,
  nacreDeckZ,
  requestBerth,
  undock,
} from "../src/flight/berth";
import { docks, station } from "../src/flight/missions";
import { station as hub, newInput } from "../src/flight/model";
import { organize } from "../src/flight/formation";
import { allCraft } from "../src/flight/fleet";
import { consignment, confirmConsignment } from "../src/flight/berthCargo";

it.each(Object.entries(docks))(
  "%s · sortie sans impact, sauvegarde extérieure et reprise des huit coques",
  (port, [system, index]) => {
    for (const craft of allCraft) {
      const bank = { ...freshLegacy(), craft };
      const s = enterSector(bank);
      s.nav = { system, index, seed: 81 };
      s.pos.copyFrom(s.target.pos).addInPlace(new V(-35, 42, 58));
      organize(s, 3, "V");
      expect(requestBerth(s)).toBe(true);
      lockBerth(s);
      const before = structuredClone(s.group);
      const pad = berthPose(s, berthSeconds);
      expect(undock(s, pad)).toBe(true);
      const start = launchPose({ pad, time: 0 });
      expect(start).toMatchObject({
        lift: 1,
        turn: 0,
        y: -1.1,
        z: 14,
        open: 1,
      });
      const end = launchPose({ pad, time: launchSeconds });
      expect(end).toMatchObject({
        lift: 0,
        turn: 1,
        chase: 1,
        run: 1,
        thrust: 0,
      });
      const origin = pad.origin ?? (pad.nacre ? new V(0, 0, nacreDeckZ) : hub);
      expect(
        V.Distance(origin.add(s.forward.scale(end.z)), s.pos),
      ).toBeLessThan(0.001);
      expect(s.distance).toBeCloseTo(90);
      expect(station(s)).toBe(port);
      expect(s.speed).toBe(0);
      expect(s.group).toEqual(before);
      s.moored = undefined;
      const copy = enterSector(bank, structuredClone(sectorSave(s)));
      expect(copy.moored).toBeFalsy();
      const input = newInput();
      input.keys.add("forward");
      for (let i = 0; i < 90; i++) copy.tick(input);
      expect(copy.distance).toBeGreaterThan(90);
      expect(copy.collisionAt).toBeUndefined();
    }
  },
);

it("les portes restent ouvertes jusqu'au passage de la caméra, départ refusé sans ancrage", () => {
  const s = enterSector(freshLegacy());
  const pad = berthPose(s, berthSeconds);
  expect(undock(s, pad)).toBe(false);
  lockBerth(s);
  expect(undock(s, berthPose(s, 1))).toBe(false);
  let last = 0;
  for (let i = 0; i <= 168; i++) {
    const out = launchPose({ pad, time: i / 60 });
    expect(out.z).toBeGreaterThanOrEqual(last);
    if (out.z < 85) expect(out.open).toBe(1);
    last = out.z;
  }
});

it("conserve le quai de départ lors du chargement et retrouve la cargaison après une interruption", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  lockBerth(s);
  const pad = berthPose(s, berthSeconds);
  const next = confirmConsignment(s, b, consignment(s, b)!)!;
  expect(station(s)).toBeUndefined();
  expect(undock(s, pad)).toBe(true);
  s.moored = undefined;
  const copy = enterSector(next, structuredClone(sectorSave(s)));
  expect(copy.freight).toMatchObject({ phase: "loaded", from: "khepri" });
  expect(copy.forward.z).toBeCloseTo(1);
  expect(copy.time).toBe(0);
  expect(copy.speed).toBe(0);
});
