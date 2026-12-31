import { finishSurface } from "./surfaces";
import { CreateTube } from "@babylonjs/core/Meshes/Builders/tubeBuilder";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { Color3 as C } from "@babylonjs/core/Maths/math.color";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { StandardMaterial as Mat } from "@babylonjs/core/Materials/standardMaterial";
import type { Scene } from "@babylonjs/core/scene";

export const vec = (x = 0, y = 0, z = 0) => new V(x, y, z);
export function paint(s: Scene, hex: string, emit = 0, spec = 0.28) {
  const m = new Mat(hex, s);
  m.diffuseColor = C.FromHexString(hex);
  m.specularColor = new C(spec, spec, spec);
  m.specularPower = 48;
  m.emissiveColor = m.diffuseColor.scale(emit);
  return m;
}
// One radial alpha texture per scene, shared by beacons, jets and impacts.
const halos = new WeakMap<Scene, DynamicTexture>();
function halo(s: Scene) {
  const cached = halos.get(s);
  if (cached) return cached;
  const tex = new DynamicTexture("halo", 128, s, false);
  const ctx = tex.getContext(),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, a] of [
    [0, 1],
    [0.08, 0.82],
    [0.24, 0.36],
    [0.48, 0.135],
    [1, 0],
  ])
    grad.addColorStop(p, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  tex.update();
  halos.set(s, tex);
  return tex;
}
export function flare(
  s: Scene,
  color: string,
  size: number,
  parent: TransformNode,
  aspect = 1,
) {
  const tex = halo(s);
  const m = paint(s, color, 1, 0);
  m.disableLighting = true;
  m.opacityTexture = tex;
  m.alphaMode = 1;
  m.disableDepthWrite = true;
  const plane = CreatePlane("halo", { width: size, height: size / aspect }, s);
  plane.billboardMode = Mesh.BILLBOARDMODE_ALL;
  plane.material = m;
  plane.parent = parent;
  return plane;
}
// Build flat-shaded panels from successive octagonal cross-sections along local +Z.
type Slice = [
  z: number,
  center: number,
  width: number,
  y: number,
  height: number,
];
export function workshop(s: Scene, name: string) {
  const root = new TransformNode(name, s);
  const groups = new Map<Mat, Mesh[]>();
  function part(mesh: Mesh, m: Mat, x = 0, y = 0, z = 0) {
    mesh.material = m;
    mesh.position.set(x, y, z);
    if (!groups.has(m)) groups.set(m, []);
    groups.get(m)!.push(mesh);
    return mesh;
  }
  function hull(m: Mat, ...sections: Slice[]) {
    const points: number[] = [],
      indices: number[] = [];
    const edges = [
      [-0.62, 1],
      [0.62, 1],
      [1, 0.36],
      [1, -0.38],
      [0.65, -1],
      [-0.65, -1],
      [-1, -0.38],
      [-1, 0.36],
    ];
    sections.forEach(([z, x, w, y, h], i) => {
      for (const [u, v] of edges) points.push(x + u * w, y + v * h, z);
      for (let j = 0; j < 8; j++) {
        const a = 8 * i + j,
          b = 8 * i + ((j + 1) % 8);
        if (i) indices.push(a - 8, b - 8, a, b - 8, b, a);
        if (j >= 1 && j <= 6) {
          if (!i) indices.push(0, j + 1, j);
          if (i === sections.length - 1) indices.push(i * 8, a, b);
        }
      }
    });
    const mesh = new Mesh(name, s),
      data = new VertexData();
    data.positions = points;
    data.indices = indices;
    data.uvs = new Array((points.length * 2) / 3).fill(0);
    data.normals = new Array(points.length).fill(0);
    data.applyToMesh(mesh);
    mesh.convertToFlatShadedMesh();
    return part(mesh, m);
  }
  function box(
    m: Mat,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
  ) {
    return part(CreateBox(name, { width, height, depth }, s), m, x, y, z);
  }
  function tube(
    m: Mat,
    x: number,
    y: number,
    z: number,
    d: number,
    len: number,
    d2 = d,
  ) {
    const mesh = part(
      CreateCylinder(
        name,
        { height: len, diameterTop: d2, diameterBottom: d, tessellation: 20 },
        s,
      ),
      m,
      x,
      y,
      z,
    );
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }
  function finish() {
    groups.forEach((meshes, m) => {
      const merged = Mesh.MergeMeshes(meshes, true, true)!;
      merged.material = m;
      merged.parent = root;
      merged.isPickable = false;
      finishSurface(merged, m, name);
    });
    return root;
  }
  return { root, part, hull, box, tube, finish };
}

