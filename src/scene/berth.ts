import type { Scene } from "@babylonjs/core/scene";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { ringMesh } from "./ring";
import { flare, paint, workshop } from "./parts";
import type { berthPose } from "../flight/berth";

// Keep moving parts separate. All fixed panels, trusses, gallery windows
// and deck markings share one batch per material.
export function khepriBay(s: Scene, parent: TransformNode) {
  const { root, box, tube, part, finish } = workshop(s, "KHEPRI • 01");
  root.parent = parent;
  const iron = paint(s, "#263449"),
    steel = paint(s, "#536982"),
    ceramic = paint(s, "#acbecd"),
    black = paint(s, "#101928"),
    safety = paint(s, "#ff5816"),
    ice = paint(s, "#60e6ff", 2.2),
    white = paint(s, "#d8edff", 1.65),
    amber = paint(s, "#ff8633", 1.9);
  tube(iron, 0, 0, -37, 59, 41);
  // A faceted pressure hull and a rectangular opening in the station nose.
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    box(steel, 28 * Math.cos(a), 28 * Math.sin(a), 21, 3, 11.5, 74).rotation.z =
      a;
  }
  for (const k of [-1, 1]) {
    box(iron, 0, 17 * k, 56, 43, 18, 3);
    box(steel, k * 21, 0, 56, 14, 16, 3);
    for (let i = 0; i < 5; i++) {
      box(i === 2 ? safety : steel, k * (3 + i * 4.4), 17, 58, 4.2, 12, 1);
      box(black, k * (3 + i * 4.4), -16, 58, 4.2, 13, 1);
    }
    box(ice, 0, k * 7.95, 57, 27, 0.16, 0.3);
    box(black, k * 20, 2, 20, 1, 24, 73);
    box(steel, 0, k > 0 ? 14 : -8, 20, 41, 1, 74);
    for (let i = 0; i < 8; i++) {
      const z = -12 + i * 9;
      box(iron, 0, 13, z, 39, 1, 1.4);
      box(white, k * 7, 12.46, z, 7, 0.12, 0.55);
      box(steel, k * 18.6, 2, z, 2, 21, 1.8);
      box(iron, k * 16, 10, z, 1.8, 10, 2).rotation.z = k * 0.78;
      box(ice, k * 15.15, 9.3, z, 1.95, 0.12, 0.9).rotation.z = k * 0.78;
      box(ceramic, k * 19.3, 1.7, z + 4.5, 0.9, 8, 7.6);
      box(black, k * 18.65, 4.4, z + 4.5, 0.8, 2.5, 8);
      for (let j = 0; j < 5; j++)
        box(
          (i + j) % 5 ? ice : amber,
          k * 18.17,
          4.55,
          z + 1.45 + 1.52 * j,
          0.22,
          1,
          1.25,
        );
      box(iron, k * 17, 2.9, z + 4.5, 4.3, 0.5, 8);
      box(amber, k * 14.8, 3, z + 4.5, 0.14, 0.13, 7.7);
      box(steel, k * 16.55, -4.6, z, 5, 6, 3);
      box(safety, k * 13.95, -4.2, z, 0.3, 2.7, 2.4);
      box(white, k * 13.75, -2.35, z, 0.14, 0.24, 1.7);
      box(black, k * 10, -7.45, z, 2, 0.3, 8.55);
      box(ice, k * 9.25, -7.23, z, 0.18, 0.18, 6.5);
      box(ceramic, k * 11.5, -7.39, z, 0.55, 0.25, 4.5);
    }
    for (let i = 0; i < 9; i++) {
      box(amber, k * 4.8, -7.3, 29 + i * 3.2, 1.6, 0.16, 0.35).rotation.y =
        k * 0.57;
      box(black, k * 14.65, 0.4, 43 + i * 1.5, 0.6, 13, 1.25);
      box(i % 3 ? ice : amber, k * 14.26, 0, 43 + i * 1.5, 0.18, 6, 0.25);
    }
    box(iron, k * 12, 2, -15, 13, 20, 3);
    box(safety, k * 8, 2, -13, 2, 19, 1);
    box(white, k * 6.5, 1, -12, 0.22, 18, 0.26);
    for (let j = 0; j < 12; j++)
      box(amber, k * 15, 6 - j * 0.8, -13, 5, 0.15, 0.4);
    for (const z of [-5, 13, 31]) {
      const halo = flare(s, "#70cfff", 9, root, 5);
      halo.position.set(k * 15, 8.7, z);
    }
  }
  box(black, 0, 2, -16, 40, 24, 1.8);
  const tex = new DynamicTexture("01", { width: 512, height: 512 }, s, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#0a1726";
  ctx.fillRect(0, 0, 512, 512);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff9144";
  ctx.font = "bold 50px sans-serif";
  ctx.fillText("K H E P R I", 256, 98);
  ctx.fillStyle = "#c1e9fc";
  ctx.font = "900 320px sans-serif";
  ctx.fillText("01", 256, 374);
  for (let j = 0; j < 16; j++) ctx.fillRect(55 + j * 25, 425, 14, 14);
  tex.update();
  const sign = CreatePlane("01", { size: 11 }, s);
  sign.rotation.y = Math.PI;
  sign.position.set(0, 5, -14.9);
  sign.parent = root;
  const mark = paint(s, "#ffffff");
  mark.disableLighting = true;
  mark.emissiveTexture = tex;
  sign.material = mark;
  finish();

  const doors = [-1, 1].map((k) => {
    const d = workshop(s, "Sas");
    d.box(iron, 0, 0, 0, 14, 16, 1);
    for (let i = 0; i < 6; i++) {
      d.box(steel, 0, 6.55 - 2.62 * i, 0.62, 13.6, 2.36, 0.42);
      d.box(black, 0, 6.55 - 2.62 * i, 0.88, 6, 0.24, 0.15);
    }
    d.box(safety, -6 * k, 0, 1, 1.7, 16, 0.38);
    d.box(amber, -6 * k, 0, 1.26, 0.22, 14, 0.24);
    const leaf = d.finish();
    leaf.parent = root;
    return leaf;
  });
  const pad = workshop(s, "Ascenseur");
  pad.tube(iron, 0, -2, 0, 21, 4).rotation.x = 0;
  pad.tube(steel, 0, -0.3, 0, 20, 0.6).rotation.x = 0;
  for (const r of [7.7, 9.6])
    pad.part(
      ringMesh(
        "Piste",
        { diameter: r * 2, thickness: 0.17, tessellation: 72 },
        s,
      ),
      r > 8 ? ice : amber,
      0,
      0.09,
      0,
    );
  for (let j = 0; j < 32; j++) {
    const a = (j * Math.PI) / 16;
    pad.box(
      j % 4 === 0 ? white : black,
      8.7 * Math.cos(a),
      0.1,
      8.7 * Math.sin(a),
      1.35,
      0.16,
      0.52,
    ).rotation.y = -a;
  }
  const lift = pad.finish();
  lift.parent = root;
  for (const m of lift.getChildMeshes()) m.receiveShadows = true;
  return {
    root,
    update(p: ReturnType<typeof berthPose>) {
      doors.forEach((d, i) =>
        d.position.set((2 * i - 1) * (7 + 14.4 * p.open), 0, 55),
      );
      lift.position.set(0, -6.9 + 3.45 * p.lift, 14);
    },
  };
}
