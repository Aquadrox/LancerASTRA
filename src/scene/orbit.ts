import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";

import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { random } from "../flight/random";
import { paint } from "./parts";

// An inclined annulus with narrow ice bands. The opaque globe occludes its far side.
export function rings(globe: Mesh, radius: number) {
  const scene = globe.getScene(),
    ring = new Mesh("Anneaux de Khepri", scene);
  ring.parent = globe.parent;
  ring.position.copyFrom(globe.position);
  const axis = new V(0.32, 1, -0.45).normalize();
  const east = V.Cross(axis, V.Forward()).normalize(),
    north = V.Cross(east, axis);
  const data = new VertexData(),
    positions: number[] = [],
    indices: number[] = [],
    uvs: number[] = [],
    colors: number[] = [];
  const sun = new V(0.62, 0.54, 0.58).normalize();
  for (let i = 0; i <= 192; i++) {
    const t = (i * Math.PI) / 96;
    const dir = east.scale(Math.cos(t)).add(north.scale(Math.sin(t)));
    for (const u of [0, 1]) {
      const p = dir.scale(1.17 + 0.42 * u);
      const dot = V.Dot(p, sun);
      const light =
        dot >= 0
          ? 1
          : Math.max(
              0.09,
              Math.min(1, (p.lengthSquared() - dot * dot - 0.9) * 4),
            );
      positions.push(p.x * radius, p.y * radius, p.z * radius);
      colors.push(light, light, light, 1);
      uvs.push(u, 0.5);
    }
    const j = i * 2;
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  data.positions = positions;
  data.indices = indices;
  data.uvs = uvs;
  data.colors = colors;
  data.applyToMesh(ring);
  const texels = new Uint8Array(1024 * 4),
    rng = random(829);
  for (let i = 0; i < 1024; i++) {
    const u = i / 1024;
    const band = (lo: number, hi: number) =>
      Math.max(0, Math.min(1, (u - lo) * 120, (hi - u) * 120));
    const a =
      (band(0, 0.35) * 0.24 +
        band(0.38, 0.63) * 0.48 +
        band(0.687, 0.81) * 0.33 +
        band(0.833, 0.85) * 0.45 +
        band(0.89, 1) * 0.1) *
      (0.71 +
        0.2 * Math.cos(i * 0.071) +
        0.12 * Math.sin(i * 0.22) +
        rng() * 0.23);
    texels.set(
      [149 + 98 * u, 198 + 19 * u, 255 - 60 * u, Math.round(a * 255)],
      i * 4,
    );
  }
  const ice = RawTexture.CreateRGBATexture(
    texels,
    1024,
    1,
    scene,
    true,
    false,
    Texture.TRILINEAR_SAMPLINGMODE,
  );
  ice.wrapU = Texture.CLAMP_ADDRESSMODE;
  ice.hasAlpha = true;
  const m = paint(scene, "#ffffff", 0, 0);
  m.disableLighting = true;
  m.emissiveTexture = ice;
  m.opacityTexture = ice;
  m.backFaceCulling = false;
  m.disableDepthWrite = true;
  ring.material = m;
  ring.isPickable = false;
}
