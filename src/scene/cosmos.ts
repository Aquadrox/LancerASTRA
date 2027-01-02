import { approachGlow, portalFrame } from "./portal";
import { stationExterior } from "./stations";
import { convoyFlyby } from "../flight/combat";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 as C } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import { inspection } from "../flight/inspection";
import { inspector } from "./inspector";
import { random } from "../flight/random";
import { polarPods } from "./janus";
import { interceptor } from "./combat";
import { cormoran } from "./cormoran";
import {
  sites,
  isOutpost,
  signals,
  secret,
  stars,
  cache,
  mist,
  gateAxis,
  hostilePatrol,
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
  // Share the central texture with the distant banks. Edge-on views
  // alternate with open sections so the pilot can still read the gates.
  for (const end of [
    sites.voile[0],
    sites.voile[1],
    sites.voile[4],
    sites.voile[5],
  ]) {
    for (let i = 0; i < 3; i++) {
      const veil = plane.clone("Voile extérieur", parent);
      veil.position.copyFrom(
        V.Lerp(signals.voile.pos, end.pos, 0.38 + i * 0.095),
      );
      veil.rotation.y = Math.atan2(end.pos.x, end.pos.z);
      veil.scaling.setAll(2.2 + i * 0.4);
      layers.push(veil);
    }
  }
  for (const v of [1, -1]) {
    const halo = flare(scene, "#17b1ce", 2300, parent);
    halo.position.set(510 * v, -175, 1000 + v * 420);
  }
  return layers;
}
function aperture(scene: Scene, p: Site) {
  const a = workshop(scene, p.name),
    rift = p.worm || p.action === "rift" || p.action === "hunt";
  const color =
    p.action === "hunt"
      ? "#ffbb19"
      : p.action === "rift"
        ? "#ff552d"
        : rift
          ? "#cf78ff"
          : "#36eeff";
  const frame = p.to && !rift ? portalFrame(scene, a.root, p.to) : undefined;
  if (rift) {
    const lamp = paint(scene, color, 1.9),
      metal = paint(scene, "#53617b");
    for (const [diameter, thickness, m] of [
      [169, 1.4, metal],
      [159, 2, lamp],
      [189, 1, lamp],
    ] as const) {
      const ring = ringMesh(
        "Seuil",
        { diameter, thickness, tessellation: 96 },
        scene,
      );
      a.part(ring, m).rotation.x = Math.PI / 2;
    }
    a.finish();
  }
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
  return { root: a.root, spin, frame };
}
function outpost(scene: Scene, site: Site) {
  const a = workshop(scene, site.name);
  const dark = paint(scene, "#203044"),
    silver = paint(scene, "#9fabb2"),
    lamp = paint(
      scene,
      site.action === "refuge"
        ? "#ff6633"
        : site.pos.lengthSquared() > 4000 ** 2
          ? "#ffb253"
          : "#7affef",
      1.9,
    );
  const scan = site.action === "scan";
  const arms =
    site.pos.lengthSquared() > 4000 ** 2 ? 3 + (site.name.length % 3) : 6;
  a.tube(dark, 0, 0, 0, 26, 99);
  a.tube(silver, 0, 0, 0, 32, 28);
  for (let i = 0; i < arms; i++) {
    const t = (i * 2 * Math.PI) / arms;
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

// The ring plane crosses the planet twice. Each pixel chooses the visible
// surface from the two depths, so the far arc disappears behind the globe.
function iceGiant(scene: Scene, parent: TransformNode) {
  const noise = turbulence();
  const ice = sheet(
    scene,
    parent,
    "Lyr · géante aux anneaux",
    28700,
    896,
    (u, v) => {
      const x = 0.955 * u - 0.296 * v,
        y = 0.296 * u + 0.955 * v;
      const r = Math.hypot(x, y),
        d = Math.hypot(x, y / 0.226);
      const planet = r < 0.368,
        ring = d > 0.431 && d < 0.98 && !(d > 0.74 && d < 0.769);
      const line = 0.5 + 0.3 * Math.sin(d * 298) + 0.2 * Math.sin(d * 983);
      if (ring && (!planet || y > 0)) {
        const a =
          (0.43 + 0.4 * line + 0.17 * Math.sin(d * 43)) * (d > 0.89 ? 0.44 : 1);
        const l =
          (x < 0 && y < 0 && -x < 0.58 ? 0.28 : 1) * (0.64 + 0.36 * line);
        return [133 * l, 255 * l, 240 * l, 255 * a];
      }
      if (!planet) {
        const glow = Math.exp(-Math.abs(r - 0.368) * 25);
        return [52, 248, 213, glow * 185];
      }
      const z = Math.sqrt(0.368 ** 2 - r * r);
      const warp = noise(x * 6 + 5, y * 9 + 4);
      const f = noise(x * 2 + 9, (y + z * 0.16) * 72 + warp * 0.98);
      const l = 0.045 + Math.max(0, 1.8 * x - 1.42 * y + 1.6 * z) ** 0.78;
      const edge = Math.exp(-z * 16);
      return [
        (43 + 115 * f) * l + 78 * edge,
        (128 + 121 * f) * l + 221 * edge,
        (121 + 124 * f) * l + 240 * edge,
        255,
      ];
    },
  );
  ice.position.set(-4320, 3910, 16800);
  const aurora = sheet(
    scene,
    parent,
    "Aurore boréale",
    34000,
    384,
    (u, v, r) => {
      const y = v + 0.23 * Math.sin(u * 3.1) + 0.09 * Math.sin(u * 8.3),
        f = noise(64 * u, y * 4 + 10);
      return [
        38 + f * 72,
        245,
        162 + f * 130,
        260 * f * Math.exp(-Math.abs(y + f * 0.08) * 10) * Math.max(0, 1 - r),
      ];
    },
  );
  aurora.position.set(12300, 6000, 15200);
  aurora.material!.alphaMode = 1;
}
function binary(scene: Scene, parent: TransformNode) {
  const noise = turbulence();
  for (const k of [-1, 1]) {
    const star = sheet(
      scene,
      parent,
      k === 1 ? "Solis A" : "Solis B",
      k === 1 ? 18400 : 9800,
      512,
      (x, y, r) => {
        const a = Math.atan2(y, x);
        const f = noise(x * 9 + 4, y * 9 + 5),
          t = noise(4 * x + f * 3, 4 * y + f * 3);
        const plume = Math.sin(a * 21 + f * 9 - r * 8) * 0.5 + 0.5;
        const light =
          r < 0.414
            ? 0.45 +
              0.68 * t +
              0.43 * f +
              0.26 * Math.sqrt(1 - (r / 0.414) ** 2)
            : Math.exp(-Math.max(0, r - 0.414) * 7) *
              (0.25 + 0.74 * plume + 0.4 * t);
        return k === 1
          ? [
              255,
              158 * light,
              69 * light ** 2,
              255 * Math.min(1, light) * Math.max(0, 1 - r ** 6),
            ]
          : [
              108 * light,
              164 * light,
              255,
              255 * Math.min(1, light) * Math.max(0, 1 - r ** 6),
            ];
      },
    );
    star.position.set(k === 1 ? 4810 : -3440, k === 1 ? 3270 : 2020, 17900);
    for (const aspect of [1, 28, 140]) {
      const glow = flare(
        scene,
        k === 1 ? "#ff5513" : "#447fff",
        aspect === 1 ? 33000 : 21300,
        parent,
        aspect,
      );
      glow.position.copyFrom(star.position);
      glow.material!.alpha = aspect === 1 ? 0.21 : 0.27;
    }
  }
  const dust = sheet(
    scene,
    parent,
    "Courant de plasma",
    37500,
    384,
    (u, v, r) => {
      const f = noise(u * 4 + 12, v * 7 + 12),
        g = noise(8 * u + f * 2, 16 * v + f * 4);
      const k =
        Math.max(0, g - 0.32) *
        Math.exp(-Math.abs(v + 0.17 * u - 0.06 * Math.sin(7 * u)) * 8);
      return [255, 53 + 125 * g, 70 + 65 * f, 294 * k * Math.max(0, 1 - r * r)];
    },
  );
  dust.material!.alphaMode = 1;
  dust.position.set(1340, -4430, 16500);
}
function resonance(scene: Scene, id: System, parent: TransformNode) {
  const a = workshop(scene, signals[id].name);
  const color = stars[id].color,
    bright = paint(scene, color, 1.9),
    shade = paint(scene, "#172442");
  const count = { khepri: 4, oris: 8, voile: 3, umbra: 5, lyr: 6, solis: 12 }[
    id
  ];
  for (let i = 0; i < count; i++) {
    const t = (i * Math.PI * 2) / count,
      size = id === "lyr" ? 20 : id === "oris" ? 15 : 9;
    const x = 18 * Math.cos(t),
      y = 18 * Math.sin(t);
    a.tube(shade, x, y, 0, 6, size * 1.6, 0.1).rotation.y = t;
    a.tube(bright, x, y, 0, 3, size * 2, 0.1).rotation.y = t;
    a.box(bright, x * 1.6, y * 1.6, 0, 3, 1, 1).rotation.z = t;
  }
  for (let i = 0; i < 3; i++) {
    const r = ringMesh(
      "Onde",
      { diameter: 37 + i * 10, thickness: 0.42, tessellation: 80 },
      scene,
    );
    a.part(r, bright).rotation.set(0.4 + i * 1.04, 0.5, i * 0.62);
  }
  a.finish();
  a.root.parent = parent;
  a.root.position.copyFrom(signals[id].pos);
  const heart = flare(scene, color, 86, a.root);
  flare(scene, "#f8fffc", 55, a.root, 15);
  const pulse = sheet(scene, parent, "Résonance", 144, 128, (x, y, r) => [
    210,
    255,
    255,
    154 * Math.exp(-Math.abs(r - 0.77) * 135),
  ]);
  pulse.position.copyFrom(a.root.position);
  pulse.material!.alphaMode = 1;
  return (t: number, scanned: boolean) => {
    a.root.rotation.set(t * 0.12, t * 0.27, t * 0.45);
    heart.scaling.setAll(0.73 + 0.32 * Math.sin(t * 3));
    pulse.setEnabled(!scanned);
    if (!scanned) {
      const phase = (t * 0.48) % 1;
      pulse.scaling.setAll(phase * 1.6 + 0.45);
      pulse.material!.alpha = 1 - phase;
    }
  };
}
export function cosmos(scene: Scene) {
  const regions = new Map<System, ReturnType<typeof region>>();
  function region(id: System) {
    const root = new TransformNode(stars[id].name, scene);
    const objects = new TransformNode("Sites", scene);
    objects.parent = root;
    const sky = new TransformNode("Ciel", scene);
    sky.parent = root;
    if (id === "umbra") blackHole(scene, sky);
    if (id === "lyr") iceGiant(scene, sky);
    if (id === "solis") binary(scene, sky);
    const signal = resonance(scene, id, objects);
    let pods: ReturnType<typeof polarPods> | undefined;
    let anchor: TransformNode | undefined;
    const vault = id === "lyr" ? outpost(scene, secret(1)) : undefined;
    if (vault) {
      vault.parent = root;
      vault.scaling.setAll(0.43);
      vault.rotation.z = 0.87;
    }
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
      if (!p.to && p.action !== "rift" && p.action !== "hunt") return;
      const a = aperture(scene, p);
      a.root.position.copyFrom(p.pos);
      a.root.parent = objects;
      a.root.rotationQuaternion = heading(gateAxis(p));
      return a;
    });
    const stations = sites[id]
      .filter(isOutpost)
      .map((site) => stationExterior(scene, objects, site.action));
    const scanSite = sites[id].find((site) => site.action === "scan");
    const scanner = scanSite && outpost(scene, scanSite);
    if (scanner && scanSite) {
      scanner.position.copyFrom(scanSite.pos);
      scanner.parent = objects;
    }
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
    let cutter: ReturnType<typeof inspector> | undefined;
    let sweep: Mesh | undefined;
    let patrol: ReturnType<typeof interceptor> | undefined,
      freighter: ReturnType<typeof cormoran> | undefined;
    return {
      root,
      sky,
      update(
        s: ShipState,
        eye: V,
        eco: boolean,
        reduced: boolean,
        n?: Network,
        scans: System[] = [],
        rescued?: number,
      ) {
        objects.setEnabled(!s.fight);
        signal(s.time, scans.includes(id));
        if (rescued !== undefined) {
          if (!anchor) {
            anchor = new TransformNode("Appel de détresse", scene);
            anchor.parent = objects;
            anchor.position.copyFrom(signals[id].pos);
            pods = polarPods(scene, anchor);
          }
          pods!(s.time, rescued);
        }
        anchor?.setEnabled(rescued !== undefined);
        const patrolScan = inspection(s);
        if (patrolScan) {
          cutter ??= inspector(scene, objects);
          cutter.root.setEnabled(true);
          cutter.update(
            patrolScan,
            s.pos,
            s.time,
            s.speed > 72,
            s.haul?.kind === "sealed" && s.haul.trace >= 1,
          );
        } else cutter?.root.setEnabled(false);
        const fixed = s.haul?.kind === "sealed" && !s.haul.watch && s.customs;
        if (fixed && s.nav) {
          const gate = sites[id].find(
            (g) =>
              g.to &&
              V.DistanceSquared(g.pos, s.pos) < 465 ** 2 &&
              V.Dot(g.pos.subtract(s.pos), s.vel) > 0,
          );
          if (gate) {
            if (!sweep) {
              sweep = sheet(scene, objects, "Douane", 460, 192, (x, y, r) => {
                const circle = Math.exp(-Math.abs(r - 0.77) * 80);
                const grid = Math.pow(
                  Math.max(Math.cos(42 * x), Math.cos(42 * y), 0),
                  25,
                );
                return [
                  255,
                  148,
                  55,
                  r > 0.79 ? 0 : circle * 230 + grid * 46 + 6,
                ];
              });
              sweep.billboardMode = 0;
              sweep.material!.alphaMode = 1;
            }
            const dir = s.pos.subtract(gate.pos).normalize();
            sweep.rotationQuaternion = heading(dir);
            sweep.position
              .copyFrom(gate.pos)
              .addInPlace(dir.scale(40 + (s.time % 2) * 177));
            sweep.material!.alpha = s.speed > 72 ? 0.95 : 0.33;
          }
        }
        sweep?.setEnabled(fixed);
        vault?.setEnabled(
          !!s.nav && scans.includes("lyr") && scans.length >= 2,
        );
        wreck?.setEnabled(!!s.nav && !!n?.clue);
        if (vault && s.nav) {
          vault.position.copyFrom(secret(s.nav.seed).pos);
          vault.rotation.x = 0.18 * s.time;
        }
        sky.rotation.y = s.fight?.sector?.sentinel
          ? -0.67
          : s.nav?.reverse
            ? Math.PI
            : 0;
        const defending = s.fight?.sector?.blockade !== undefined;
        if (id === "oris" && n && (!s.fight || defending)) {
          const hostile = !defending && hostilePatrol(n);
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
            freighter.root.position.copyFrom(
              defending ? convoyFlyby(s.time) : tessaPosition(n, s.time),
            );
            freighter.root.rotationQuaternion = heading(
              defending
                ? new V(11, 0, 17)
                : sites.oris[0].pos.subtract(freighter.root.position),
            );
          }
          freighter?.root.setEnabled(!!n.convoy && n.convoy.remaining > 18);
        }
        if (s.fight && !defending) {
          patrol?.root.setEnabled(false);
          freighter?.root.setEnabled(false);
        }
        sky.position.copyFrom(eye);
        gates.forEach((g, i) => {
          if (g) {
            if (sites[id][i].worm) g.root.setEnabled(!!n?.passage);
            if (!s.fight && g.frame) {
              const range2 = V.DistanceSquared(s.pos, g.root.position);
              g.frame(range2, eco);
              const glow = reduced ? 0 : approachGlow(s, sites[id][i], range2);
              g.spin.material!.alpha = 0.54 + glow * 0.46;
              g.spin.scaling.setAll(1 + glow * 0.15);
            }
            g.spin.rotation.z = reduced ? 0 : s.time * 0.45;
          }
        });
        if (!s.fight) for (const update of stations) update(s, eye, eco);
        if (scanner) scanner.rotation.z = s.time * 0.085;
        layers.forEach((l, i) => {
          l.setEnabled(!eco || i % 3 !== 0);
          l.rotation.z = i * 1.36 + s.time * 0.018;
        });
        extension?.setEnabled(!s.fight && !!n?.refinery);
        if (wreck && s.nav) {
          wreck.position.copyFrom(cache(s.nav.seed).pos);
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
    reduced: boolean,
    n?: Network,
    scans?: System[],
    rescued?: number,
  ) => {
    const id = s.fight?.sector?.sentinel
      ? "solis"
      : (s.fight?.sector?.region ?? s.nav?.system ?? "khepri");
    if (enabled && !regions.has(id)) regions.set(id, region(id));
    const next = enabled ? regions.get(id) : undefined;
    if (next !== active) {
      active?.root.setEnabled(false);
      active = next;
      active?.root.setEnabled(true);
    }
    active?.update(s, eye, eco, reduced, n, scans, rescued);
    const density = enabled && id === "voile" ? mist(s.pos) : 0;
    scene.fogMode = enabled && id === "voile" ? 2 : 0;
    scene.fogDensity = 0.00089 * density;
    scene.fogColor.set(0.12, 0.066, 0.235);
  };
}
