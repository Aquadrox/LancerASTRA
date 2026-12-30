import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { paint, flare, workshop } from "./parts";
import { refinery } from "../flight/freight";

export function commerce(scene: Scene) {
  const network = new TransformNode("Liaison Khepri — Nacre", scene);
  const { root, part, tube, box, finish } = workshop(scene, "Nacre");
  const basalt = paint(scene, "#213349"),
    steel = paint(scene, "#576e84"),
    pearl = paint(scene, "#c9d4db"),
    copper = paint(scene, "#c45629"),
    cyan = paint(scene, "#5bf8ff", 1.65),
    amber = paint(scene, "#ff9732", 1.8);
  const ring = (
    radius: number,
    thickness: number,
    z: number,
    mat: typeof cyan,
  ) => {
    part(
      CreateTorus(
        "Couronne",
        { diameter: 2 * radius, thickness, tessellation: 96 },
        scene,
      ),
      mat,
      0,
      0,
      z,
    ).rotation.x = Math.PI / 2;
  };
  root.parent = network;
  root.position.copyFrom(refinery.pos);
  tube(basalt, 0, 0, 0, 83, 147, 68);
  for (const [z, d] of [
    [-71, 76],
    [-62, 85],
    [-32, 94],
    [18, 87],
    [57, 76],
  ]) {
    tube(steel, 0, 0, z, d, 5);
    ring(d / 2, 1.3, z - 2, amber);
  }
  tube(pearl, 0, 0, -80, 64, 16, 76);
  tube(basalt, 0, 0, -89, 52, 5);
  ring(24, 2.4, -92, cyan);
  ring(17, 0.8, -92, cyan);
  box(steel, 0, 0, -92, 25, 11, 2);
  box(basalt, 0, 0, -94, 22, 9, 2);
  box(amber, 0, 5, -95, 22, 0.55, 1);
  for (const k of [-1, 1]) box(cyan, k * 11, 0, -95, 1, 9, 1);
  // Recessed docking doors and work lights around the central cargo lock.
  for (let i = 0; i < 32; i++) {
    const a = (2 * Math.PI * i) / 32;
    const radial = (
      r: number,
      w: number,
      h: number,
      m: typeof steel,
      z: number,
    ) => {
      box(m, r * Math.cos(a), r * Math.sin(a), z, w, h, 0.7).rotation.z = a;
    };
    radial(29, 6, 4, i % 4 === 0 ? copper : steel, -87);
    radial(21, 3.8, 3.4, steel, -92);
    radial(20, 1.1, 2.4, i % 4 === 0 ? amber : basalt, -92.6);
    if (i % 2 === 0) radial(15, 1, 1.8, pearl, -92);
  }
  for (const k of [-1, 1]) {
    box(steel, k * 5.25, 0, -95, 10, 8, 1);
    for (let n = 0; n < 6; n++)
      box(basalt, k * 5.25, n * 1.25 - 3.1, -95.6, 9.8, 0.26, 0.4);
    box(amber, k * 1.5, 0, -96, 0.4, 6, 0.45);
  }
  // Four radial processing units and pairs of pressurised storage tanks.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.24;
    function panel(
      m: typeof steel,
      r: number,
      w: number,
      h: number,
      d: number,
      z: number,
      offset = 0,
    ) {
      const x = Math.cos(a) * r - Math.sin(a) * offset,
        y = Math.sin(a) * r + Math.cos(a) * offset;
      box(m, x, y, z, w, h, d).rotation.z = a;
    }
    panel(steel, 74, 90, 25, 25, 0);
    panel(pearl, 68, 67, 13, 16, -19);
    panel(amber, 70, 53, 1, 2, -28);
    panel(basalt, 107, 39, 57, 51, 7);
    for (const sign of [-1, 1]) {
      const x = 103 * Math.cos(a) - sign * 17 * Math.sin(a),
        y = 103 * Math.sin(a) + sign * 17 * Math.cos(a);
      tube(pearl, x, y, 0, 28, 111);
      for (const z of [-54, -43, -8, 38, 53])
        tube(z === -43 ? copper : steel, x, y, z, 30, 6);
      tube(basalt, x, y, -59, 22, 5, 26);
      tube(steel, x, y, -62, 19, 1);
      tube(basalt, x, y, -63, 16, 1);
      tube(amber, x, y, -64, 10, 1);
      tube(steel, x, y, -65, 8, 1);
      for (let j = 0; j < 12; j++) {
        const angle = (j * Math.PI) / 6;
        box(
          j % 3 === 0 ? cyan : pearl,
          x + 9 * Math.cos(angle),
          y + 9 * Math.sin(angle),
          -64,
          1.5,
          2.6,
          1,
        ).rotation.z = angle;
      }
      panel(copper, 114, 11, 9, 97, 5, sign * 32);
      for (let j = 0; j < 4; j++)
        panel(cyan, 114, 6, 0.86, 1, -44, sign * (29 + j * 1.9));
    }
  }
  ring(86, 8, 22, basalt);
  ring(87, 2, 17, amber);
  ring(133, 3, 11, steel);
  ring(134, 1.2, 9, cyan);
  for (let j = 0; j < 72; j++) {
    const a = (j * Math.PI) / 36 + 0.24;
    if (j % 18 > 3 && j % 18 < 15) {
      const panel = (
        m: typeof steel,
        r: number,
        w: number,
        h: number,
        d: number,
        z: number,
      ) => {
        box(m, r * Math.cos(a), r * Math.sin(a), z, w, h, d).rotation.z = a;
      };
      panel(j % 4 === 0 ? copper : pearl, 86, 13, 7, 17, 18);
      panel(steel, 84, 9, 6, 3, 8);
      panel(amber, 84, 1, 4, 1, 6);
      if (j % 3 === 0) panel(basalt, 110, 48, 3, 4, 13);
    }
    const l = box(
      j % 6 ? pearl : copper,
      39 * Math.cos(a),
      39 * Math.sin(a),
      -63,
      7,
      2.9,
      19,
    );
    l.rotation.z = a;
  }
  finish();
  // Optical guides leave the centre of the route open for manual flight.
  const lane = workshop(scene, "Feux d'alignement");
  lane.root.parent = network;
  for (let z = 150; z < 1870; z += 230)
    for (const k of [-1, 1]) {
      const x = k * 84;
      lane.box(steel, x, -32, z, 6, 8, 17);
      lane.box(cyan, x, -27, z, 6, 2, 19);
      lane.box(amber, x, -32, z, 7, 2, 19);
      const beacon = flare(scene, "#49daff", 30, network);
      beacon.position.set(x, -26, z);
    }
  lane.finish();
  network.setEnabled(false);
  return network;
}
