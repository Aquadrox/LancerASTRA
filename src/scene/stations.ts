import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { approachLight } from "../flight/berth";
import { docks, portName } from "../flight/missions";
import type { ShipState } from "../flight/model";
import { sites } from "../flight/atlas";
import { finishSurface } from "./surfaces";
import { flare, paint } from "./parts";
import { silhouette } from "./silhouette";
import type { Pier } from "./piers";

// Two navigation lights at the outer edges, clear of the central reticle.
// The asymmetrical buildings have different roof elevations.
const beacons: Record<Pier, [number, number, number, number?]> = {
  haven: [36, 17, 0],
  mine: [24, 12, 11],
  anvil: [17, 33, 0],
  prism: [31, 31, 0],
  echo: [32, 0, 0],
  ice: [21, 28, 0],
  fjord: [27, 21, 0],
  solar: [38, 22, 0],
  dawn: [38, -7, 0],
  refuge: [34, 15, 0],
  night: [15, 32, 0, 10],
};
const colors = {
  approach: Color3.FromHexString("#60ceff"),
  brake: Color3.FromHexString("#ff7919"),
  ready: Color3.FromHexString("#42ff9a"),
  idle: Color3.FromHexString("#cedfff"),
};
export function stationDetail(
  distanceSquared: number,
  eco: boolean,
  wasNear: boolean,
) {
  const range = eco ? 650 : 1100;
  return distanceSquared < (range + (wasNear ? 120 : 0)) ** 2;
}
export function stationExterior(
  scene: Scene,
  parent: TransformNode,
  port: Pier,
) {
  const [system, index] = docks[port],
    site = sites[system][index];
  const name = portName(port);
  const make = (data: VertexData) => {
    const mesh = new Mesh(name, scene);
    data.applyToMesh(mesh);
    mesh.isPickable = false;
    mesh.parent = parent;
    mesh.position.copyFrom(site.pos);
    mesh.rotation.set(-0.18, 0.43, 0);
    return mesh;
  };
  const far = make(silhouette(port, false).hull);
  far.material = paint(scene, "#ffffff", 0.26, 0.07);
  const close = () => {
    const { hull, lights, guidance } = silhouette(port, true);
    const body = make(hull);
    const material = paint(scene, "#ffffff");
    finishSurface(body, material, name);
    material.dispose();
    const strip = make(lights!);
    const lit = paint(scene, "#ffffff", 1, 0);
    lit.disableLighting = true;
    strip.material = lit;
    const markers = make(guidance!);
    const signal = paint(scene, "#ffffff", 1, 0);
    signal.disableLighting = true;
    markers.material = signal;
    const [x, y, z, leftY = y] = beacons[port];
    const lamps = [-1, 1].map((side) => {
      const lamp = flare(scene, "#ffffff", 17, body);
      lamp.position.set(side * x, side < 0 ? leftY : y, side * z);
      return { lamp, material: lamp.material as ReturnType<typeof paint> };
    });
    return { body, strip, lamps, markers, signal };
  };
  let near: ReturnType<typeof close> | undefined,
    detailed = false;
  return (s: ShipState, eye: V, eco: boolean) => {
    const range2 = V.DistanceSquared(eye, site.pos);
    const next = stationDetail(range2, eco, detailed);
    if (next !== detailed) {
      detailed = next;
      if (next) near ??= close();
      far.setEnabled(!next);
      near!.body.setEnabled(next);
      near!.strip.setEnabled(next);
      near!.markers.setEnabled(next);
    }
    if (!detailed || !near) return;
    const light =
      s.nav?.index === index && s.nav.system === system
        ? approachLight(s)
        : undefined;
    const color = colors[light ?? "idle"];
    const gain =
      light === "brake" ? 1.4 + 0.5 * Math.sin(s.time * 6) : light ? 1.55 : 0.9;
    color.scaleToRef(gain * 0.84, near.signal.emissiveColor);
    for (const { lamp, material } of near.lamps) {
      color.scaleToRef(gain, material.emissiveColor);
      lamp.scaling.setAll(light ? 1.4 : 0.75);
    }
  };
}
