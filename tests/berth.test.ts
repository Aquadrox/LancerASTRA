import { expect, it } from "vitest";
import { station } from "../src/flight/missions";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { allCraft } from "../src/flight/fleet";
import { dockServices } from "../src/flight/services";
import { berthSeconds, berthPose, requestBerth } from "../src/flight/berth";
import { ShipState } from "../src/flight/model";
import { arrival } from "./dockArrival";
it("le sas n’intercepte ni l’entraînement, ni Nacre, ni un passage à pleine vitesse", () => {
  expect(requestBerth(new ShipState())).toBe(false);
  const s = enterSector(freshLegacy());
  s.vel.z = 35;
  expect(requestBerth(s)).toBe(false);
  expect(s.speed).toBe(35);
  s.vel.z = 0;
  s.freight = { phase: "offer", from: "nacre" };
  s.pos.copyFrom(s.target.pos);
  expect(station(s)).toBe("forge");
  expect(requestBerth(s)).toBe(false);
  s.nav = { system: "oris", seed: 1, index: 2 };
  s.pos.copyFrom(s.target.pos);
  expect(requestBerth(s)).toBe(false);
});
it("freine une seule fois et conserve le fret, les ailiers, la prime et le rapport prioritaire", () => {
  const { ship, legacy } = arrival();
  const before = structuredClone(dockServices(ship, legacy));
  ship.throttle = 27;
  ship.vel.z = -25;
  ship.spin.x = 0.4;
  ship.bank = 0.3;
  ship.drive.tick(true, true, 0.2);
  const energy = ship.drive.snapshot();
  expect(requestBerth(ship)).toBe(true);
  expect([ship.speed, ship.throttle, ship.bank, ship.spin.length()]).toEqual([
    0, 0, 0, 0,
  ]);
  expect(ship.boosting).toBe(false);
  expect(ship.drive.snapshot()).toEqual(energy);
  const saved = structuredClone(sectorSave(ship));
  for (let i = 0; i <= 400; i++) berthPose(ship, i / 60);
  expect(sectorSave(ship)).toEqual(saved);
  const resumed = enterSector(legacy, saved);
  expect(dockServices(resumed, legacy)).toEqual(before);
  expect(resumed.group).toEqual(ship.group);
  expect(resumed.freight).toEqual(ship.freight);
});
it.each(allCraft)(
  "%s · le vaisseau est centré avant le seuil et la plateforme attend le passage",
  (craft) => {
    const s = enterSector({ ...freshLegacy(), craft });
    s.pos.set(54, -20, -60);
    expect(requestBerth(s)).toBe(true);
    let previous = berthPose(s, 0);
    const phases = new Set<number>();
    for (let frame = 1; frame <= 360; frame++) {
      const pose = berthPose(s, frame / 60);
      phases.add(pose.phase);
      expect(pose.z).toBeLessThanOrEqual(previous.z);
      if (pose.z <= 68) {
        expect(pose.open).toBe(1);
        expect(Math.abs(pose.x)).toBe(0);
        expect(Math.abs(pose.y)).toBeLessThanOrEqual(1.1);
      }
      if (pose.lift > 0) expect(pose.z).toBeLessThan(15);
      previous = pose;
    }
    expect([...phases]).toEqual([0, 1, 2, 3, 4]);
    expect(previous).toEqual(berthPose(s, berthSeconds));
    expect(previous).toMatchObject({ x: 0, y: -1.1, z: 14, open: 1, lift: 1 });
  },
);