export function vanguard(s: Scene) {
  const { root, hull, box, tube, finish, part } = workshop(s, "AX-01");
  const white = paint(s, "#c7cbd0", 0, 0.17),
    gray = paint(s, "#8e9ba8"),
    dark = paint(s, "#273445"),
    black = paint(s, "#0e1520"),
    metal = paint(s, "#525e6b"),
    orange = paint(s, "#ff5816", 0.18);
  const cyan = paint(s, "#6cfaff", 1.45),
    glass = paint(s, "#071929", 0.2, 0.36),
    red = paint(s, "#ff490b", 1.4);
  glass.specularPower = 24;
  hull(
    dark,
    [-3.9, 0, 1.3, 0, 0.4],
    [-1, 0, 1.56, 0, 0.72],
    [2.65, 0, 0.86, -0.1, 0.48],
    [6.3, 0, 0.21, -0.33, 0.16],
  );
  hull(
    white,
    [-3.65, 0, 1.32, 0.32, 0.28],
    [-1.3, 0, 1.52, 0.39, 0.45],
    [1, 0, 1.15, 0.25, 0.49],
    [3.3, 0, 0.8, 0.08, 0.28],
    [6.35, 0, 0.19, -0.22, 0.13],
  );
  hull(
    metal,
    [-3.5, 0, 1, -0.38, 0.22],
    [0.8, 0, 1.2, -0.33, 0.4],
    [5.52, 0, 0.28, -0.38, 0.14],
  );
  hull(
    black,
    [-1.3, 0, 0.8, 0.63, 0.24],
    [0.24, 0, 0.83, 0.62, 0.56],
    [1.56, 0, 0.74, 0.57, 0.45],
    [3.43, 0, 0.4, 0.32, 0.07],
  );
  windshield(s, glass, metal, part);
  hull(
    gray,
    [-0.73, 0, 0.72, 0.72, 0.35],
    [-0.08, 0, 0.71, 0.83, 0.5],
    [0.04, 0, 0.73, 0.85, 0.48],
  );

  hull(orange, [3.5, 0, 0.39, 0.34, 0.018], [5.9, 0, 0.135, -0.004, 0.012]);
  for (let i = 0; i < 7; i++)
    box(black, 0, 0.865, -1.15 - i * 0.24, 0.94, 0.045, 0.13);
  tube(black, 0, 0, -3.84, 1.07, 0.75, 1.26);
  tube(metal, 0, 0, -4.18, 0.96, 0.16);
  tube(cyan, 0, 0, -4.28, 0.74, 0.07);
  const plumes: Mesh[] = [];
  for (const k of [-1, 1]) {
    const X = (x: number) => k * x;
    // Recessed wing spar, layered swept armour and independent tip hardpoints.
    hull(
      dark,
      [-3.95, X(3.66), 1.85, -0.16, 0.11],
      [-2.8, X(3.18), 2.18, -0.08, 0.2],
      [1.93, X(1.37), 0.42, 0, 0.16],
    );
    hull(
      white,
      [-3.55, X(3.99), 1.55, -0.03, 0.095],
      [-2.65, X(3.57), 1.93, 0.03, 0.17],
      [1.68, X(1.47), 0.51, 0.1, 0.15],
    );
    hull(
      orange,
      [-3.54, X(4.96), 0.31, 0.08, 0.03],
      [-2.64, X(4.62), 0.33, 0.207, 0.02],
      [0.64, X(1.96), 0.17, 0.255, 0.014],
    );
    hull(
      metal,
      [-3.48, X(4.21), 0.05, 0.08, 0.02],
      [-2.65, X(3.82), 0.05, 0.204, 0.025],
      [0.48, X(1.69), 0.04, 0.26, 0.02],
    );
    for (let i = 0; i < 4; i++)
      box(metal, X(3.25 + i * 0.23), 0.059, -3.63, 0.18, 0.07, 0.61);
    hull(
      dark,
      [-4.3, X(5.41), 0.13, -0.11, 0.12],
      [-3.02, X(5.41), 0.24, 0.02, 0.22],
      [-1.7, X(5.41), 0.08, 0.04, 0.06],
    );
    tube(gray, X(5.4), 0.06, -1.73, 0.14, 1.5, 0.075);
    box(k === 1 ? cyan : red, X(5.59), 0.075, -3.02, 0.08, 0.1, 0.37);
    hull(
      black,
      [-4.18, X(1.96), 0.85, 0.04, 0.68],
      [-2, X(1.95), 0.89, 0.1, 0.74],
      [0.65, X(1.57), 0.67, 0.02, 0.55],
      [2.38, X(1.13), 0.24, 0, 0.24],
    );
    hull(
      white,
      [-3.66, X(1.98), 0.88, 0.18, 0.58],
      [-2, X(1.94), 0.92, 0.22, 0.71],
      [0.38, X(1.66), 0.7, 0.14, 0.53],
      [1.57, X(1.42), 0.43, 0.04, 0.34],
    );
    hull(
      orange,
      [-2.92, X(1.97), 0.93, 0.25, 0.69],
      [-2.37, X(1.95), 0.95, 0.25, 0.715],
    );
    hull(
      gray,
      [-3.79, X(2.07), 0.67, -0.39, 0.27],
      [-1.1, X(2.03), 0.73, -0.37, 0.32],
      [0.55, X(1.6), 0.5, -0.3, 0.19],
    );
    // Intake, forward rail and barrels.
    hull(
      dark,
      [0.5, X(1.88), 0.57, 0.14, 0.46],
      [1.64, X(1.46), 0.46, 0.06, 0.36],
    );
    hull(
      black,
      [1.56, X(1.46), 0.39, 0.05, 0.29],
      [1.675, X(1.46), 0.36, 0.06, 0.25],
    );
    for (let j = 0; j < 3; j++)
      box(metal, X(1.47), -0.08 + j * 0.13, 1.69, 0.55, 0.04, 0.05);
    hull(
      white,
      [1.1, X(1.25), 0.46, -0.1, 0.23],
      [2.62, X(1), 0.29, -0.16, 0.21],
      [4.5, X(0.66), 0.16, -0.23, 0.11],
    );
    hull(
      orange,
      [2.67, X(1.18), 0.083, -0.03, 0.09],
      [4.18, X(0.87), 0.065, -0.16, 0.057],
    );
    tube(black, X(0.91), -0.255, 4.05, 0.19, 1.66, 0.135);
    tube(gray, X(0.91), -0.255, 4.96, 0.144, 0.45);
    for (let j = 0; j < 6; j++)
      box(
        dark,
        X(2.39),
        0.789 - 0.039 * j,
        -1.95 + 0.19 * j,
        0.4,
        0.043,
        0.095,
      ).rotation.z = -k * 0.48;
    box(cyan, X(2.855), 0.18, -2.14, 0.085, 0.11, 0.48);
    // Outward-canted tail strakes.
    hull(
      white,
      [-4.37, X(2.57), 0.085, 1.96, 0.34],
      [-3.44, X(2.35), 0.14, 1.28, 1.15],
      [-1.38, X(2.05), 0.13, 0.77, 0.21],
    );
    hull(
      orange,
      [-4.35, X(2.58), 0.093, 2.18, 0.13],
      [-3.42, X(2.35), 0.15, 2.33, 0.15],
      [-3, X(2.26), 0.12, 2.03, 0.14],
    );
    for (let j = 0; j < 6; j++)
      tube(
        j % 2 ? metal : black,
        X(1.98),
        0,
        -3.74 - 0.145 * j,
        1.55 - j * 0.055,
        0.15,
      );
    tube(cyan, X(1.98), 0, -4.52, 1.03, 0.05);
    tube(cyan, X(1.98), 0, -4.56, 0.64, 0.035);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      box(
        metal,
        X(1.98) + Math.cos(a) * 0.69,
        Math.sin(a) * 0.69,
        -4.06,
        0.08,
        0.23,
        0.65,
      ).rotation.z = a;
    }
    hull(
      dark,
      [-3.4, X(1.14), 0.08, 0.67, 0.06],
      [-1.4, X(1.06), 0.06, 0.8, 0.06],
      [1.39, X(0.84), 0.045, 0.59, 0.056],
    );
    for (let j = 0; j < 4; j++)
      box(
        gray,
        X(1.33),
        0.72,
        -0.61 + j * 0.16,
        0.34,
        0.044,
        0.094,
      ).rotation.z = -k * 0.32;
    hull(
      metal,
      [-3.52, X(4.44), 0.023, 0.085, 0.015],
      [-2.65, X(4.09), 0.023, 0.208, 0.015],
      [0.61, X(1.82), 0.024, 0.265, 0.022],
    );
    hull(
      dark,
      [-3.58, X(4.19), 1.04, 0.073, 0.02],
      [-3.42, X(4.1), 1.04, 0.11, 0.016],
    );
    for (let j = 0; j < 3; j++)
      box(
        orange,
        X(3.65 + j * 0.16),
        0.14,
        -3.27,
        0.09,
        0.024,
        0.29,
      ).rotation.x = -0.14;
    hull(
      metal,
      [3.49, X(0.42), 0.023, 0.317, 0.013],
      [5.98, X(0.152), 0.02, -0.028, 0.018],
    );
    box(orange, X(0.97), 0.473, 2.1, 0.08, 0.065, 0.37).rotation.x = 0.18;
    // Vanes and nested rings break up the circular silhouette at the engine exit.
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9;
      const ring = (
        m: Mat,
        r: number,
        w: number,
        h: number,
        z: number,
        length: number,
      ) => {
        const fin = box(
          m,
          X(1.98) + Math.cos(a) * r,
          Math.sin(a) * r,
          z,
          w,
          h,
          length,
        );
        fin.rotation.z = a;
      };
      ring(i % 3 ? gray : metal, 0.586, 0.107, 0.174, -4.485, 0.335);
      ring(black, 0.448, 0.095, 0.135, -4.58, 0.116);
      ring(white, 0.641, 0.046, 0.09, -4.568, 0.137);
      if (i % 3 === 0) ring(cyan, 0.7, 0.044, 0.12, -4.275, 0.12);
    }
    tube(black, X(1.98), 0, -4.58, 0.63, 0.1);
    tube(cyan, X(1.98), 0, -4.64, 0.52, 0.06);
    // Slotted radiator rails and wingtip running lights.
    hull(
      metal,
      [-3.4, X(2.72), 0.16, 0.5, 0.085],
      [-2.8, X(2.85), 0.125, 0.36, 0.1],
      [-1.4, X(2.78), 0.055, 0.33, 0.06],
    );
    for (let n = 0; n < 5; n++)
      box(black, X(2.78), 0.43, -2.7 + 0.17 * n, 0.19, 0.09, 0.08).rotation.z =
        -k * 0.48;
    box(cyan, X(5.42), -0.035, -4.27, 0.146, 0.083, 0.086);
    const beacon = flare(s, k > 0 ? "#62dffa" : "#ff6234", 1.55, root, 3.8);
    beacon.position.set(X(5.42), -0.026, -4.35);
    const trail = flare(s, "#17aaff", 4.4, root);
    trail.position.set(X(1.98), 0, -4.87);
    plumes.push(trail);
    const streak = flare(s, "#42dfff", 5.7, root, 14);
    streak.position.set(X(1.98), 0, -4.87);
    plumes.push(streak);
  }
  finish();
  hullNumber(s, root);
  const jets = exhaust(s, root);
  return { root, plumes, jets };
}

