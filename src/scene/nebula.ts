import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { Texture } from "@babylonjs/core/Materials/Textures/texture";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { banks } from "../flight/mist";
import { random } from "../flight/random";
import { paint } from "./parts";

// A luminous ridge and a dark fringe in the same precomputed texture.
export function filament(noise: (x: number, y: number) => number) {
  return (x: number, y: number, r: number) => {
    if (r >= 1) return [0, 0, 0, 0];
    const w = noise(2 * x + 7, 3 * y + 8),
      h = noise(4 * x - 2 * w, 3 * y + 5);
    const f = noise(4 * x + 3 * w, 6 * y + 2.5 * h);
    const ridge = Math.max(0, 1 - Math.abs(f - 0.55) * 8);
    const light = Math.max(0, (f - 0.32) * 2) + ridge * ridge * 0.44;
    return [
      155 + 90 * h,
      106 + 145 * ridge,
      255,
      255 * light * (1 - r * r) ** 1.5,
    ];
  };
}

// One additive draw. Each wisp has a fixed anchor in 3D, so passing the bank
// separates near filaments from the distant ones even with all animation off.
export function nebula(parent: TransformNode, texture: Texture) {
  const scene = parent.getScene(),
    mesh = new Mesh("Brumes du Voile", scene);
  mesh.parent = parent;
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.hasVertexAlpha = true;
  const material = paint(scene, "#ffffff", 1, 0);
  material.disableLighting = true;
  material.disableDepthWrite = true;
  material.backFaceCulling = false;
  material.fogEnabled = false;
  material.alphaMode = 1;
  material.diffuseTexture = texture;
  material.useAlphaFromDiffuseTexture = true;
  mesh.material = material;

  const rng = random(417);
  const wisps = banks.flatMap(({ center, rx, ry, rz }, j) =>
    Array.from({ length: 14 }, (_, i) => {
      const a = i * 2.4 + j * 1.23;
      const edge = i === 0 ? 0 : 0.32 + rng() * 0.48;
      const pos = new V(
        center.x + rx * Math.cos(a) * edge,
        center.y + ry * (rng() - 0.5) * 1.15,
        center.z + rz * Math.sin(a) * edge,
      );
      const radius =
        Math.min(rx, rz) * (i === 0 ? 1.6 : i < 6 ? 0.96 : 0.46 + rng() * 0.34);
      const cyan = (i + j) % 4 === 0;
      return {
        pos,
        radius,
        angle: (j % 2 ? -0.34 : 0.34) + (rng() - 0.5) * 1.45,
        tint: cyan
          ? [0.22, 1, 0.92]
          : i % 3
            ? [0.68, 0.47, 1]
            : [1, 0.36, 0.57],
        detail: i >= 6,
      };
    }),
  );
  const positions = new Float32Array(wisps.length * 12);
  const colors = new Float32Array(wisps.length * 16);
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.uvs = wisps.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 1]);
  data.indices = wisps.flatMap((_, i) =>
    [0, 1, 2, 0, 2, 3].map((n) => n + i * 4),
  );
  data.applyToMesh(mesh, true);
  const axis = V.Zero(),
    right = V.Zero(),
    up = V.Zero();
  return (eye: V, eco: boolean, reduced: boolean, time: number) => {
    for (let i = 0; i < wisps.length; i++) {
      const { pos, radius, angle, tint, detail } = wisps[i];
      pos.subtractToRef(eye, axis);
      const distance = axis.length();
      // Fade well before a wisp can fill the viewport or cross the camera.
      if ((detail && eco) || distance <= radius * 0.48 || distance >= 33500) {
        positions.fill(0, i * 12, i * 12 + 12);
        continue;
      }
      axis.scaleInPlace(1 / distance);
      right.set(axis.z, 0, -axis.x);
      if (right.lengthSquared() < 1e-8) right.set(1, 0, 0);
      else right.normalize();
      V.CrossToRef(axis, right, up);
      const tilt = angle + (reduced ? 0 : 0.045 * Math.sin(time * 0.14 + i));
      const c = Math.cos(tilt) * radius,
        s = Math.sin(tilt) * radius;
      const fade = Math.min(
        1,
        (distance / radius - 0.48) * 1.25,
        Math.max(0, (33500 - distance) / 5000),
      );
      const alpha = fade * (detail ? 0.29 : eco ? 0.44 : 0.36);
      for (let k = 0; k < 4; k++) {
        const x = k === 0 || k === 3 ? -1 : 1,
          y = k < 2 ? -0.62 : 0.62;
        const u = x * c - y * s,
          v = y * c + x * s;
        const n = i * 4 + k;
        positions[n * 3] = pos.x + right.x * u + up.x * v;
        positions[n * 3 + 1] = pos.y + up.y * v;
        positions[n * 3 + 2] = pos.z + right.z * u + up.z * v;
        colors[n * 4] = tint[0];
        colors[n * 4 + 1] = tint[1];
        colors[n * 4 + 2] = tint[2];
        colors[n * 4 + 3] = alpha;
      }
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions, false);
    mesh.updateVerticesData(VertexBuffer.ColorKind, colors, false);
  };
}
