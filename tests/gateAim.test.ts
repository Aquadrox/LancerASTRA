import { expect, it } from "vitest";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import {
  crossing,
  gateAxis,
  gateIntersection,
  jump,
  sites,
  type System,
} from "../src/flight/atlas";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { gateAim } from "../src/flight/gateAim";
import { newInput, travelSpeed } from "../src/flight/model";

it("prédit la traversée oblique dans les deux sens sur chaque ouverture, jusqu’au bord", () => {
  const s = enterSector(freshLegacy());
  for (const system of Object.keys(sites) as System[]) {
    for (const [index, gate] of sites[system].entries()) {
      if (!gate.to) continue;
      const normal = gateAxis(gate);
      const tangent = V.Cross(normal, V.Up()).normalize();
      for (const sign of [-1, 1]) {
        const dir = normal.scale(sign).add(tangent.scale(0.6)).normalize();
        for (const offset of [0, 77.99, 78, 78.01, 130]) {
          s.nav = { system, index, seed: 81 };
          s.vel.copyFrom(dir.scale(travelSpeed));
          const point = gate.pos.add(tangent.scale(offset));
          const prev = point.subtract(dir.scale(17));
          s.pos.copyFrom(prev);
          const aim = gateAim(s, newInput(), true);
          expect(aim?.name).toBe(gate.name);
          expect(aim?.margin).toBeCloseTo(78 - offset);
          expect(aim?.action).toBe(offset <= 78 ? "pass" : "correct");
          s.pos.copyFrom(point.add(dir.scale(19)));
          expect(crossing(s, prev)).toBe(offset <= 78);
        }
      }
    }
  }
});

function approach(x = 0, y = 0) {
  const s = enterSector(freshLegacy());
  s.nav = { system: "oris", index: 0, seed: 81 };
  s.pos.set(x, y, -1150);
  s.q.copyFrom(Q.Identity());
  s.vel.set(0, 0, 0);
  return s;
}

it("situe la correction dans le repère du pilote après un roulis", () => {
  const s = approach(110);
  const i = newInput();
  expect(gateAim(s, i)).toMatchObject({
    side: "Gauche",
    margin: -32,
    action: "correct",
  });
  s.q.copyFrom(Q.RotationAxis(V.Forward(), Math.PI / 2));
  expect(gateAim(s, i)?.side).toBe("Haut");
  expect(gateAim(s, i)?.angle).toBeCloseTo(-Math.PI / 2);
  s.q.copyFrom(Q.Identity());
  s.pos.set(-88, 0, -1150);
  expect(gateAim(s, i)?.side).toBe("Droite");
  s.pos.set(0, 99, -1150);
  expect(gateAim(s, i)?.side).toBe("Bas");
});

it("distingue le seuil réel du saut, la dérive, la visée en charge et le cap bloqué", () => {
  const s = approach();
  const i = newInput();
  for (const speed of [0, 35, 36]) {
    s.vel.set(0, 0, speed);
    expect(gateAim(s, i)?.action).toBe(speed < 36 ? "accelerate" : "pass");
  }
  s.vel.set(10, 0, 100);
  expect(gateAim(s, i)).toMatchObject({ action: "correct", side: "Gauche" });
  i.travel = { manual: true, frames: 550 };
  expect(gateAim(s, i)).toMatchObject({ action: "pass", margin: 78 });
  i.travel.axis = s.vel.normalizeToNew();
  expect(gateAim(s, i)?.action).toBe("brake");
  const before = sectorSave(s);
  expect(
    gateAim(enterSector(freshLegacy(), structuredClone(before)), newInput())
      ?.action,
  ).toBe("correct");
  expect(sectorSave(s)).toEqual(before);
});

it("laisse la route intacte quand le pilote vise un autre portail", () => {
  const s = approach();
  const i = newInput();
  s.nav = { system: "khepri", index: 1, seed: 81, destination: "umbra" };
  s.pos.set(9200, 1800, 100);
  expect(gateAim(s, i)).toBeUndefined();
  i.travel = { manual: true, frames: 1 };
  expect(gateAim(s, i)?.name).toBe("Portail · Oris");
  expect(s.nav).toEqual({
    system: "khepri",
    index: 1,
    seed: 81,
    destination: "umbra",
  });
  s.pos.x += 3500;
  expect(gateAim(s, i)).toBeUndefined();
});

it("ne dévoile aucune extrémité du passage caché, même avec une ancienne sélection", () => {
  const s = approach();
  const i = newInput();
  i.travel = { manual: true, frames: 500 };
  for (const system of ["voile", "solis"] as const) {
    const index = sites[system].findIndex((g) => g.worm);
    const gate = sites[system][index];
    s.nav = { system, index, seed: 81 };
    s.pos.copyFrom(gate.pos).z -= 2900;
    expect(gateAim(s, i)).toBeUndefined();
    expect(gateAim(s, i, true)?.name).toBe(gate.name);
  }
});

it("écarte les trajectoires parallèles, les portes dépassées et les segments trop courts", () => {
  const s = approach();
  expect(gateIntersection(sites.oris[0], s.pos, V.Right())).toBeUndefined();
  s.vel.set(0, 0, 120);
  s.pos.z = -151;
  expect(crossing(s, new V(0, 0, -155))).toBe(false);
  s.pos.z = -149;
  expect(gateAim(s, newInput())).toBeUndefined();
});

it("laisse la priorité au guidage, au quai et aux alertes", () => {
  const s = approach(),
    i = newInput();
  i.keys.add("assist");
  expect(gateAim(s, i)).toBeUndefined();
  i.keys.clear();
  i.cruise = true;
  expect(gateAim(s, i)).toBeUndefined();
  i.cruise = false;
  i.travel = { manual: false, frames: 20 };
  expect(gateAim(s, i)).toBeUndefined();
  i.travel = undefined;
  s.moored = true;
  expect(gateAim(s, i)).toBeUndefined();
  s.moored = false;
  s.contact = 0.8;
  expect(gateAim(s, i)).toBeUndefined();
});

it("attend la fin de la bannière d’arrivée avant de viser le portail suivant", () => {
  const s = approach(),
    i = newInput();
  s.nav = { system: "khepri", index: 0, seed: 81 };
  s.pos.copyFrom(sites.khepri[0].pos);
  s.vel.set(0, 0, travelSpeed);
  expect(jump(s)).toBe(true);
  expect(s.nav.system).toBe("oris");
  s.time += 2.59;
  expect(gateAim(s, i)).toBeUndefined();
  s.time += 0.02;
  expect(gateAim(s, i)?.name).toBe("Portail · Le Voile");
});
