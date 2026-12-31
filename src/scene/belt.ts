import {
  Matrix,
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { onLane, random, rocks } from "../flight/model";

export type Batch = Pick<
  Mesh,
  | "thinInstanceSetBuffer"
  | "thinInstanceCount"
  | "thinInstancePartialBufferUpdate"
  | "setEnabled"
>;
export function beltUpdate(
  batches: Batch[],
  setRelief: (eco: boolean) => void,
) {
  const rand = random(678);
  let source = rocks;
  const compose = (list: typeof rocks) =>
    list.map(({ pos, radius }) => ({
      pos,
      radius,
      hiddenInSector: list === rocks && onLane(pos, radius),
      matrix: Matrix.Compose(
        new V(radius, radius, radius),
        Q.RotationYawPitchRoll(rand() * 6, rand() * 6, rand() * 6),
        pos,
      ),
    }));
  let bodies = compose(rocks);
  const buffers = batches.map(() => new Float32Array(0));
  // A slot still contains its matrix if the visible prefix shrinks, even
  // across a frame with no visible instances. Invalidate on sector change.
  const slots = batches.map(() => [] as number[]);
  const first = new Int32Array(batches.length);
  const last = new Int32Array(batches.length);
  const counts = new Uint32Array(batches.length);
  let look = V.Zero(),
    lastCone = 0;
  let previous = new V(1e6),
    lastQuality = "";
  let sector = false;
  function update(
    pos: V,
    quality: string,
    commercial: boolean,
    forward: V,
    cone: number,
    list: typeof rocks,
  ) {
    if (list !== source) {
      source = list;
      for (const ids of slots) ids.length = 0;
      bodies = compose(list);
      lastQuality = "";
    }
    if (
      V.DistanceSquared(previous, pos) < 60 ** 2 &&
      V.Dot(look, forward) > 0.985 &&
      Math.abs(lastCone - cone) < 0.06 &&
      lastQuality === quality &&
      sector === commercial
    )
      return;
    sector = commercial;
    previous.copyFrom(pos);
    look.copyFrom(forward);
    lastCone = cone;
    lastQuality = quality;
    setRelief(quality === "Éco");
    first.fill(-1);
    counts.fill(0);
    const edge = Math.cos(cone + 0.27);
    const origin = V.Dot(pos, forward);
    bodies.forEach(({ pos: center, radius, hiddenInSector, matrix }, i) => {
      if (commercial && hiddenInSector) return;
      const distance = V.Distance(pos, center);
      // Include a guard band around the camera cone for translation, rotation and the chase camera.
      if (
        distance > 240 + radius * 2 &&
        V.Dot(center, forward) - origin < distance * edge - radius * 1.5 - 105
      )
        return;
      const size =
        (radius / Math.max(1, distance)) *
        (quality === "Éco" ? 0.55 : quality === "Ultra" ? 1.5 : 1);
      // Keep the full silhouette nearby. At 540p in Eco, the first tier
      // is roughly ten pixels across or less, with 20 triangles instead of 80.
      const idx =
        (size < 0.01 ? 0 : size < 0.045 ? 2 : size < 0.11 ? 4 : 6) + (i % 2);
      const slot = counts[idx]++;
      if (slots[idx][slot] === i) return;
      slots[idx][slot] = i;
      if (first[idx] < 0) first[idx] = slot;
      last[idx] = slot;
      const offset = slot * 16;
      if (buffers[idx].length <= offset) {
        const larger = new Float32Array(Math.max(256, offset * 2));
        larger.set(buffers[idx]);
        buffers[idx] = larger;
        batches[idx].thinInstanceSetBuffer("matrix", larger, 16, false);
      }
      buffers[idx].set(matrix.m, offset);
    });
    batches.forEach((mesh, i) => {
      mesh.setEnabled(counts[i] > 0);
      if (counts[i]) {
        mesh.thinInstanceCount = counts[i];
        // One contiguous update per changed batch. Babylon takes matrix
        // indices (not floats) when the second argument is a number.
        if (first[i] >= 0)
          mesh.thinInstancePartialBufferUpdate(
            "matrix",
            last[i] - first[i] + 1,
            first[i],
          );
      }
    });
  }
  return update;
}
