import { CreateBoxVertexData } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinderVertexData } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { docks } from "../flight/missions";
import { portLights, portSkin } from "./portColors";
import type { Pier } from "./piers";
import { ringData } from "./ring";

// Bake local transforms and per-part paint into batches. The distant model
// retains the same major structures, but omits windows and service equipment.
export function silhouette(port: Pier, detail: boolean) {
  const [system] = docks[port];
  const skin = portSkin(system),
    trim = portLights[system];
  const steel = "#506481",
    dark = "#192739",
    white = "#e7f2ff",
    glass = "#0b1832";
  const guidance: VertexData[] = [];
  const hull: VertexData[] = [],
    lights: VertexData[] = [];
  const add = (
    part: VertexData,
    color: string,
    x: number,
    y: number,
    z: number,
    roll = 0,
    pitch = 0,
  ) => {
    const lit = color === trim || color === white;
    const matrix = Matrix.RotationYawPitchRoll(0, pitch, roll);
    matrix.setTranslationFromFloats(x, y, z);
    part.transform(matrix);
    const c = Color3.FromHexString(color);
    if (detail && !lit) c.toLinearSpaceToRef(c);
    const colors: number[] = [];
    for (let i = 0; i < part.positions!.length; i += 3)
      colors.push(c.r, c.g, c.b, 1);
    part.colors = colors;
    (detail && lit ? lights : hull).push(part);
  };
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    roll = 0,
    pitch = 0,
  ) {
    add(CreateBoxVertexData({ width, height, depth }), c, x, y, z, roll, pitch);
  }
  function tank(
    c: string,
    x: number,
    y: number,
    z: number,
    bottom: number,
    top: number,
    height: number,
    vertical = false,
  ) {
    add(
      CreateCylinderVertexData({
        diameterBottom: bottom,
        diameterTop: top,
        height,
        tessellation: detail ? 16 : 8,
      }),
      c,
      x,
      y,
      z,
      0,
      vertical ? 0 : Math.PI / 2,
    );
  }
  function hoop(c: string, z: number, r: number, w: number) {
    add(
      ringData({
        diameter: 2 * r,
        thickness: w,
        tessellation: detail ? 48 : 16,
      }),
      c,
      0,
      0,
      z,
      0,
      Math.PI / 2,
    );
  }
  // A single set of lamps at both ends, plus side repeaters around the spine.
  // Their emissive material can change without touching the permanent livery.
  function runway(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    roll = 0,
  ) {
    const part = CreateBoxVertexData({ width, height, depth });
    const pose = Matrix.RotationZ(roll);
    pose.setTranslationFromFloats(x, y, z);
    guidance.push(part.transform(pose));
  }
  // Shared pressurised spine with two recessed ends.
  tank(dark, 0, 0, 0, 27, 27, 42);
  tank(steel, 0, 0, 0, 32, 32, 22);
  for (const side of [-1, 1]) {
    tank(skin, 0, 0, side * 16, 28, 28, 7);
    tank(trim, 0, 0, side * 12, 29, 29, 1.5);
    if (detail) {
      const z = side * 21;
      tank(steel, 0, 0, z, 24, 24, 1.5);
      tank(glass, 0, 0, z * 1.04, 20, 20, 1);
      hoop(trim, z * 1.07, 10.8, 0.52);
      box(steel, 0, 0, z * 1.1, 16, 9, 1);
      box(dark, 0, 0, z * 1.13, 14, 7, 1);
      for (let j = -3; j <= 3; j++) box(steel, 0, j, z * 1.16, 13, 0.74, 0.45);
      for (const k of [-1, 1]) {
        runway(7 * k, 0, z * 1.16, 0.7, 6, 0.64);
        for (let i = -2; i <= 2; i++) {
          const a = i * 0.34;
          runway(
            9 * Math.sin(a),
            k * 9 * Math.cos(a),
            z * 1.08,
            2.35,
            1,
            0.78,
            -a * k,
          );
        }
        runway(0, k * 16, side * 5.2, 4, 0.7, 8);
      }
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * i) / 12;
        box(
          i % 4 === 0 ? trim : white,
          15 * Math.cos(a),
          15 * Math.sin(a),
          side * 11,
          1,
          2.35,
          0.55,
          a,
        );
      }
    }
    const x = side * 24;
    switch (port) {
      case "haven":
        // Suspended passenger galleries, offset glazing on both faces.
        box(steel, x, 0, 0, 5, 39, 14);
        for (const y of [-16, -5, 6, 17]) {
          box(skin, side * 21, y, 0, 30, 7, 23);
          box(glass, side * 21, y, 0, 30.4, 4.7, 23.4);
          for (const k of [-1, 1]) {
            box(trim, side * 21, y - 2, k * 11.8, 30, 0.52, 0.35);
            if (detail)
              for (let i = 0; i < 17; i++)
                box(
                  i % 5 === 1 ? trim : i % 3 ? white : steel,
                  side * (8 + i * 1.64),
                  y + 0.5,
                  k * 11.8,
                  1.13,
                  1.45,
                  0.3,
                );
          }
        }
        break;
      case "mine":
      case "anvil": {
        const mine = port === "mine";
        box(steel, side * 19, -3, 0, 32, 9, 34);
        for (const z of [-11, 11]) {
          const h = mine ? 23 : 39;
          tank(skin, x, 0, z, mine ? 7 : 16, mine ? 19 : 11, h, true);
          for (const k of [-1, 1]) {
            const d = mine ? 14 + k * 3 : 14 - k * 1.5;
            tank(steel, x, k * h * 0.33, z, d + 2, d + 2, 3, true);
            tank(trim, x, k * h * 0.33, z, d + 2.5, d + 2.5, 1.2, true);
          }
          tank(dark, x, h / 2, z, mine ? 16 : 10, mine ? 16 : 10, 1, true);
          tank(
            trim,
            x,
            h / 2 + 0.55,
            z,
            mine ? 12 : 8,
            mine ? 12 : 8,
            0.35,
            true,
          );
          if (detail)
            for (let i = 0; i < 5; i++)
              box(
                i === 3 ? white : steel,
                x + side * (i - 2) * 1.65,
                0,
                z + Math.sign(z) * 8.5,
                1,
                h * 0.8,
                1,
              );
        }
        if (mine) {
          box(steel, side * 30, -10, 0, 9, 22, 8);
          box(trim, side * 30, -20, 0, 9.3, 2, 8.3);
        } else {
          box(steel, side * 17, 12, 0, 4, 41, 4);
          box(white, side * 17, 32, 0, 4.2, 1.2, 4.2);
        }
        break;
      }
      case "prism":
        for (const k of [-1, 1]) {
          const tilt = -side * k * 0.61;
          box(steel, side * 17, k * 10, 0, 18, 8, 14);
          box(skin, side * 23, k * 18, 0, 8, 31, 10, tilt);
          box(trim, side * 23, k * 18, 0, 3, 32, 10.5, tilt);
          if (detail)
            for (const z of [-6, 6]) {
              box(dark, side * 23, k * 18, z, 6, 23, 2, tilt);
              box(trim, side * 23, k * 18, z, 1.25, 20, 2.5, tilt);
            }
        }
        break;
      case "echo":
        box(steel, side * 20, 0, 0, 28, 7, 36);
        if (detail)
          for (const k of [-1, 1]) {
            box(dark, x, 0, k * 18, 18, 4, 1);
            for (let j = 0; j < 6; j++)
              box(
                j % 3 === 0 ? white : trim,
                side * (17 + j * 2.6),
                0,
                k * 18.6,
                1.8,
                1.3,
                0.5,
              );
          }
        if (side > 0)
          for (const z of [-15, 0, 15]) {
            hoop(skin, z, 30, 4.5);
            hoop(trim, z, 27, 2);
            if (detail) hoop(trim, z, 32.4, 0.45);
          }
        break;
      case "ice":
        box(steel, side * 19, -4, 0, 34, 8, 18);
        if (detail)
          for (const k of [-1, 1]) {
            box(dark, x, -4, k * 9.2, 21, 5, 1);
            for (let j = 0; j < 8; j++)
              box(
                j % 2 ? white : trim,
                side * (16 + j * 2.45),
                -4,
                k * 9.9,
                1,
                3,
                0.7,
                -side * 0.34,
              );
          }
        for (let i = 0; i < 5; i++) {
          const mid = side * (13 + i * 5),
            h = 53 - 6 * i,
            angle = -side * 0.34;
          box(skin, mid, 3, 0, 3.4, h, 12, angle);
          box(trim, mid, 3, 0, 1.05, h, 12.5, angle);
          if (detail)
            for (const z of [-7, 7])
              box(steel, mid, 3, z, 2, h * 0.82, 1.2, angle);
        }
        break;
      case "fjord":
        box(dark, side * 21, -9, 0, 22, 9, 48);
        for (const z of [-20, -7, 7, 20]) {
          box(skin, side * 27, 1, z, 5, 39, 4);
          box(skin, side * 18, 19, z, 21, 4.5, 4, -side * 0.17);
          box(trim, side * 24.4, 3, z, 1.2, 26, 4.3);
          if (detail) {
            box(white, side * 18, 16.5, z, 14, 0.6, 3, -side * 0.17);
            box(steel, side * 21, -14, z, 16, 4, 4);
            box(steel, side * 27, 5, z, 2, 24, 4.4);
            for (const y of [-1, 10, 15])
              box(dark, side * 27, y, z, 5.5, 1.2, 4.8);
          }
        }
        break;
      case "solar":
        box(skin, side * 21, 0, 0, 35, 4, 7);
        for (const k of [-1, 1]) {
          box(skin, x, 12 * k, 0, 28, 21, 3);
          box(glass, x, 12 * k, 0, 26, 19, 3.4);
          for (const z of [-1.85, 1.85]) {
            box(trim, x, 12 * k, z, 1.1, 19, 0.42);
            if (detail) {
              for (let j = -5; j <= 5; j++)
                box(steel, x + 2.2 * j, 12 * k, z, 0.33, 19, 0.34);
              for (let j = -3; j <= 3; j++)
                box(skin, x, 12 * k + j * 2.3, z, 26, 0.32, 0.43);
            }
          }
        }
        break;
      case "dawn":
        box(skin, side * 22, -7, 0, 33, 6, 23);
        box(trim, side * 22, -7, 0, 33.4, 1.5, 23.4);
        for (const z of [-9, 9]) {
          for (let j = 0; j < 7; j++) {
            const a = ((j + 0.5) * Math.PI) / 14;
            box(
              skin,
              side * 33 * Math.cos(a),
              33 * Math.sin(a) - 7,
              z,
              6,
              7.6,
              6,
              side * a,
            );
            box(
              trim,
              side * 29.9 * Math.cos(a),
              29.9 * Math.sin(a) - 7,
              z,
              1,
              7,
              6.2,
              side * a,
            );
          }
          if (detail) {
            box(white, x, -4, z, 14, 0.65, 2);
            for (let j = 0; j < 6; j++) {
              const a = ((j + 1) * Math.PI) / 14;
              const depth = 1.35 * z;
              box(
                dark,
                side * 33 * Math.cos(a),
                33 * Math.sin(a) - 7,
                depth,
                5,
                0.78,
                0.8,
                side * a,
              );
              box(
                white,
                side * 33 * Math.cos(a),
                33 * Math.sin(a) - 7,
                depth,
                2.1,
                0.32,
                1,
                side * a,
              );
            }
          }
        }
        break;
      case "refuge":
        box(dark, side * 19, 0, 0, 25, 37, 29);
        for (let i = 0; i < 6; i++) {
          const y = -15 + i * 6;
          box(skin, x, y, 0, 20, 5, 35, 0, 0.19);
          box(trim, x, y, 0, 21, 0.75, 36, 0, 0.19);
          if (detail)
            for (const z of [-18, 18])
              box(steel, side * 30, y - z * 0.19, z, 3, 4, 2);
        }
        break;
      case "night":
        box(steel, side * 20, -6, 0, 30, 10, 22);
        for (let j = 0; j < 3; j++) {
          const cx = side * (15 + j * 9),
            h = (side === 1 ? [46, 33, 20] : [24, 38, 26])[j];
          box(skin, cx, h / 2 - 15, 0, 8, h, 14);
          box(dark, cx, h / 2 - 15, 0, 5, h + 1, 15);
          const count = detail ? Math.floor(h / 3) : 3;
          for (let i = 0; i < count; i++)
            box(
              i % 5 === 3 ? white : trim,
              cx,
              h - 17 - i * 3,
              0,
              6,
              0.85,
              15.6,
            );
        }
        break;
    }
  }
  return {
    hull: hull[0].merge(hull.slice(1)),
    guidance: guidance.length
      ? guidance[0].merge(guidance.slice(1))
      : undefined,
    lights: lights.length ? lights[0].merge(lights.slice(1)) : undefined,
  };
}
