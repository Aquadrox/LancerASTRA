import { orbitalTraffic } from "./traffic";
import { surveySite } from "./echo";
import { trafficLights } from "./lane";
import { dockLights } from "./docks";
import { heading } from "./heading";
import { alongArc } from "../flight/escortRoutes";
import { squadron } from "./escort";
import type { ShipState } from "../flight/model";
import { routePosition } from "../flight/convoy";
import { cormoran } from "./cormoran";
import { ringMesh } from "./ring";
import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { paint, flare, workshop } from "./parts";
import { refinery, wreck } from "../flight/freight";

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
      ringMesh(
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
  dockLights(root, box, true);
  finish();
  // Optical guides leave the centre of the route open for manual flight.
  const lane = workshop(scene, "Feux d'alignement");
  lane.root.parent = network;
  for (let z = 150; z < 1870; z += 230)
    for (const k of [-1, 1]) {
      const x = k * 84;
      lane.box(steel, x, -32, z, 4, 6, 17);
      lane.box(basalt, x, -30, z, 7, 3, 14);
      lane.box(basalt, x, -33, z, 2, 10, 8);
      for (const k of [-1, 1]) {
        lane.box(pearl, x, -33, z + 7 * k, 6, 5, 1.2);
        lane.box(cyan, x, -32, z + 8 * k, 3, 0.8, 0.6);
        lane.box(steel, x, -23, z + k * 5, 1, 6, 1);
        lane.box(cyan, x, -20, z + k * 5, 1.1, 1, 1.1);
      }
      lane.box(cyan, x, -27, z, 3, 1, 13);
      lane.box(amber, x, -32, z, 7, 0.8, 14);
      const beacon = flare(scene, "#49daff", 30, network);
      beacon.position.set(x, -26, z);
    }
  lane.finish();
  const lights = trafficLights(scene, network);
  const civilians = orbitalTraffic(scene, network);
  network.setEnabled(false);
  const salvage = workshop(scene, "Aurore");
  salvage.root.parent = network;
  salvage.root.position.copyFrom(wreck.pos);
  salvage.root.rotation.set(0.44, -0.68, 0.46);
  const violet = paint(scene, "#bc71ff", 2.5);
  for (const k of [-1, 1]) {
    salvage.box(basalt, 0, 0, k * 18, 16, 11, 22).rotation.y = k * 0.15;
    for (let i = 0; i < 5; i++) {
      salvage.box(steel, k * 7, 4, k * (10 + i * 4), 5, 7, 3).rotation.x =
        i * 0.26;
      salvage.box(copper, 0, 5, k * (10 + i * 4), 15, 1, 1);
      salvage.box(
        basalt,
        i * 3 - 6,
        1,
        k * (7 - i * 0.59),
        1,
        3,
        7,
      ).rotation.y = i * 0.18;
    }
    salvage.tube(steel, 0, 0, k * 28, 12, 9);
    salvage.tube(basalt, 0, 0, k * 33, 9, 3);
    salvage.box(violet, 0, 5.6, k * 19, 13, 1, 1);
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39,
      r = 18 + (i % 7) * 3;
    salvage
      .box(
        i % 3 ? steel : copper,
        Math.cos(a) * r,
        Math.sin(a) * r * 0.6,
        i * 2 - 24,
        1 + (i % 3),
        0.9,
        1 + (i % 4),
      )
      .rotation.set(i, a, i * 0.2);
  }
  salvage.finish();
  const pulse = flare(scene, "#b155ff", 82, salvage.root);
  let beacon: ReturnType<typeof surveySite> | undefined;
  let archive: ReturnType<typeof surveySite> | undefined;
  let squad: ReturnType<typeof squadron> | undefined;
  let ally: ReturnType<typeof cormoran> | undefined;
  return {
    root: network,
    update(ship: ShipState) {
      lights(ship);
      civilians(ship);
      const time = ship.time,
        done = ship.freight?.salvaged,
        job = ship.courier;
      const echo = ship.freight?.echo;
      if (echo) {
        const site =
          echo === "cache"
            ? (archive ??= surveySite(scene, true))
            : (beacon ??= surveySite(scene, false));
        site.root.parent = network;
        site.update(echo, time);
      }
      beacon?.root.setEnabled(!!echo && echo !== "cache");
      archive?.root.setEnabled(echo === "cache");
      if (job?.escort) {
        if (!squad) {
          squad = squadron(scene);
          squad.root.parent = network;
        }
        squad.update(ship, job);
      }
      squad?.root.setEnabled(!!job?.escort);
      if (job) {
        if (!ally) {
          ally = cormoran(scene);
          ally.root.parent = network;
          const beacon = flare(scene, "#54ffbb", 3, ally.root);
          beacon.position.y = 2.3;
        }
        ally.root.position.copyFrom(routePosition(job));
        const dir = job.from === "nacre" ? -1 : 1;
        if (job.escort?.route === "aurore")
          ally.root.rotationQuaternion = heading(
            alongArc(ally.root.position.z, dir),
          );
        else {
          ally.root.rotationQuaternion = null;
          ally.root.rotation.y = dir < 0 ? Math.PI : 0;
        }
        ally.jets.scaling.z = job.paused ? 0.6 : 4.7;
      }
      ally?.root.setEnabled(!!job);
      pulse.setEnabled(!done);
      pulse.scaling.setAll(1 + 0.36 * Math.sin(4 * time));
      salvage.root.rotation.z = 0.46 + time * 0.025;
    },
  };
}
