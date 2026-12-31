import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 as C } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import { random } from "../flight/random";
import { interceptor } from "./combat";
import { cormoran } from "./cormoran";
import {
  sites,
  stars,
  cache,
  mist,
  gateAxis,
  restricted,
  patrolPosition,
  tessaPosition,
  type Network,
  type Site,
  type System,
} from "../flight/atlas";
import type { ShipState } from "../flight/model";
import { paint, workshop, flare } from "./parts";
import { ringMesh } from "./ring";
import { heading } from "./heading";

// Generate a small turbulence atlas once. Offset layers cross the ship at
// different depths, without per-frame ray marching or network textures.
function turbulence() {
  const rng = random(675),
    values = Float32Array.from({ length: 65536 }, rng);
  const at = (x: number, y: number) => values[(x & 255) + 256 * (y & 255)];
  const smooth = (x: number) => x * x * (3 - 2 * x);
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = smooth(x - i),
      v = smooth(y - j);
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    );
  }
  return (x: number, y: number) => {
    let f = 0,
      amp = 0.52;
    for (let i = 0; i < 7; i++) {
      f += amp * noise(x, y);
      amp *= 0.52;
      const t = x;
      x = x * 1.72 - y * 1.19;
      y = y * 1.72 + t * 1.19;
    }
    return f;
  };
}
function sheet(
  scene: Scene,
  parent: TransformNode,
  name: string,
  size: number,
  res: number,
  pixel: (x: number, y: number, r: number) => number[],
) {
  const bytes = new Uint8ClampedArray(res * res * 4);
  for (let j = 0; j < res; j++)
    for (let i = 0; i < res; i++) {
      const x = ((i + 0.5) * 2) / res - 1,
        y = ((j + 0.5) * 2) / res - 1;
      bytes.set(pixel(x, y, Math.hypot(x, y)), 4 * (j * res + i));
    }
  const tex = RawTexture.CreateRGBATexture(
    new Uint8Array(bytes.buffer),
    res,
    res,
    scene,
    true,
    false,
    Texture.TRILINEAR_SAMPLINGMODE,
  );
  tex.hasAlpha = true;
  const m = paint(scene, "#ffffff", 1, 0);
  m.disableLighting = true;
  m.diffuseTexture = tex;
  m.useAlphaFromDiffuseTexture = true;
  m.emissiveColor.setAll(0);
  m.emissiveTexture = tex;
  m.disableDepthWrite = true;
  m.backFaceCulling = false;
  const mesh = CreatePlane(name, { size }, scene);
  mesh.material = m;
  mesh.parent = parent;
  mesh.billboardMode = Mesh.BILLBOARDMODE_ALL;
  return mesh;
}
function blackHole(scene: Scene, parent: TransformNode) {
  const noise = turbulence();
  // Project a thin hot disc with a second image bent around the dark core.
  const mesh = sheet(scene, parent, "Horizon", 21000, 1024, (u, v, r) => {
    if (r > 1) return [0, 0, 0, 0];
    const x = 0.983 * u - 0.185 * v,
      y = 0.185 * u + 0.983 * v;
    const fade = Math.min(1, Math.max(0, (1 - r) * 4));
    const radial = Math.hypot(x, y * 8.4);
    const line = Math.sqrt(Math.max(0, 0.068 - x * x * 0.85));
    const arc = Math.hypot(x, (Math.abs(y) - line * (y < 0 ? 1 : 0.8)) * 12);
    const ring = Math.exp(-Math.abs(r - 0.174) * 510);
    const glow = Math.exp(-Math.abs(r - 0.186) * 20);
    const disk = (d: number) =>
      Math.max(0, Math.min(1, (d - 0.205) * 26)) *
      Math.exp(-Math.max(0, d - 0.24) * 4.7) *
      (0.35 + noise(x * 5 + 12, d * 140) * 1.5);
    const energy =
      (disk(radial) * 1.6 +
        disk(arc + 0.23) * (Math.abs(x) < 0.282 ? 0.81 : 0) +
        glow * 0.52 +
        ring * 1.55) *
      (1 - 0.68 * x) *
      fade;
    const inside = r < 0.171;
    return inside
      ? [1, 1, 5, 255]
      : [
          255 * energy + 18,
          207 * energy ** 1.42 + 5,
          156 * energy ** 2 + 4,
          Math.min(255, energy * 570),
        ];
  });
  mesh.position.set(3800, 2900, 16700);
}
function clouds(scene: Scene, parent: TransformNode) {
  const noise = turbulence();
  const plane = sheet(scene, parent, "Filaments", 2300, 512, (x, y, r) => {
    const warp = noise(x * 3 + 12, y * 3 + 7);
    const f = noise(x * 4 + warp * 3, y * 6 + warp * 1.5);
    const k = Math.max(0, (f - 0.28) * 1.6) * (1 - Math.min(1, r * r)) ** 2;
    return [90 + 115 * warp, 40 + 215 * f * f, 255, 255 * k];
  });
  plane.material!.alphaMode = 1;
  const rng = random(417),
    layers: Mesh[] = [];
  for (let i = 0; i < 18; i++) {
    const layer = i === 0 ? plane : plane.clone("Brume", parent);
    layer.position.set(
      (i % 2 ? -1 : 1) * (240 + 740 * rng()),
      rng() * 1200 - 580,
      i * 174 - 600,
    );
    layer.scaling.setAll(0.65 + rng() * 0.75);
    layers.push(layer);
  }
  for (const v of [1, -1]) {
    const halo = flare(scene, "#17b1ce", 2300, parent);
    halo.position.set(510 * v, -175, 1000 + v * 420);
  }
  return layers;
}
function aperture(scene: Scene, p: Site) {
  const a = workshop(scene, p.name),
    rift = p.worm || p.action === "rift";
  const color = p.action === "rift" ? "#ff552d" : rift ? "#cf78ff" : "#36eeff";
  const lamp = paint(scene, color, 1.9),
    metal = paint(scene, "#53617b"),
    dark = paint(scene, "#172434");
  for (const [d, t, m] of [
    [169, rift ? 1.4 : 10, metal],
    [159, 2, lamp],
    [189, 1, lamp],
  ] as const) {
    const ring = ringMesh(
      "Seuil",
      { diameter: d, thickness: t, tessellation: 96 },
      scene,
    );
    a.part(ring, m).rotation.x = Math.PI / 2;
  }
  if (!rift)
    for (let i = 0; i < 36; i++) {
      const t = (Math.PI * i) / 18;
      const panel = (
        m: typeof lamp,
        r: number,
        w: number,
        h: number,
        l: number,
      ) =>
        (a.box(m, Math.cos(t) * r, Math.sin(t) * r, 0, w, h, l).rotation.z = t);
      panel(dark, 88, 17, 13, 16);
      panel(metal, 91, 14, 10, i % 6 ? 19 : 56);
      panel(lamp, 91, 3, 7, i % 6 ? 20 : 58);
      if (!(i % 6)) {
        panel(metal, 110, 24, 7, 26);
        panel(lamp, 121, 3, 6, 27);
      }
    }
  a.finish();
  const tint = C.FromHexString(color);
  const spin = sheet(scene, a.root, "Vortex", 290, 256, (x, y, r) => {
    const angle = Math.atan2(y, x);
    const swirl = Math.sin(
      angle * 6 + r * 35 + 1.6 * Math.sin(13 * r - angle * 2),
    );
    const k =
      Math.exp(-Math.abs(r - 0.54) * 12) * (0.76 + swirl * 0.29) +
      0.15 * (1 - r);

    return [255 * tint.r, 255 * tint.g, 255 * tint.b, (rift ? 370 : 155) * k];
  });
  spin.billboardMode = 0;
  spin.material!.alphaMode = 1;
  for (const side of [-1, 1])
    flare(scene, color, 155, a.root, 12).position.x = side * 81;
  return { root: a.root, spin };
}
function outpost(scene: Scene, site: Site) {
  const a = workshop(scene, site.name);
  const dark = paint(scene, "#203044"),
    silver = paint(scene, "#9fabb2"),
    lamp = paint(scene, site.action === "refuge" ? "#ff6633" : "#7affef", 1.9);
  const scan = site.action === "scan";
  a.tube(dark, 0, 0, 0, 26, 99);
  a.tube(silver, 0, 0, 0, 32, 28);
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    for (const [r, w, h, z, d, m] of [
      [30, 54, 5, 0, 5, silver],
      [50, 14, 23, 0, 54, dark],
      [50, 16, 19, 0, 38, silver],
      [50, 9, 13, 0, 56, lamp],
      [24, 4, 4, 0, 28, lamp],
    ] as const)
      a.box(m, r * Math.cos(t), r * Math.sin(t), z, w, h, d).rotation.z = t;
  }
  for (const r of [41, 64])
    a.part(
      ringMesh(
        "Collecteur",
        { diameter: 2 * r, thickness: 2, tessellation: 64 },
        scene,
      ),
      lamp,
    ).rotation.x = Math.PI / 2;
  a.finish();
  a.root.scaling.setAll(scan ? 0.22 : 0.78);
  a.root.rotation.y = 0.65;
  flare(scene, "#75ffff", 115, a.root, 20).position.z = -51;
  return a.root;
}
export function cosmos(scene: Scene) {
  const regions = new Map<System, ReturnType<typeof region>>();
  function region(id: System) {
    const root = new TransformNode(stars[id].name, scene);
    const sky = new TransformNode("Ciel", scene);
    sky.parent = root;
    if (id === "umbra") blackHole(scene, sky);
    if (id === "oris") {
      const globe = CreateSphere(
        "Lune de fer",
        { diameter: 14400, segments: 44 },
        scene,
      );
      globe.parent = sky;
      globe.position.set(-7250, -5610, 12500);
      const m = paint(scene, "#ea783e", 0.075, 0);
      m.diffuseTexture = new Texture("./rock.webp", scene);
      globe.material = m;
      for (const z of [-1, 1]) {
        const sun = flare(scene, "#ff7c28", 24500, sky);
        sun.position.set(8900, 5200, z * 14800);
        flare(scene, "#fff4af", 3900, sky).position.copyFrom(sun.position);
      }
    }
    const layers = id === "voile" ? clouds(scene, root) : [];
    const gates = sites[id].map((p) => {
      if (!p.to && p.action !== "rift") return;
      const a = aperture(scene, p);
      a.root.position.copyFrom(p.pos);
      a.root.parent = root;
      a.root.rotationQuaternion = heading(gateAxis(p));
      return a;
    });
    const stations = sites[id].map((p) => {
      if (id === "khepri" || p.to || p.action === "rift") return;
      const base = outpost(scene, p);
      base.position.copyFrom(p.pos);
      base.parent = root;
      return base;
    });
    const extension = id === "oris" ? outpost(scene, sites.oris[2]) : undefined;
    if (extension) {
      extension.parent = root;
      extension.position.copyFrom(sites.oris[2].pos);
      extension.position.y += 75;
      extension.scaling.setAll(0.42);
    }
    const wreck = id === "oris" ? outpost(scene, cache(1)) : undefined;
    if (wreck) {
      wreck.parent = root;
      wreck.scaling.setAll(0.29);
      wreck.rotation.x = 1.3;
    }
    let patrol: ReturnType<typeof interceptor> | undefined,
      freighter: ReturnType<typeof cormoran> | undefined;
    return {
      root,
      sky,
      update(s: ShipState, eye: V, eco: boolean, n?: Network) {
        sky.rotation.y = s.nav?.reverse ? Math.PI : 0;
        if (id === "oris" && n) {
          const hostile = restricted(n) && n.rebels < 2;
          if (hostile) {
            if (!patrol) {
              patrol = interceptor(scene, false);
              patrol.root.parent = root;
              patrol.shield.setEnabled(false);
            }
            const pos = patrolPosition(s.time);
            patrol.root.position.copyFrom(pos);
            patrol.root.rotationQuaternion = heading(
              patrolPosition(s.time + 0.1).subtract(pos),
            );
          }
          patrol?.root.setEnabled(hostile);
          if (n.convoy && n.convoy.remaining > 18) {
            if (!freighter) {
              freighter = cormoran(scene);
              freighter.root.parent = root;
            }
            freighter.root.position.copyFrom(tessaPosition(n, s.time));
            freighter.root.rotationQuaternion = heading(
              sites.oris[0].pos.subtract(freighter.root.position),
            );
          }
          freighter?.root.setEnabled(!!n.convoy && n.convoy.remaining > 18);
        }
        sky.position.copyFrom(eye);
        gates.forEach((g) => {
          if (g) {
            g.spin.rotation.z = s.time * 0.45;
          }
        });
        stations.forEach((a) => {
          if (a) a.rotation.z = s.time * 0.085;
        });
        layers.forEach((l, i) => {
          l.setEnabled(!eco || i % 3 !== 0);
          l.rotation.z = i * 1.36 + s.time * 0.018;
        });
        extension?.setEnabled(!!n?.refinery);
        if (wreck && s.nav) {
          wreck.position.copyFrom(cache(s.nav.seed).pos);
          wreck.setEnabled(!!n?.clue);
        }
      },
    };
  }
  let active: ReturnType<typeof region> | undefined;
  return (
    s: ShipState,
    eye: V,
    enabled: boolean,
    eco: boolean,
    n?: Network,
  ) => {
    const id = s.nav?.system ?? "khepri";
    if (enabled && !regions.has(id)) regions.set(id, region(id));
    const next = enabled ? regions.get(id) : undefined;
    if (next !== active) {
      active?.root.setEnabled(false);
      active = next;
      active?.root.setEnabled(true);
    }
    active?.update(s, eye, eco, n);
    const density = enabled && id === "voile" ? mist(s.pos) : 0;
    scene.fogMode = enabled && id === "voile" ? 2 : 0;
    scene.fogDensity = 0.00089 * density;
    scene.fogColor.set(0.12, 0.066, 0.235);
  };
}
