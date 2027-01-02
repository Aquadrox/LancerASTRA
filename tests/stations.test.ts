import { newInput } from "../src/flight/model";
import { allCraft } from "../src/flight/fleet";
import { it, expect } from "vitest";
import { isOutpost, sites, stationRadius } from "../src/flight/atlas";
import { docks, type Port } from "../src/flight/missions";
import { freshLegacy } from "../src/flight/expedition";
import { enterSector } from "../src/flight/checkpoint";
import { approachLight, requestBerth } from "../src/flight/berth";
import { stationDetail } from "../src/scene/stations";
import { silhouette } from "../src/scene/silhouette";

const piers = (Object.keys(docks) as Port[]).filter(
  (p) => p !== "outpost" && p !== "forge",
);
it("chaque station garde son volume de collision et une silhouette légère à distance", () => {
  expect(piers).toHaveLength(11);
  for (const port of piers) {
    const [system, index] = docks[port],
      site = sites[system][index];
    expect(isOutpost(site)).toBe(true);
    expect(site.action).toBe(port);
    const radius = stationRadius(site);
    for (const detailed of [true, false]) {
      const { hull, lights, guidance } = silhouette(port, detailed);
      expect(!!lights).toBe(detailed);
      expect(!!guidance).toBe(detailed);
      let triangles = 0,
        extent = 0;
      for (const part of lights ? [hull, lights, guidance!] : [hull]) {
        const pos = part.positions!;
        triangles += part.indices!.length / 3;
        if (part !== guidance)
          expect(part.colors?.length).toBe((pos.length * 4) / 3);
        expect(part.normals?.length).toBe(pos.length);
        expect(Math.max(...part.indices!)).toBeLessThan(pos.length / 3);
        for (let i = 0; i < pos.length; i += 3)
          extent = Math.max(extent, Math.hypot(pos[i], pos[i + 1], pos[i + 2]));
      }
      expect(extent, port).toBeLessThanOrEqual(radius);
      expect(extent, port).toBeGreaterThan(36);
      expect(triangles, port).toBeLessThan(detailed ? 8500 : 1400);
    }
  }
});
it("la marge de retour évite les alternances de détail en limite de portée", () => {
  for (const eco of [false, true]) {
    const range = eco ? 650 : 1100;
    expect(stationDetail((range - 1) ** 2, eco, false)).toBe(true);
    expect(stationDetail((range + 50) ** 2, eco, true)).toBe(true);
    expect(stationDetail((range + 50) ** 2, eco, false)).toBe(false);
    expect(stationDetail((range + 121) ** 2, eco, true)).toBe(false);
  }
});
it("les feux anticipent le freinage en approche frontale, sans agir sur les commandes", () => {
  const s = enterSector(freshLegacy());
  s.nav = { system: "voile", index: 4, seed: 12 };
  s.pos.copyFrom(s.target.pos);
  s.pos.z -= 180;
  s.vel.set(0, 0, 110);
  expect(approachLight(s)).toBe("brake");
  expect(s.speed).toBe(110);
  s.vel.set(110, 0, 0);
  expect(approachLight(s)).toBe("approach");
  s.vel.set(0, 0, -110);
  expect(approachLight(s)).toBe("approach");
  s.pos.z -= 300;
  expect(approachLight(s)).toBeUndefined();
});
it("le feu vert coïncide avec une demande de sas possible sur onze quais et six axes", () => {
  for (const port of piers) {
    const [system, index] = docks[port];
    for (const axis of ["x", "y", "z"] as const)
      for (const sign of [-1, 1]) {
        const s = enterSector(freshLegacy());
        s.nav = { system, index, seed: 81 };
        s.pos.copyFrom(s.target.pos);
        s.pos[axis] += 95 * sign;
        s.vel[axis] = -35 * sign;
        expect(approachLight(s)).toBe("brake");
        expect(requestBerth(s)).toBe(false);
        s.vel[axis] = -34 * sign;
        expect(approachLight(s)).toBe("ready");
        expect(requestBerth(s)).toBe(true);
      }
  }
});

it("chaque coque peut freiner au signal depuis sa vitesse de croisière", () => {
  for (const craft of allCraft) {
    const bank = freshLegacy();
    bank.craft = craft;
    const s = enterSector(bank),
      input = newInput();
    s.nav = { system: "voile", index: 4, seed: 81 };
    s.pos.copyFrom(s.target.pos);
    s.pos.z -= 350;
    s.throttle = s.vel.z = s.specs.speed;
    let warnedAt: number | undefined;
    // Pilot reacts after 450 ms, without boost, on a direct approach.
    for (let t = 0; t < 420; t++) {
      if (approachLight(s) === "brake") warnedAt ??= t;
      if (warnedAt !== undefined && t - warnedAt >= 27) input.keys.add("brake");
      s.tick(input);
      if (s.hit) throw Error("Collision · " + craft);
    }
    expect(warnedAt, craft).toBeDefined();
    expect(s.speed, craft).toBeLessThan(1);
    expect(approachLight(s), craft).toBe("ready");
  }
});
