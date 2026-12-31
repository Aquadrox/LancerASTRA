import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { type TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { paint, flare } from "./parts";
import type { workshop } from "./parts";
import { random } from "../flight/random";

// Station signs and lit observation galleries, batched into the station meshes.
export function dockLights(
  root: TransformNode,
  box: ReturnType<typeof workshop>["box"],
  nacre: boolean,
) {
  const s = root.getScene(),
    dir = nacre ? -1 : 1,
    rand = random(nacre ? 981 : 799);
  const metal = paint(s, "#152335"),
    white = paint(s, "#a6c4df"),
    warm = paint(s, "#ffa15e", 1.82),
    lamp = paint(s, "#7aedff", 1.88);
  const radius = nacre ? 85 : 86,
    z = nacre ? 3 : 15;
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    if (nacre && Math.abs(Math.sin((a - 0.24) * 2)) < 0.5) continue;
    const panel = (
      m: typeof metal,
      r: number,
      offset: number,
      w: number,
      h: number,
      d: number,
      depth: number,
    ) => {
      box(
        m,
        r * Math.cos(a) - offset * Math.sin(a),
        r * Math.sin(a) + offset * Math.cos(a),
        depth,
        w,
        h,
        d,
      ).rotation.z = a;
    };
    panel(metal, radius, 0, 6.6, 8.2, 2, z);
    for (let j = 0; j < 4; j++) {
      panel(
        rand() > 0.36 ? lamp : warm,
        radius + 1.4,
        j * 1.83 - 2.7,
        0.58,
        1.26,
        0.3,
        z + dir * 1.2,
      );
      if (rand() > 0.3)
        panel(
          rand() > 0.49 ? lamp : warm,
          radius - 0.32,
          j * 1.83 - 2.7,
          0.47,
          1.28,
          0.3,
          z + dir * 1.2,
        );
    }
    panel(i % 4 ? white : warm, radius - 2.3, 0, 0.5, 7.8, 0.5, z + dir * 1.3);
  }
  const depth = nacre ? -97 : 59;
  for (const k of [-1, 1]) {
    const beacon = flare(s, nacre ? "#ff7b32" : "#32b9ff", 23, root, 5);
    beacon.position.set(k * 14, 0, depth + dir * 1.2);
    box(lamp, 14 * k, 0, depth, 0.33, 9, 1);
    box(metal, 16 * k, 0, depth, 2, 12, 1);
    for (let j = 0; j < 8; j++)
      box(
        j % 3 === 0 ? warm : lamp,
        k * 16,
        5.25 - 1.5 * j,
        depth + dir * 0.6,
        1.4,
        0.62,
        0.3,
      );
  }
  const tex = new DynamicTexture(
    "Marquage du sas",
    { width: 1024, height: 128 },
    s,
    true,
  );
  const c = tex.getContext() as CanvasRenderingContext2D;
  c.fillStyle = "#091422";
  c.fillRect(0, 0, 1024, 128);
  c.fillStyle = nacre ? "#ff9348" : "#55dcff";
  c.fillRect(0, 0, 198, 128);
  c.font = "900 96px sans-serif";
  c.fillStyle = "#081528";
  c.fillText(nacre ? "02" : "01", 40, 101);
  c.fillStyle = "#edfcff";
  c.fillText(nacre ? "N A C R E" : "K H E P R I", 244, 101, 608);
  c.fillStyle = nacre ? "#ff9348" : "#55dcff";
  for (let j = 0; j < 4; j++) c.fillRect(881 + j * 34, 16, 16, 96);
  tex.update();
  const m = paint(s, "#ffffff");
  m.disableLighting = true;
  m.emissiveTexture = tex;
  const plate = CreatePlane("Quai", { width: 26, height: 3.25 }, s);
  plate.parent = root;
  plate.position.set(0, 10, depth + dir * 0.82);
  plate.rotation.y = nacre ? 0 : Math.PI;
  plate.material = m;
  box(metal, 0, 10, depth, 27, 4.4, 1.5);
}
