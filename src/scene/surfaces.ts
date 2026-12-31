import { CubeMapToSphericalPolynomialTools } from "@babylonjs/core/Misc/HighDynamicRange/cubemapToSphericalPolynomial";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { Color3 as C } from "@babylonjs/core/Maths/math.color";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { RawCubeTexture } from "@babylonjs/core/Materials/Textures/rawCubeTexture";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import "@babylonjs/core/Engines/Extensions/engine.rawTexture";
import "@babylonjs/core/Materials/Textures/baseTexture.polynomial";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { random } from "../flight/model";

// A small sky probe keeps reflection lighting local, even in the portable build.
// Each ray captures the sun, the planet below or faint light from the dust belt.
function probe(s: Scene) {
  const n = 128;
  const planet = new V(0.32, -0.86, 0.42).normalize(),
    light = new V(0.53, 0.37, 0.76).normalize();
  const faces = Array.from({ length: 6 }, (_, face) => {
    const data = new Uint8ClampedArray(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = ((x + 0.5) * 2) / n - 1,
          b = ((y + 0.5) * 2) / n - 1;
        const dir = V.FromArray(
          [
            [1, -b, -a],
            [-1, -b, a],
            [a, 1, b],
            [a, -1, -b],
            [a, -b, 1],
            [-a, -b, -1],
          ][face],
        ).normalize();
        const p = V.Dot(dir, planet),
          solar = Math.max(V.Dot(dir, light), 0);
        const limb = Math.exp(-Math.abs(p - 0.53) * 80);
        const ocean =
          p > 0.53
            ? 0.52 + 0.1 * Math.sin(a * 7 + b * 9) * Math.cos(22 * b)
            : 0;
        const reflection = Math.pow(solar, 70) + Math.pow(solar, 9) * 0.35;
        const strip =
          Math.exp(-Math.abs(dir.y + 0.4 * dir.x - 0.23) * 16) +
          1.4 * Math.exp(-Math.abs(Math.abs(dir.y) + dir.x * 0.29 - 0.77) * 23);
        const i = (y * n + x) * 4;
        data[i] = 5 + reflection * 310 + ocean * 34 + limb * 102 + strip * 76;
        data[i + 1] =
          10 + reflection * 204 + ocean * 113 + limb * 168 + strip * 117;
        data[i + 2] =
          20 + reflection * 114 + ocean * 210 + limb * 248 + strip * 176;
        data[i + 3] = 255;
      }
    return new Uint8Array(data.buffer);
  });
  const cube = new RawCubeTexture(s, faces, n, 5, 0, true);
  cube.gammaSpace = true;
  // Integrate the pixels already on the CPU, avoiding six synchronous GPU readbacks.
  const [right, left, up, down, front, back] = faces;
  cube.sphericalPolynomial =
    CubeMapToSphericalPolynomialTools.ConvertCubeMapToSphericalPolynomial(
      {
        right,
        left,
        up,
        down,
        front,
        back,
        size: n,
        format: 5,
        type: 0,
        gammaSpace: true,
      },
      32,
    );
  return cube;
}

function relief(s: Scene, n: number, h: Uint8ClampedArray, strength: number) {
  const out = new Uint8Array(n * n * 4);
  const read = (x: number, y: number) =>
    h[4 * ((y & (n - 1)) * n + (x & (n - 1)))];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const dx = (read(x - 1, y) - read(x + 1, y)) * strength,
        dy = (read(x, y + 1) - read(x, y - 1)) * strength;
      const scale = 127 / Math.hypot(dx, dy, 1);
      out[i] = 128 + scale * dx;
      out[i + 1] = 128 + scale * dy;
      out[i + 2] = 128 + scale;
      out[i + 3] = 255;
    }
  const normal = RawTexture.CreateRGBATexture(out, n, n, s, true, true);
  normal.gammaSpace = false;
  return normal;
}