// Crossed billboards aligned to the nozzle axis give the exhaust volume from the side.
// Axial stretching follows the requested thrust without changing the engine aperture.
const plasma = new WeakMap<Scene, DynamicTexture>();
function exhaustTexture(s: Scene) {
  const cached = plasma.get(s);
  if (cached) return cached;
  const texture = new DynamicTexture(
    "Plasma",
    { width: 128, height: 256 },
    s,
    true,
  );
  const ctx = texture.getContext() as CanvasRenderingContext2D;
  const pixels = ctx.createImageData(128, 256);
  for (let row = 0; row < 256; row++)
    for (let col = 0; col < 128; col++) {
      const t = row / 255;
      const x = (col - 64) / (20 - 9 * t);
      const hot = Math.exp(-2 * x * x) * Math.pow(1 - t, 4);
      const blue =
        Math.exp(-x * x * 0.55) *
        Math.pow(1 - t, 1.8) *
        (0.85 + 0.15 * Math.cos(45 * t));
      const i = 4 * (row * 128 + col);
      pixels.data[i] = 230 * hot + 9 * blue;
      pixels.data[i + 1] = 253 * hot + 126 * blue;
      pixels.data[i + 2] = 255 * hot + 257 * blue;
      pixels.data[i + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  texture.update();
  plasma.set(s, texture);
  return texture;
}
export function exhaust(
  s: Scene,
  parent: TransformNode,
  offsets = [-1.98, 1.98],
) {
  const m = paint(s, "#ffffff", 0, 0);
  m.emissiveTexture = exhaustTexture(s);
  m.disableLighting = true;
  m.alphaMode = 1;
  m.alpha = 0.87;
  m.disableDepthWrite = true;
  m.backFaceCulling = false;
  const engines = new TransformNode("Tuyères", s);
  engines.parent = parent;
  engines.position.z = -4.53;
  for (const x of offsets)
    for (const axis of [0, Math.PI / 2]) {
      const plume = CreatePlane("Jet", { width: 3.15, height: 1 }, s);
      plume.rotationQuaternion = Q.RotationYawPitchRoll(0, 0, axis).multiply(
        Q.RotationAxis(V.Right(), Math.PI / 2),
      );
      plume.parent = engines;
      plume.position.set(x, 0, -0.5);
      plume.material = m;
    }
  return Object.assign(engines, { offsets });
}

// A glazed arch made from connected frames. Only the upper canopy is exposed.
function windshield(
  s: Scene,
  glass: Mat,
  frame: Mat,
  add: ReturnType<typeof workshop>["part"],
) {
  const shape = [
    [0, 0.705, 0.83, 0.49],
    [0.42, 0.715, 0.85, 0.58],
    [0.87, 0.69, 0.78, 0.58],
    [1.32, 0.66, 0.72, 0.54],
    [1.84, 0.615, 0.625, 0.43],
    [2.43, 0.523, 0.532, 0.3],
    [3.17, 0.36, 0.35, 0.112],
  ];
  const steps = 20,
    positions: V[][] = [];
  for (const [z, width, y, h] of shape) {
    const ring = Array.from({ length: steps + 1 }, (_, i) => {
      const a = (i / steps - 0.5) * Math.PI;
      return vec(Math.sin(a) * width, y + h * Math.cos(a), z);
    });
    positions.push(ring);
  }
  const data = new VertexData(),
    mesh = new Mesh("Verrière", s);
  const points = positions.flat().flatMap((v) => v.asArray()),
    normals: number[] = [],
    indices: number[] = [];
  for (let j = 1; j < positions.length; j++)
    for (let i = 0; i < steps; i++) {
      const a = (j - 1) * (steps + 1) + i,
        b = a + steps + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  VertexData.ComputeNormals(points, indices, normals);
  data.positions = points;
  data.indices = indices;
  data.normals = normals;
  data.uvs = new Array((points.length / 3) * 2).fill(0);
  data.applyToMesh(mesh);
  add(mesh, glass);
  const rail = (path: V[], radius: number) =>
    add(CreateTube("Arceau", { path, radius, tessellation: 8 }, s), frame);
  for (const i of [0, 1, steps - 1, steps])
    rail(
      positions.map((slice) => slice[i]),
      i === 0 || i === steps ? 0.035 : 0.018,
    );
  for (const j of [0, 1, 5, 6]) rail(positions[j], j === 1 ? 0.036 : 0.024);
}

function hullNumber(s: Scene, root: TransformNode) {
  const t = new DynamicTexture(
    "Marquage",
    { width: 512, height: 160 },
    s,
    true,
  );
  const c = t.getContext() as CanvasRenderingContext2D;
  c.fillStyle = "#192432";
  c.font = "900 110px sans-serif";
  c.fillText("AX–01", 14, 105, 450);
  c.fillRect(15, 124, 310, 9);
  for (let k = 0; k < 4; k++) c.fillRect(341 + k * 29, 119, 15, 19);
  t.hasAlpha = true;
  t.update();
  const m = paint(s, "#fafafa", 0, 0.08);
  m.diffuseTexture = t;
  m.useAlphaFromDiffuseTexture = true;
  m.backFaceCulling = false;
  const p = CreatePlane("Immatriculation", { width: 1.04, height: 0.325 }, s);
  p.parent = root;
  p.material = m;
  p.position.set(-3.54, 0.193, -2.84);
  p.rotationQuaternion = Q.RotationAxis(V.Right(), Math.PI / 2 - 0.14).multiply(
    Q.RotationAxis(V.Forward(), Math.PI),
  );
}
