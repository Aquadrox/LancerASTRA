import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { paint } from "./parts";
import { boundary, scanSeconds, type Scan } from "../flight/pax";

// A moving curtain crosses the pilot at the end of the countdown.
// Merge the luminous bars once, leaving the middle clear for aiming.
export function customsField(scene: Scene) {
  const root = new TransformNode("Contrôle orbital", scene);
  const bars: Mesh[] = [];
  const bar = (x: number, y: number, width: number, height: number) => {
    const part = CreateBox(
      "Grille de détection",
      { width, height, depth: 0.18 },
      scene,
    );
    part.position.set(x, y, 0);
    bars.push(part);
  };
  for (const side of [-1, 1]) {
    bar(side * 42, 0, 0.42, 280);
    for (let y = -130; y <= 130; y += 10) bar(side * 40, y, 4, 0.34);
  }
  const frame = Mesh.MergeMeshes(bars, true)!;
  frame.parent = root;
  frame.material = paint(scene, "#ff6e36", 2);
  const sheet = CreateBox(
    "Balayage",
    { width: 84, height: 280, depth: 0.12 },
    scene,
  );
  const glow = paint(scene, "#fb5624", 0.9);
  glow.disableDepthWrite = true;
  sheet.material = glow;
  sheet.parent = root;
  return {
    root,
    update(scan: Scan, z: number, y: number) {
      const t = scan.remaining / scanSeconds;
      root.position.set(scan.center, y, z + 260 * t);
      root.scaling.x = boundary(scan.stage) / 42;
      glow.alpha = 0.055 + 0.035 * Math.cos(8 * Math.PI * t);
    },
  };
}
