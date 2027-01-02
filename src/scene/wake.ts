import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import {
  Vector3 as V,
  type Quaternion,
} from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { paint } from "./parts";
import type { ShipState } from "../flight/model";

// A single dynamic mesh. Each strip samples the actual nozzle path in world space.
// Age by simulation time so a slow frame or pause never stretches the wake.
const count = 18;
const lifetime = 0.28;
export function wake(scene: Scene, hostile = false) {
  const mesh = new Mesh("Sillage ionique", scene);
  const material = paint(scene, "#ffffff", 0);
  material.disableLighting = true;
  if (hostile) material.emissiveColor.set(1, 0.45, 0.24);
  else material.emissiveColor.set(0.36, 0.79, 1);
  material.alphaMode = 1;
  material.disableDepthWrite = true;
  material.backFaceCulling = false;
  mesh.material = material;
  mesh.isPickable = false;
  mesh.hasVertexAlpha = true;
  mesh.alwaysSelectAsActiveMesh = true;
  const positions = new Float32Array(count * 3 * 3 * 3);
  const colors = new Float32Array(count * 3 * 3 * 4);
  const indices: number[] = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < count; i++) {
      const n = (j * count + i) * 3;
      for (let k = 0; k < 3; k++) {
        colors.set(
          [
            hostile ? 1 : 0.24 + (0.56 * i) / count,
            0.62 + (0.32 * i) / count,
            1,
            k === 1 ? 0.92 : 0,
          ],
          (n + k) * 4,
        );
        const v = n + k;
        if (i && k < 2) indices.push(v - 3, v - 2, v, v, v - 2, v + 1);
      }
    }
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.indices = indices;
  data.applyToMesh(mesh, true);
  const history = Array.from({ length: 3 }, () =>
    Array.from({ length: count }, () => V.Zero()),
  );
  const across = V.Zero();
  let last = -1,
    previous: ShipState | undefined;
  const center = V.Zero(),
    width = V.Zero(),
    trail = V.Zero(),
    sight = V.Zero();
  return (
    ship: ShipState,
    pos: V,
    q: Quaternion,
    depth: number,
    offsets: number[],
    active: boolean,
  ) => {
    mesh.setEnabled(active);
    if (!active) {
      last = -1;
      return;
    }
    const dt = ship.time - last;
    const reset = previous !== ship || last < 0 || dt > lifetime || dt < 0;
    previous = ship;
    last = ship.time;
    const advance = reset ? count : Math.min(count, Math.round(dt * 60));
    const axis = V.Right().applyRotationQuaternion(q);
    const nozzle = new V(0, 0, depth)
      .applyRotationQuaternion(q)
      .addInPlace(pos);
    for (let j = 0; j < 3; j++) {
      const path = history[j];
      if (j >= offsets.length) {
        positions.fill(0, j * count * 9, (j + 1) * count * 9);
        continue;
      }
      axis.scaleToRef(offsets[j], center);
      center.addInPlace(nozzle);
      if (advance) {
        for (let i = 0; i < count - advance; i++)
          path[i].copyFrom(path[i + advance]);
        const start = reset ? center : path[count - 1];
        for (let i = 0; i < advance; i++)
          V.LerpToRef(
            start,
            center,
            (i + 1) / advance,
            path[count - advance + i],
          );
      }
      path[count - 1].copyFrom(center);
      for (let i = 0; i < count; i++) {
        const point = path[i];
        path[Math.min(i + 1, count - 1)].subtractToRef(
          path[Math.max(0, i - 1)],
          trail,
        );
        scene.activeCamera!.position.subtractToRef(point, sight);
        V.CrossToRef(trail, sight, across);
        const t = Math.max(0, 1 - (count - 1 - i) / (60 * lifetime));
        across.normalize().scaleToRef(t * 0.62, width);
        const b = (j * count + i) * 9;
        for (let k = -1; k <= 1; k++) {
          const index = b + 3 * (k + 1);
          positions[index] = point.x + k * width.x;
          positions[index + 1] = point.y + k * width.y;
          positions[index + 2] = point.z + k * width.z;
        }
      }
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions, false);
  };
}
