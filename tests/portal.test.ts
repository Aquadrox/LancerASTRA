import { expect, it } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import {
  apertureRadius,
  gateAxis,
  jump,
  sites,
  stars,
  type System,
} from "../src/flight/atlas";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { travelSpeed } from "../src/flight/model";
import { portalData, approachGlow } from "../src/scene/portal";
import { transit, transitData, transitDuration } from "../src/scene/transit";

it("garde tout le disque de saut libre jusque sur les cordes du modèle lointain et du modèle proche", () => {
  for (const close of [false, true]) {
    const { hull, lights } = portalData("oris", close);
    expect(!!lights).toBe(close);
    let triangles = 0,
      minimum = Infinity;
    for (const data of lights ? [hull, lights] : [hull]) {
      const p = data.positions!,
        idx = data.indices!;
      expect(data.normals?.length).toBe(p.length);
      expect(data.colors?.length).toBe((p.length / 3) * 4);
      expect(Math.max(...idx)).toBeLessThan(p.length / 3);
      triangles += idx.length / 3;
      for (let i = 0; i < idx.length; i++) {
        const a = idx[i] * 3,
          b = idx[i % 3 === 2 ? i - 2 : i + 1] * 3;
        const x = p[a],
          y = p[a + 1],
          dx = p[b] - x,
          dy = p[b + 1] - y;
        const t = Math.max(
          0,
          Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy || 1)),
        );
        minimum = Math.min(minimum, Math.hypot(x + t * dx, y + t * dy));
      }
    }
    expect(minimum).toBeCloseTo(apertureRadius, 6);
    expect(triangles).toBeLessThan(close ? 5000 : 950);
  }
});

it("utilise la couleur de destination sur les deux faces de chaque portail public", () => {
  for (const id of Object.keys(stars) as System[]) {
    const { lights } = portalData(id, true);
    const p = lights!.positions!,
      c = lights!.colors!;
    const rgb = stars[id].color
      .slice(1)
      .match(/../g)!
      .map((x) => parseInt(x, 16) / 255);
    for (const sign of [-1, 1]) {
      let markers = 0;
      for (let i = 0; i < p.length / 3; i++) {
        if (
          sign * p[3 * i + 2] > 0 &&
          Math.hypot(p[3 * i], p[3 * i + 1]) > 100 &&
          rgb.every((v, j) => Math.abs(c[i * 4 + j] - v) < 1e-6)
        )
          markers++;
      }
      expect(markers).toBeGreaterThanOrEqual(8);
    }
  }
});

it("renforce la lumière à pleine vitesse sur une trajectoire de saut, jamais à côté ni dans le secret", () => {
  const s = enterSector(freshLegacy());
  for (const list of Object.values(sites))
    for (const gate of list) {
      if (!gate.to) continue;
      for (const sign of [-1, 1]) {
        const dir = gateAxis(gate).scale(sign);
        s.pos.copyFrom(gate.pos).subtractInPlace(dir.scale(350));
        s.vel.copyFrom(dir.scale(110));
        const glow = () =>
          approachGlow(s, gate, V.DistanceSquared(s.pos, gate.pos));
        expect(glow()).toBe(0);
        s.vel.copyFrom(dir.scale(travelSpeed));
        expect(glow() > 0).toBe(!gate.worm);
        s.vel.negateInPlace();
        expect(glow()).toBe(0);
        s.vel.negateInPlace();
        s.pos.addInPlace(
          V.Cross(dir, V.Up())
            .normalize()
            .scale(apertureRadius + 1),
        );
        expect(glow()).toBe(0);
      }
    }
});

it("réserve le centre et borne le coût des traînées en Éco", () => {
  for (const eco of [false, true]) {
    const data = transitData(eco);
    const p = data.positions!;
    expect(data.indices!.length / 3).toBe(eco ? 256 : 640);
    expect(data.colors!.length).toBe((p.length / 3) * 4);
    for (let i = 0; i < p.length; i += 3)
      expect(Math.hypot(p[i], p[i + 1])).toBeGreaterThan(20);
  }
});

it("réutilise le maillage à chaque saut et fige l’effet en pause puis le coupe à la reprise d’une sauvegarde", () => {
  const engine = new NullEngine(),
    scene = new Scene(engine);
  try {
    const b = freshLegacy(),
      s = enterSector(b),
      fx = transit(scene);
    s.nav = { system: "khepri", index: 0, seed: 81 };
    fx.start(s, true, false, false);
    expect(scene.meshes).toHaveLength(0);
    s.pos.copyFrom(s.target.pos);
    expect(jump(s)).toBe(true);
    fx.start(s, true, true, false);
    fx.start(s, true, false, true);
    expect(scene.meshes).toHaveLength(0);
    fx.start(s, true, false, false);
    const mesh = scene.meshes[0];
    s.time += 0.81;
    s.pos.addInPlace(s.forward.scale(89));
    fx.update(s, true);
    expect(mesh.isEnabled()).toBe(true);
    expect(mesh.position.equals(s.pos)).toBe(true);
    expect(mesh.material!.alpha).toBe(1);
    s.time += 0.3;
    fx.update(s, true);
    const opacity = mesh.material!.alpha;
    expect(opacity).toBeLessThan(1);
    fx.update(s, true);
    expect(mesh.material!.alpha).toBe(opacity);
    const copy = enterSector(b, structuredClone(sectorSave(s)));
    fx.update(copy, true);
    expect(mesh.isEnabled()).toBe(false);
    for (const eco of [true, false, true]) {
      s.nav!.arrival = s.time;
      fx.start(s, eco, false, false);
      fx.update(s, true);
      expect(scene.meshes.filter((m) => m.isEnabled())).toHaveLength(1);
      s.time += transitDuration + 0.01;
      fx.update(s, true);
      expect(scene.meshes.every((m) => !m.isEnabled())).toBe(true);
    }
    expect(scene.meshes).toHaveLength(2);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
