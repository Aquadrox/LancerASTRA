import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import { stars } from "../flight/atlas";
import type { ShipState } from "../flight/model";
import { random } from "../flight/random";
import { paint } from "./parts";

// One static mesh in the exit frame. The ship flies out of the light,
// so a turn immediately after a jump leaves the streaks behind.
export function transitData(eco: boolean) {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const count = eco ? 32 : 80,
    rng = random(431);
  for (let i = 0; i < count; i++) {
    const angle = (2 * Math.PI * (i + rng() * 0.7)) / count;
    const radius = 23 + rng() * 14,
      width = 0.09 + rng() * 0.36;
    const depth = 12 + rng() * 48,
      length = 12 + rng() * 30;
    const x = Math.cos(angle),
      y = Math.sin(angle);
    const start = positions.length / 3;
    for (const u of [0, 0.72, 1]) {
      const r = radius * (1 - u * 0.12);
      for (const v of [-1, 0, 1]) {
        positions.push(
          r * x - y * v * width,
          r * y + x * v * width,
          depth - u * length,
        );
        colors.push(1, 1, 1, u === 0.72 && !v ? 0.88 : 0);
      }
    }
    for (const n of [start, start + 1, start + 3, start + 4])
      indices.push(n, n + 1, n + 3, n + 3, n + 1, n + 4);
  }
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.indices = indices;
  return data;
}

export const transitDuration = 0.68;
export function transit(scene: Scene) {
  const pool = new Map<boolean, Mesh>();
  let active: Mesh | undefined,
    owner: ShipState | undefined,
    arrival = 0,
    firstFrame: number | undefined;
  function stop() {
    active?.setEnabled(false);
    active = undefined;
    owner = undefined;
  }
  return {
    // Only called by a successful jump. Restoring a checkpoint cannot
    // replay the effect even while its arrival banner is still visible.
    start(s: ShipState, eco: boolean, reduced: boolean, worm: boolean) {
      stop();
      if (s.nav?.arrival !== s.time || reduced || worm) return;
      active = pool.get(eco);
      if (!active) {
        active = new Mesh("Sortie de saut", scene);
        transitData(eco).applyToMesh(active);
        const material = paint(scene, "#ffffff", 1, 0);
        material.disableLighting = true;
        material.disableDepthWrite = true;
        material.backFaceCulling = false;
        material.alphaMode = 1;
        material.fogEnabled = false;
        active.isPickable = false;
        active.material = material;
        active.hasVertexAlpha = true;
        pool.set(eco, active);
      }
      const tint = Color3.FromHexString(stars[s.nav.system].color);
      (active.material as ReturnType<typeof paint>).emissiveColor.copyFrom(
        tint,
      );
      active.rotationQuaternion = s.q.clone();
      arrival = s.time;
      firstFrame = undefined;
      owner = s;
    },
    update(s: ShipState, enabled: boolean) {
      if (!active) return;
      if (!enabled || owner !== s || s.nav?.arrival !== arrival) return stop();
      // A slow frame can integrate many ticks after crossing. Anchor the
      // light at the first rendered position, then leave it in world space.
      if (firstFrame === undefined) {
        active.position.copyFrom(s.pos);
        active.setEnabled(true);
        firstFrame = s.time;
      }
      const t = (s.time - firstFrame) / transitDuration;
      if (t < 0 || t >= 1) return stop();
      active.scaling.set(1 + t * 0.38, 1 + t * 0.38, 1);
      active.material!.alpha = (1 - t) * (1 + t);
    },
  };
}
