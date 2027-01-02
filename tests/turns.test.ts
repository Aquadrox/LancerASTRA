import { it, expect } from "vitest";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { allCraft, type Craft } from "../src/flight/fleet";
import { docks, type Port } from "../src/flight/missions";
import { newInput } from "../src/flight/model";
import { alertKind } from "../src/flight/alerts";
import { bearing } from "../src/flight/aim";
import { approachLight, requestBerth } from "../src/flight/berth";

function approach(port: Port, craft: Craft, yaw: number, pitch = 0) {
  const s = enterSector({ ...freshLegacy(), craft });
  const [system, index] = docks[port];
  s.nav = { system, index, seed: 81 };
  s.pos.copyFrom(s.target.pos).z -= 350;
  const rad = Math.PI / 180;
  s.q.copyFrom(Q.RotationYawPitchRoll(yaw * rad, pitch * rad, 0));
  s.throttle = s.specs.speed;
  s.vel.copyFrom(s.forward.scale(s.throttle));
  const input = newInput();
  input.cruise = true;
  return { s, input };
}

it.each(allCraft)(
  "%s · six caps de reprise à 350 m des onze terminaux",
  (craft) => {
    for (const port of Object.keys(docks) as Port[]) {
      if (port === "outpost" || port === "forge") continue;
      for (const yaw of [0, 45, 90, 135, 180, -90]) {
        const { s, input } = approach(port, craft, yaw);
        let warning = false,
          pivot = false;
        for (
          let tick = 0;
          tick < 960 && (input.cruise || s.speed >= 1);
          tick++
        ) {
          s.tick(input);
          warning ||= alertKind(s) === "collision";
          if (input.turnDegrees !== undefined) {
            pivot = true;
            if (s.throttle) throw Error("Poussée pendant le virage");
          }
        }
        expect(
          [
            pivot,
            warning,
            s.collisionAt,
            s.guidanceStop,
            approachLight(s),
            requestBerth(s),
          ],
          port + " " + yaw,
        ).toEqual([yaw !== 0, false, undefined, undefined, "ready", true]);
      }
    }
  },
);
it("tourne vers le haut et l’arrière, puis remet les gaz progressivement", () => {
  const { s, input } = approach("prism", "vanguard", 180, 65);
  s.tick(input);
  expect(input.turnDegrees).toBeGreaterThan(100);
  let rising = false;
  for (let t = 0; t < 900 && input.cruise; t++) {
    s.tick(input);
    if (s.throttle > 0 && s.throttle < s.specs.speed * 0.6 && s.distance > 240)
      rising = true;
  }
  expect(rising).toBe(true);
  expect(s.dockable).toBe(true);
  expect(s.collisionAt).toBeUndefined();
});
it.each(["clic", "maintien"])(
  "%s · un obstacle dans la dérive résiduelle garde la priorité",
  (mode) => {
    const { s, input } = approach("prism", "vanguard", 180);
    if (mode === "maintien") {
      input.cruise = false;
      input.keys.add("assist");
    }
    const ahead = s.pos.add(new V(0, 0, -50)),
      flank = s.pos.add(new V(-22, 0, 0));
    Object.defineProperty(s, "bodies", {
      value: [
        { pos: ahead, radius: 12 },
        { pos: flank, radius: 12 },
      ],
    });
    s.tick(input);
    expect(s.nearest).toBeLessThan(8);
    expect(input.obstacleCenter).toBe(ahead);
    expect(alertKind(s)).toBe("collision");
    expect(input.cruise).toBe(false);
    expect(input.keys.has("assist")).toBe(false);
    expect(input.turnDegrees).toBeUndefined();
    expect(s.guidanceStop).toBeDefined();
    expect(s.throttle).toBe(0);
  },
);
it("affiche le flanc proche sans appeler au freinage quand on le longe", () => {
  const { s, input } = approach("prism", "vanguard", 0);
  input.cruise = false;
  const pos = s.pos.add(new V(30, 0, 4));
  Object.defineProperty(s, "bodies", { value: [{ pos, radius: 12 }] });
  s.tick(input);
  expect(alertKind(s)).toBe("near");
  expect(bearing(s, { pos: input.obstacleCenter! }).label).toBe("Droite");
  expect(s.speed).toBeCloseTo(110);
  for (let i = 0; i < 3; i++) s.tick(input);
  expect(bearing(s, { pos: input.obstacleCenter! }).label).toBe(
    "Arrière droite",
  );
  for (let i = 0; i < 40; i++) s.tick(input);
  expect(alertKind(s)).toBeUndefined();
});
it.each(["clic", "maintien"])(
  "%s · frein ou translation coupe le demi-tour sans relance après reprise",
  (mode) => {
    for (const control of ["brake", "left"] as const) {
      const { s, input } = approach("ice", "sillage", 180);
      if (mode === "maintien") {
        input.cruise = false;
        input.keys.add("assist");
      }
      for (let t = 0; t < 9; t++) s.tick(input);
      expect(input.turnDegrees).toBeGreaterThan(90);
      const before = s.vel.clone();
      input.keys.add(control);
      s.tick(input);
      expect(input.cruise).toBe(false);
      expect(input.keys.has("assist")).toBe(false);
      expect(input.turnDegrees).toBeUndefined();
      if (control === "left") expect(s.vel.x).toBeGreaterThan(before.x);
      else expect(s.speed).toBeLessThan(before.length());
      input.keys.delete(control);
      const copy = enterSector(freshLegacy(), structuredClone(sectorSave(s)));
      for (let t = 0; t < 120; t++) {
        s.tick(input);
        copy.tick(newInput());
      }
      expect(s.speed).toBeLessThan(1);
      expect(copy.pos.equalsWithEpsilon(s.pos)).toBe(true);
      expect(copy.nav).toEqual(s.nav);
    }
  },
);
