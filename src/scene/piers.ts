import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { docks, type Port } from "../flight/missions";
import type { Pad } from "../flight/berth";
import { paint, workshop } from "./parts";
import { ringMesh } from "./ring";
import { terminalSigns } from "./terminal";

type Pier = Exclude<Port, "forge" | "outpost">;

// Keep the centre clear for the turntable and camera. Fixed pieces are
// merged per material and constructed only on the first visit to a pier.
function build(s: Scene, port: Pier) {
  const { part, box, tube, finish } = workshop(s, port);
  const [system] = docks[port];
  const trim = paint(
    s,
    {
      khepri: "#24cfff",
      oris: "#ff620d",
      umbra: "#ff2445",
      lyr: "#21ef96",
      solis: "#ff9b08",
      voile: "#b849ff",
    }[system],
    1.43,
  );
  const skin = paint(
    s,
    system === "umbra"
      ? "#653343"
      : system === "oris"
        ? "#b64b27"
        : system === "solis"
          ? "#db9740"
          : "#c5d6df",
  );
  const steel = paint(s, "#354766"),
    dark = paint(s, "#0b1626");
  const glass = paint(s, "#071929"),
    lamp = paint(s, "#edf6ff", 1.6);
  const hoop = (z: number, d: number, width: number, mat: typeof trim) => {
    part(
      ringMesh(port, { diameter: d, thickness: width, tessellation: 48 }, s),
      mat,
      0,
      0,
      z,
    ).rotation.x = Math.PI / 2;
  };
  box(dark, 0, -8, 10, 37, 3, 50);
  for (const side of [-1, 1]) {
    const x = side * 17;
    box(steel, x, -4, 10, 6, 6, 51);
    box(dark, x, -1, 10, 6.3, 0.6, 51);
    box(trim, side * 13.9, -1, 10, 0.16, 0.16, 51);
    // The close camera sees the first two floors of the terminal.
    box(dark, x, 4.6, 19, 5.7, 4, 15.5);
    box(steel, x, 2.6, 19, 6, 0.5, 16);
    if (system === "oris") {
      for (let j = 0; j < 4; j++) {
        const z = 11 + j * 5.4;
        tube(steel, side * 15, -2.6, z, 4.7, 9.6).rotation.x = 0;
        for (let i = 0; i < 3; i++)
          tube(
            i === 1 ? trim : skin,
            side * 15,
            0.85 - i * 2,
            z,
            5,
            0.82,
          ).rotation.x = 0;
        for (const k of [-1, 1])
          box(steel, side * 12.75, -1.6, z + k * 1.7, 0.62, 7.6, 0.75);
      }
    } else if (system === "umbra") {
      for (let i = 0; i < 10; i++) {
        const z = 9 + i * 2.4;
        box(skin, side * 14, -1.5, z, 3, 7.3, 2.27).rotation.x = 0.19;
        for (let j = 0; j < (port === "night" ? 4 : 1); j++)
          box(trim, side * 12.45, 1 - j * 0.6, z, 0.2, 0.21, 1.75);
        box(dark, side * 12.45, -2.4, z, 0.6, 2, 1.5).rotation.x = 0.19;
      }
    } else if (system === "voile") {
      for (let i = 0; i < 7; i++) {
        const z = 9 + i * 3.6;
        box(glass, side * 14, -1.7, z, 2.4, 7.6, 3.52);
        if (port === "echo") {
          for (const d of [1.7, 2.65])
            part(
              ringMesh(
                "Induction",
                { diameter: d, thickness: 0.22, tessellation: 24 },
                s,
              ),
              trim,
              side * 12.6,
              -0.9,
              z,
            ).rotation.z = Math.PI / 2;
        } else {
          for (const k of [-1, 1])
            box(
              trim,
              side * 12.6,
              -1.6,
              z + k * 0.81,
              0.19,
              6,
              0.34,
            ).rotation.x = k * 0.25;
        }
      }
    } else {
      box(glass, x, 0.4, 19, 5.8, 4, 22);
      for (let i = 0; i < 15; i++) {
        const z = 9.2 + i * 1.4;
        if (system === "lyr") {
          box(
            i % 2 === 0 ? skin : trim,
            side * 13.8,
            -0.7,
            z,
            0.8,
            5.2,
            0.55,
          ).rotation.x = port === "ice" ? 0.48 : -0.48;
        } else if (system === "solis") {
          box(skin, side * 13.9, 0, z, 0.6, 4.4, 0.44);
          box(
            trim,
            side * 13.51,
            0,
            z,
            0.18,
            port === "solar" ? 3.8 : 1.1,
            0.29,
          );
        } else {
          box(
            i % 5 === 0 ? dark : i % 3 === 0 ? trim : lamp,
            side * 14.04,
            1.2,
            z,
            0.12,
            1.15,
            1.17,
          );
          box(steel, side * 14, 0.8, z - 0.62, 0.25, 2.9, 0.12);
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const z = i * 4 - 12;
      if (system === "khepri" || system === "solis" || system === "lyr") {
        box(skin, side * 14, -3.95, z, 0.42, 3.5, 3.73);
        box(dark, side * 13.7, -3.9, z, 0.31, 1.9, 2.9);
        box(trim, side * 13.5, -3.6, z, 0.15, 0.18, 1.9);
      }
      box(i % 3 === 0 ? lamp : trim, side * 10, -6.3, z, 0.32, 0.15, 2.6);
    }
    // An orbital passenger terminal, twin rows of stacked skybridges.
    if (port === "haven") {
      for (const z of [-9, 4, 33]) {
        box(skin, x, 4.2, z, 4, 20, 2);
        box(trim, side * 14.85, 5, z, 0.24, 15, 0.54);
        box(skin, side * 12.4, 13, z, 2, 11, 2).rotation.z = side * 1.04;
      }
      for (let i = 0; i < 2; i++) {
        const y = 8 + i * 4;
        box(glass, x, y, 18, 5, 3, 26);
        box(skin, x, y + 1.4, 18, 6, 0.6, 27);
        for (let j = 0; j < 20; j++)
          box(
            j % 4 === 1 ? lamp : trim,
            side * 14.42,
            y,
            6 + j * 1.23,
            0.17,
            0.7,
            1,
          );
      }
    } else if (system === "oris") {
      // Hopper banks at the mines, tall, banded crucibles at the smelter.
      for (const z of [-10, 0, 8, 32]) {
        const mine = port === "mine";
        const h = mine ? 9 : 18;
        tube(skin, x, 4, z, mine ? 3 : 6, h, mine ? 7 : 4).rotation.x = 0;
        for (let j = 0; j < 4; j++) {
          const y = 2 + (j * h) / 5;
          tube(
            j === 2 ? trim : steel,
            x,
            y,
            z,
            mine ? 5 + j : 6.6 - j * 0.32,
            0.54,
          ).rotation.x = 0;
        }
        box(steel, side * 13.6, 4, z, 0.5, h, 1);
        box(trim, side * 13.25, 6, z, 0.2, h / 2, 0.6);
      }
      for (let j = 0; j < 3; j++)
        tube(j === 1 ? trim : steel, x, 7 + j, 19, 0.86, 21);
    } else if (system === "voile") {
      // Prism field projectors and the relay's open induction coils.
      for (const z of [-9, 4, 32]) {
        const tilt = port === "prism" ? 0.48 : 0;
        box(skin, side * 17, 5, z, 2.3, 18, 2.6).rotation.z = side * tilt;
        box(trim, side * 15.7, 4.4, z, 0.28, 16, 2).rotation.z = side * tilt;
        if (tilt)
          box(steel, side * 7, 14.4, z, 1.8, 14, 2).rotation.z = side * 1.29;
      }
    } else if (system === "lyr") {
      // Canted radiator fins or the spaced frames of the shipyard.
      for (let i = 0; i < 9; i++) {
        const z = -10 + i * 5.5;
        if (port === "ice") {
          box(skin, side * 20, 6, z, 3, 20, 3.7).rotation.z = -side * 0.47;
          box(trim, side * 18.45, 6.8, z, 0.2, 19, 0.45).rotation.z =
            -side * 0.47;
        } else if (i % 2 === 0) {
          box(skin, x, 5, z, 3, 20, 2);
          box(steel, side * 12, 14, z, 11, 2, 2).rotation.z = -side * 0.13;
          box(lamp, side * 10, 12.9, z, 6, 0.2, 1.6);
          box(trim, side * 15.4, 6, z, 0.18, 14, 0.31);
        }
      }
    } else if (system === "solis") {
      // Solar vanes unfold away from the pad. Dawn uses a lower gold canopy.
      for (let j = 0; j < 6; j++) {
        const z = j * 8 - 10,
          angle = port === "solar" ? 0.59 : 1.13;
        box(skin, x, 4, z, 1.8, 11, 1.4);
        const panel = box(glass, side * 24, 13, z, 0.8, 19, 7.3);
        panel.rotation.z = -side * angle;
        box(trim, side * 23.45, 13.45, z, 0.25, 19, 0.21).rotation.z =
          panel.rotation.z;
        box(skin, side * 24, 13, z + 3.55, 1, 19, 0.35).rotation.z =
          panel.rotation.z;
      }
      box(trim, x, 8, 10, 2.4, 0.39, 47);
    } else {
      // Armoured shutters at the refuge, asymmetrical towers at Midnight.
      for (let j = 0; j < 8; j++) {
        const z = j * 6 - 10;
        const h = port === "night" ? 11 + ((j * 7 + side * 3 + 8) % 11) : 12;
        box(steel, side * 19, h / 2, z, 6, h, 5.6);
        box(skin, side * 15.6, h / 2, z, 1, h, 3.8).rotation.z = side * 0.1;
        for (let i = 0; i < 4; i++)
          box(trim, side * 14.5, h - 1 - i * 0.73, z, 0.24, 0.29, 3.05);
        if (port === "refuge")
          box(dark, side * 12, 12, z, 10, 2, 5.5).rotation.z = side * 0.28;
      }
    }
  }
  if (port === "echo" || port === "ice" || port === "dawn") {
    for (const z of port === "echo"
      ? [-8, 3, 14, 25, 36]
      : port === "ice"
        ? [5, 32]
        : [33]) {
      hoop(z, 34, 2, skin);
      hoop(z, 31.8, 0.36, trim);
    }
  }
  return finish();
}

export function outerPiers(s: Scene, parent: TransformNode) {
  const root = new TransformNode("Ponts extérieurs", s);
  root.parent = parent;
  const signs = terminalSigns(s, root);
  const piers = new Map<Pier, TransformNode>();
  let current: TransformNode | undefined;
  const pad = workshop(s, "Plateau orbital");
  const steel = paint(s, "#435067"),
    dark = paint(s, "#101827");
  const white = paint(s, "#e7f2ff", 1.5),
    edge = paint(s, "#76eeff", 1.9);
  pad.tube(dark, 0, -1.6, 0, 20, 3).rotation.x = 0;
  pad.tube(steel, 0, -0.17, 0, 18.9, 0.37).rotation.x = 0;
  for (const d of [13, 18.2]) {
    pad.part(
      ringMesh(
        "Ancrage",
        { diameter: d, thickness: 0.16, tessellation: 64 },
        s,
      ),
      edge,
      0,
      0.11,
      0,
    );
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    pad.box(
      i % 4 === 0 ? white : dark,
      7.9 * Math.cos(a),
      0.12,
      7.9 * Math.sin(a),
      1.75,
      0.2,
      0.72,
    ).rotation.y = -a;
  }
  pad.finish().parent = root;
  for (const m of pad.root.getChildMeshes()) m.receiveShadows = true;
  return {
    root,
    identify(port: Pier, t: (s: string) => string) {
      let pier = piers.get(port);
      if (!pier) {
        pier = build(s, port);
        pier.parent = root;
        piers.set(port, pier);
      }
      if (pier !== current) {
        current?.setEnabled(false);
        current = pier;
        current.setEnabled(true);
      }
      signs(port, t);
    },
    update(p: Pad) {
      pad.root.position.set(0, -6.5 + 3.05 * p.lift, 14);
    },
  };
}
