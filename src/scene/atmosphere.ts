import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Quaternion, Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { paint } from "./parts";

// Tangent cone of the planet projected on a plane passing through its center.
// The opaque planet masks the inside of the glow and all close objects occlude it.
export function limb(sky: TransformNode, position: V, radius: number) {
  const s = sky.getScene(),
    d = position.length(),
    diameter = (2 * d * radius) / Math.sqrt(d * d - radius * radius);
  const glow = CreatePlane(
    "Diffusion atmosphérique",
    { size: diameter * 1.12 },
    s,
  );
  glow.parent = sky;
  glow.position.copyFrom(position);
  const axis = position.normalizeToNew();
  glow.rotationQuaternion = Quaternion.FromLookDirectionLH(
    axis.negate(),
    V.Cross(axis, V.Cross(V.Up(), axis)).normalize(),
  );
  const tex = new DynamicTexture("Limbe", 1024, s, true);
  const ctx = tex.getContext(),
    gradient = ctx.createRadialGradient(512, 512, 0, 512, 512, 512);
  for (const [at, color] of [
    [0, "#83ecff"],
    [0.89, "#7ae3ff"],
    [0.896, "#3c9dff"],
    [0.906, "#124499"],
    [0.93, "#061e43"],
    [0.97, "#010613"],
    [1, "#000000"],
  ] as const)
    gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 1024);
  tex.update();
  const m = paint(s, "#ffffff", 0, 0);
  m.emissiveTexture = tex;
  m.disableLighting = true;
  m.alphaMode = 1;
  m.alpha = 0.87;
  m.disableDepthWrite = true;
  m.backFaceCulling = false;
  glow.material = m;
}
