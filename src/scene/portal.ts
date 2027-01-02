import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import {
  apertureRadius,
  stars,
  gateIntersection,
  type Site,
  type System,
} from "../flight/atlas";
import type { ShipState } from "../flight/model";
import { paint } from "./parts";
import { finishSurface } from "./surfaces";
import { stationDetail } from "./stations";

// Annular sectors in the same local XY plane as the crossing test. Both
// faces carry the same markings. Keep even the chords outside the opening.
export function portalData(to: System, close: boolean) {
  const hull = batch(),
    lights = batch();
  const sector = (
    lit: boolean,
    hex: string,
    start: number,
    end: number,
    inner: number,
    outer: number,
    z: number,
    depth: number,
    steps = 1,
  ) => {
    const data = lit && close ? lights : hull;
    const color = Color3.FromHexString(hex);
    if (close && !lit) color.toLinearSpaceToRef(color);
    const step = (end - start) / steps;
    const r = Math.max(inner, apertureRadius / Math.cos(step / 2));
    const at = (a: number, radius: number, side: number) => [
      Math.cos(a) * radius,
      Math.sin(a) * radius,
      z + (side * depth) / 2,
    ];
    for (let i = 0; i < steps; i++) {
      const a = start + i * step,
        b = a + step;
      const lo = at(a, r, -1),
        hi = at(a, outer, -1),
        nextLo = at(b, r, -1),
        nextHi = at(b, outer, -1);
      const back = at(a, r, 1),
        top = at(a, outer, 1),
        nextBack = at(b, r, 1),
        nextTop = at(b, outer, 1);
      data.quad(color, lo, hi, nextHi, nextLo);
      data.quad(color, back, nextBack, nextTop, top);
      data.quad(color, lo, nextLo, nextBack, back);
      data.quad(color, hi, top, nextTop, nextHi);
      if (i === 0) data.quad(color, lo, back, top, hi);
      if (i === steps - 1) data.quad(color, nextLo, nextHi, nextTop, nextBack);
    }
  };
  const turn = Math.PI * 2,
    trim = stars[to].color;
  const blocks = close ? 48 : 24;
  sector(false, "#1c2c43", 0, turn, 80, 94, 0, 12, blocks);
  sector(
    true,
    "#83faff",
    0,
    turn,
    apertureRadius,
    close ? 80.2 : 84,
    0,
    close ? 14 : 15,
    blocks * 2,
  );
  for (let i = 0; i < blocks; i++) {
    const a = (turn * i) / blocks;
    const piece = (
      light: boolean,
      c: string,
      span: number,
      r: number,
      end: number,
      depth: number,
      offset = 0,
      z = 0,
    ) =>
      sector(light, c, a + offset - span, a + offset + span, r, end, z, depth);
    if (close) {
      piece(false, i % 3 ? "#415573" : "#8b9bb1", 0.058, 83, 96, 17);
      piece(true, "#d9fcff", 0.021, 80.4, 83.5, 18);
      piece(false, "#172538", 0.036, 86, 94, 18);
      piece(true, trim, 0.026, 90, 91, 18.6);
    }
    if (i % (blocks / 8)) continue;
    // Eight armoured spines. White tips mark the inside, coloured strips
    // along the outer fins identify the destination in either direction.
    piece(false, "#273953", 0.099, 84, 112, 28);
    piece(false, "#aabed1", 0.053, 88, 122, 36);
    piece(true, trim, 0.035, 97, 120, 37);
    if (!close) continue;
    piece(false, "#14233c", 0.044, 99, 116, 38);
    for (const side of [-1, 1]) {
      piece(true, trim, 0.01, 100, 115, 39, 0.024 * side);
      piece(false, "#63748a", 0.024, 86, 106, 21, 0.137 * side);
      piece(true, "#61eaff", 0.012, 87, 98, 22, 0.137 * side);
      piece(true, "#efffff", 0.028, 82, 94, 1, 0, 18.5 * side);
    }
  }
  return { hull: hull.finish(), lights: close ? lights.finish() : undefined };
}

function batch() {
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  return {
    quad(color: Color3, a: number[], b: number[], c: number[], d: number[]) {
      const n = positions.length / 3;
      positions.push(...a, ...b, ...c, ...d);
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
      for (let i = 0; i < 4; i++) colors.push(color.r, color.g, color.b, 1);
    },
    finish() {
      const data = new VertexData();
      data.positions = positions;
      data.indices = indices;
      data.colors = colors;
      data.normals = [];
      VertexData.ComputeNormals(positions, indices, data.normals);
      return data;
    },
  };
}

export function portalFrame(scene: Scene, parent: TransformNode, to: System) {
  const make = (data: VertexData) => {
    const mesh = new Mesh("Seuil · " + to, scene);
    data.applyToMesh(mesh);
    mesh.parent = parent;
    mesh.isPickable = false;
    return mesh;
  };
  const far = make(portalData(to, false).hull);
  far.material = paint(scene, "#ffffff", 0.52, 0);
  let near: Mesh[] | undefined;
  let detailed = false;
  return (range2: number, eco: boolean) => {
    const next = stationDetail(range2, eco, detailed);
    if (next === detailed) return;
    if (!near) {
      const data = portalData(to, true);
      const hull = make(data.hull),
        lit = make(data.lights!);
      const metal = paint(scene, "#ffffff");
      finishSurface(hull, metal, "Portail");
      metal.dispose();
      const lamp = paint(scene, "#ffffff", 1, 0);
      lamp.disableLighting = true;
      lit.material = lamp;
      near = [hull, lit];
    }
    detailed = next;
    far.setEnabled(!next);
    for (const mesh of near) mesh.setEnabled(next);
  };
}

// Time to the actual plane keeps a grazing approach from lighting up a
// gate the pilot will miss. The opening itself never changes size.
export function approachGlow(s: ShipState, gate: Site, range2: number) {
  if (!gate.to || gate.worm || range2 > 1800 ** 2 || s.speed <= 500) return 0;
  const hit = gateIntersection(gate, s.pos, s.vel);
  if (!hit || hit.margin < 0) return 0;
  return Math.max(0, 1 - hit.along / 0.78);
}