function plating(s: Scene) {
  const n = 1024,
    rand = random(674);
  const color = new DynamicTexture("Carénage", n, s, true);
  const ctx = color.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#484848";
  ctx.fillRect(0, 0, n, n);
  function panel(x: number, y: number, w: number, h: number) {
    const tone = 194 + Math.floor(rand() * 52);
    ctx.fillStyle = "#767676";
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    const gradient = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    gradient.addColorStop(0, "rgb(" + tone + "," + tone + "," + tone + ")");
    gradient.addColorStop(
      0.9,
      "rgb(" + (tone - 8) + "," + (tone - 8) + "," + (tone - 8) + ")",
    );
    gradient.addColorStop(1, "#aeafb0");
    ctx.fillStyle = gradient;
    ctx.fillRect(x + 4, y + 4, w - 6, h - 6);
    for (const u of [x + 10, x + w - 10])
      for (const v of [y + 10, y + h - 10]) {
        ctx.fillStyle = "#f3f3f3";
        ctx.fillRect(u - 2, v - 2, 5, 6);
        ctx.fillStyle = "#515151";
        ctx.fillRect(u - 2, v - 2, 5, 4);
      }
    if (rand() < 0.35) {
      ctx.fillStyle = "#575757";
      for (let j = 0; j < 5; j++) ctx.fillRect(x + 22 + j * 8, y + 12, 4, 22);
    }
    if (rand() < 0.25) {
      ctx.strokeStyle = "#7f7f7f";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + w - 56, y + h - 67, 39, 40);
      ctx.fillStyle = "#646464";
      ctx.fillRect(x + w - 54, y + h - 35, 34, 6);
    }
    ctx.fillStyle = "#676767";
    for (let j = 0; j < 3; j++)
      ctx.fillRect(x + 19, y + h - 22 + j * 4, rand() * 19 + 10, 1.8);
  }
  for (let x = 0; x < n; x += 256) {
    const widths = rand() > 0.5 ? [100, 156] : [256];
    let col = x;
    for (const w of widths) {
      for (let y = 0; y < n;) {
        const h = y <= n - 256 && rand() > 0.45 ? 256 : 128;
        panel(col, y, w, h);
        y += h;
      }
      col += w;
    }
  }
  const pixels = ctx.getImageData(0, 0, n, n);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const noise = rand() * 22 - 11;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += noise;
  }
  ctx.putImageData(pixels, 0, 0);
  color.update();
  color.anisotropicFilteringLevel = 4;
  const normal = relief(s, n, pixels.data, 0.0028);
  return { color, normal, env: probe(s) };
}

const cache = new WeakMap<Scene, ReturnType<typeof plating>>();
// Project onto the dominant face plane before softening the normal at each crease.
function projectFaces(mesh: Mesh, density: number, blend: number) {
  const pos = mesh.getVerticesData("position")!,
    normal = mesh.getVerticesData("normal")!;
  const uv = new Float32Array((pos.length / 3) * 2);
  const sums = new Map<string, V>();
  const key = (i: number) =>
    [pos[i], pos[i + 1], pos[i + 2]].map((a) => Math.round(a * 1000)).join("/");
  for (let i = 0; i < pos.length; i += 3) {
    const x = Math.abs(normal[i]),
      y = Math.abs(normal[i + 1]),
      z = Math.abs(normal[i + 2]);
    uv[(i / 3) * 2] = pos[i + (x > Math.max(y, z) ? 1 : 0)] / density + 0.353;
    uv[(i / 3) * 2 + 1] =
      pos[i + (z > Math.max(x, y) ? 1 : 2)] / density + 0.52;
    const id = key(i);
    if (!sums.has(id)) sums.set(id, V.Zero());
    sums.get(id)!.addInPlace(V.FromArray(normal, i));
  }
  for (let i = 0; i < pos.length; i += 3) {
    const n = V.Lerp(
      V.FromArray(normal, i),
      sums.get(key(i))!.normalize(),
      blend,
    ).normalize();
    normal[i] = n.x;
    normal[i + 1] = n.y;
    normal[i + 2] = n.z;
  }
  mesh.setVerticesData("normal", normal);
  mesh.setVerticesData("uv", uv);
}
export function finishSurface(
  mesh: Mesh,
  base: StandardMaterial,
  model: string,
) {
  if (base.emissiveColor.r > 1 || base.emissiveColor.b > 1) return;
  const scene = mesh.getScene();
  if (!cache.has(scene)) cache.set(scene, plating(scene));
  const atlas = cache.get(scene)!;
  const canopy = base.name === "#071929";
  const light = base.diffuseColor.r > 0.68;
  const m = new PBRMaterial(model + " " + base.name, scene);
  m.albedoColor = base.diffuseColor.toLinearSpace();
  m.reflectionTexture = atlas.env;
  m.metallic = canopy ? 0.74 : light ? 0.24 : 0.58;
  m.roughness = canopy ? 0.105 : light ? 0.42 : 0.31;
  m.environmentIntensity = canopy ? 2.8 : 1.55;
  m.directIntensity = 3.12;
  if (base.name === "#ff5816") m.emissiveColor = new C(0.115, 0.016, 0);
  if (canopy) {
    m.albedoColor = new C(0.014, 0.073, 0.11);
    m.environmentIntensity = 4.8;
    m.metallicF0Factor = 2;
    m.clearCoat.isEnabled = true;
    m.clearCoat.intensity = 0.9;
    m.clearCoat.roughness = 0.08;
  } else {
    m.albedoTexture = atlas.color;
    m.bumpTexture = atlas.normal;
  }
  projectFaces(
    mesh,
    model === "AX-01" || model === "VX-02"
      ? 5.2
      : model === "Corsaire"
        ? 10
        : 22,
    canopy ? 0 : 0.18,
  );
  mesh.material = m;
}

