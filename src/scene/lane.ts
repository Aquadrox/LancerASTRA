import type { Scene } from "@babylonjs/core/scene";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { ShipState } from "../flight/model";
import { gates, laneSpeed, nextGate, pulseReady } from "../flight/lane";
import { ringMesh } from "./ring";
import { workshop, paint } from "./parts";

// Optical gates. Pilots and convoys can cross the projected markings freely.
export function trafficLights(scene: Scene, parent: TransformNode) {
  const line = workshop(scene, "Voie rapide");
  line.root.parent = parent;
  const ice = paint(scene, "#47ebff", 1.62),
    white = paint(scene, "#bdefff", 1.55),
    gold = paint(scene, "#ff903d", 1.7);
  for (const z of gates) {
    for (const radius of [75, 78]) {
      line.part(
        ringMesh(
          "Projection",
          {
            diameter: radius * 2,
            thickness: radius === 75 ? 1.08 : 0.46,
            tessellation: 72,
          },
          scene,
        ),
        ice,
        0,
        0,
        z,
      ).rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      const major = i % 3 === 0;
      const r = major ? 74 : 76.5;
      line.box(
        major ? white : ice,
        r * Math.cos(a),
        r * Math.sin(a),
        z,
        major ? 9 : 2.6,
        major ? 1.15 : 0.8,
        major ? 2 : 0.6,
      ).rotation.z = a;
      if (!major) continue;
      for (const sign of [-1, 1]) {
        const angle = a + sign * 0.066;
        line.box(
          gold,
          81 * Math.cos(angle),
          81 * Math.sin(angle),
          z,
          1.8,
          7,
          1.6,
        ).rotation.z = angle;
      }
    }
  }
  line.finish();
  const highlight = ringMesh(
    "Prochaine mesure",
    { diameter: 144, thickness: 0.72, tessellation: 72 },
    scene,
  );
  highlight.parent = parent;
  highlight.material = gold;
  highlight.rotation.x = Math.PI / 2;
  highlight.isPickable = false;
  // One static batch scrolls past the cockpit at the actual ship speed.
  const stream = workshop(scene, "Flux lumineux");
  stream.root.parent = parent;
  for (let i = 0; i < 360; i++) {
    const a = i * 2.4,
      r = 19 + ((i * 17) % 44);
    stream.box(
      ice,
      r * Math.cos(a),
      r * Math.sin(a),
      ((i * 31) % 1980) - 100,
      0.16,
      0.16,
      5 + (i % 18),
    );
  }
  stream.finish();
  return (s: ShipState) => {
    const f = s.freight!;
    const active = !!f.lane;
    const next = nextGate(f);
    highlight.setEnabled(active && f.scans !== undefined && next !== undefined);
    if (next !== undefined) highlight.position.z = next;
    if (active && f.scans !== undefined) {
      const glow = f.armed ? white : pulseReady(s) ? gold : ice;
      if (highlight.material !== glow) highlight.material = glow;
    }
    const intensity = Math.min(
      1,
      Math.max(0, (s.speed - 140) / (laneSpeed - 140)),
    );
    stream.root.setEnabled(active && intensity > 0);
    if (!active || !intensity) return;
    stream.root.scaling.x = stream.root.scaling.y = 1.7 - 0.7 * intensity;
  };
}
