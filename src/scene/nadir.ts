import type { Scene } from "@babylonjs/core/scene";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Encounter } from "../flight/combat";
import { workshop, paint, flare } from "./parts";
import { ringMesh } from "./ring";

// Three swept fins echo the three banks of the plasma cannon. The second
// phase spins them around a smaller, hotter emitter. No per-frame geometry.
export function nadirCrown(scene: Scene, parent: TransformNode) {
  const blade = workshop(scene, "Nadir"),
    shell = paint(scene, "#172742"),
    edge = paint(scene, "#add0db", 0.14),
    ion = paint(scene, "#75dfff", 1.9);
  blade.hull(
    shell,
    [-8, 6, 3, 0, 3],
    [-4, 11, 3.5, 1, 2],
    [5, 13, 2.3, 3, 1],
    [12, 14, 0.5, 6, 0.3],
  );
  blade.hull(
    edge,
    [-6, 11, 1.8, 0, 2],
    [1, 14, 1.3, 2, 1.7],
    [11, 14, 0.6, 6, 0.5],
  );
  blade.hull(
    ion,
    [-4, 9, 0.5, 1, 1.4],
    [5, 11, 0.5, 3, 1.1],
    [12, 14, 0.4, 6, 0.4],
  );
  for (let i = 0; i < 3; i++)
    blade.box(ion, 12 + i * 0.5, 1 + i * 0.8, 3 + i * 1.2, 1.8, 0.42, 0.28);
  const root = blade.finish();
  root.parent = parent;
  const fins = [
    root,
    root.clone("Nadir B", parent)!,
    root.clone("Nadir C", parent)!,
  ];
  const ring = ringMesh(
    "Canon de Nadir",
    { diameter: 17, thickness: 0.44, tessellation: 64 },
    scene,
  );
  ring.parent = parent;
  ring.rotation.x = Math.PI / 2;
  ring.position.z = 10;
  ring.material = ion;
  const glow = flare(scene, "#b7deff", 23, ring);
  return (f?: Encounter) => {
    const active = !!f?.focus?.boss && !!f.nadir;
    ring.setEnabled(active);
    for (const fin of fins) fin.setEnabled(active);
    if (!active || !f) return;
    const laser = f.laserPhase;
    const angle = laser ? f.time * 0.85 : Math.PI / 2;
    fins.forEach((fin, i) => (fin.rotation.z = angle + (i * 2 * Math.PI) / 3));
    if (laser) ion.emissiveColor.set(2.5, 0.08, 0.52);
    else ion.emissiveColor.set(0.08, 1.8, 2);
    ring.scaling.setAll(laser ? 0.53 : 1);
    glow.scaling.setAll(
      (f.beam || f.warning ? 1.3 : 0.55) + 0.12 * Math.sin(7 * f.time),
    );
  };
}