// Share a rough normal map between the moon and the belt. The tile wraps in both axes.
export function basalt(s: Scene) {
  const n = 512,
    rand = random(308),
    data = new Uint8ClampedArray(n * n * 4);
  const grid = Float32Array.from({ length: n * n }, () => rand() * 2 - 1);
  const noise = (x: number, y: number, n: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j;
    const p = (u: number, v: number) =>
      grid[(u & (n - 1)) + ((v & (n - 1)) << 9)];
    return (
      (1 - b) * ((1 - a) * p(i, j) + a * p(i + 1, j)) +
      b * ((1 - a) * p(i, j + 1) + a * p(i + 1, j + 1))
    );
  };
  const octaves = Array.from({ length: 7 }, (_, i) => ({
    size: 8 << i,
    weight: Math.pow(2 ** -i, 0.56),
  }));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let h = 0;
      for (const { size, weight } of octaves)
        h += Math.abs(noise((x * size) / n, (y * size) / n, size)) * weight;
      data[4 * (y * n + x)] = Math.min(255, h * 102);
    }
  return relief(s, n, data, 0.018);
}

// Sample the same shape at all detail levels. A small rock retains its silhouette as the pilot approaches.
export function terrain(mesh: Mesh, family: number) {
  const p = mesh.getVerticesData("position")!,
    normals = new Float32Array(p.length),
    colors = new Float32Array((p.length / 3) * 4);
  const shape = (d: V) => {
    const { x, y, z } = d;
    const h =
      Math.sin(3.1 * x + family * 2) *
      Math.cos(3.6 * y - 0.9) *
      Math.sin(3 * z + family);
    const ridges = Math.abs(
      Math.sin(7 * x + 1.3 * z) *
        Math.cos(8 * y - 2 * x) *
        Math.sin(6 * z + 1.8),
    );
    const fracture = Math.cos(15 * x + 6 * z) * Math.sin(19 * z - 13 * y);
    const f = 0.95 + 0.19 * h - 0.11 * ridges + 0.038 * fracture;
    return new V(x * f, y * f * 0.88, z * f * 1.09);
  };
  for (let j = 0; j < p.length; j += 3) {
    const d = V.FromArray(p, j).normalize();
    const t = V.Cross(d, Math.abs(d.y) < 0.98 ? V.Up() : V.Right())
      .normalize()
      .scale(0.016);
    const u = V.Cross(d, t);
    const v = shape(d);
    const deriv = (t: V) =>
      shape(d.add(t).normalize()).subtract(shape(d.subtract(t).normalize()));
    const normal = V.Cross(deriv(t), deriv(u)).normalize();
    normal.toArray(normals, j);
    const occlusion = Math.min(1, Math.max(0.4, (v.length() - 0.6) * 2.65));
    colors.set([occlusion, occlusion, occlusion, 1], (j / 3) * 4);
    v.toArray(p, j);
  }
  mesh.setVerticesData("position", p);
  mesh.setVerticesData("normal", normals);
  mesh.setVerticesData("color", colors);
}
