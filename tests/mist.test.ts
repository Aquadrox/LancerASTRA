import { expect, it } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { banks, mist, rechargeLoss } from "../src/flight/mist";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { sites, signals } from "../src/flight/atlas";
import { line } from "../src/flight/express";
import { newInput } from "../src/flight/model";
import { nebula, filament } from "../src/scene/nebula";

it("six volumes finis, sortie progressive par le haut et par le bas", () => {
  expect(banks).toHaveLength(6);
  for (const { center, ry } of banks) {
    expect(mist(center)).toBe(1);
    for (const sign of [-1, 1]) {
      const p = center.clone();
      p.y += sign * ry * 0.5;
      expect(rechargeLoss(p)).toBeCloseTo(0.45);
      p.y += sign * ry * 0.5;
      expect(mist(p)).toBe(0);
    }
  }
});
it("couloir de fret libre, même à 400 m de part et d’autre, quais et portails dégagés", () => {
  const { a, b, side } = line("voile");
  for (let i = 0; i <= 240; i++) {
    const pos = V.Lerp(a, b, i / 240);
    for (const d of [-400, 0, 400])
      expect(mist(pos.add(side.scale(d)))).toBe(0);
  }
  for (const site of sites.voile.filter(
    (p) => p.to || p.action === "echo" || p.action === "prism",
  )) {
    expect(mist(site.pos)).toBe(0);
  }
});
it("le trajet depuis Oris traverse un banc puis une trouée avant le cœur", () => {
  const start = sites.voile[0].pos,
    end = sites.voile[2].pos;
  expect(mist(V.Lerp(start, end, 0.45))).toBeGreaterThan(0.9);
  expect(mist(V.Lerp(start, end, 0.78))).toBe(0);
  expect(mist(end)).toBeGreaterThan(0.5);
});
it("la recharge réelle suit le relief, la résonance et la reprise, seulement au Voile", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  s.nav = { system: "voile", index: 4, seed: 81 };
  const input = newInput();
  for (const [pos, rate] of [
    [banks[1].center, 0.8],
    [signals.voile.pos, 4],
    [V.Lerp(line("voile").a, line("voile").b, 0.5), 4],
  ] as const) {
    s.pos.copyFrom(pos);
    s.shield = 0;
    const restored = enterSector(b, sectorSave(s));
    for (let i = 0; i < 60; i++) restored.tick(input);
    expect(restored.shield).toBeCloseTo(rate);
  }
  s.nav.system = "solis";
  s.pos.copyFrom(banks[1].center);
  for (let i = 0; i < 60; i++) s.tick(input);
  expect(s.shield).toBeCloseTo(4);
});
it("une seule géométrie réutilisée, moins de filaments en Éco, aucune rotation en caméra stable", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const root = new TransformNode("Voile", scene);
    const tex = new Texture(null, scene);
    const render = nebula(root, tex);
    const mesh = scene.meshes[0];
    const vertices = () => Array.from(mesh.getVerticesData("position")!);
    const eye = sites.voile[0].pos;
    render(eye, false, true, 1);
    const base = vertices();
    expect(base.every(Number.isFinite)).toBe(true);
    render(eye, false, true, 300);
    expect(vertices()).toEqual(base);
    render(eye, false, false, 300);
    expect(vertices()).not.toEqual(base);
    render(eye, true, true, 300);
    expect(vertices().filter(Boolean).length).toBeLessThan(
      base.filter(Boolean).length,
    );
    render(banks[1].center, false, true, 300);
    expect(vertices().every(Number.isFinite)).toBe(true);
    expect(scene.meshes).toHaveLength(1);
    expect(scene.meshes[0]).toBe(mesh);
    expect(filament(() => 0.6)(1, 0, 1)[3]).toBe(0);
  } finally {
    engine.dispose();
  }
});
