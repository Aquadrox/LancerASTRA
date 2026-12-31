import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { beltUpdate, type Batch } from "../src/scene/belt";
import { field } from "../src/flight/atlas";

class BufferProbe implements Batch {
  thinInstanceCount = 0;
  enabled = false;
  uploads = 0;
  source: Float32Array = new Float32Array(0);
  gpu = new Float32Array(0);
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }
  thinInstanceSetBuffer(_kind: string, data: Float32Array | null) {
    if (!data) throw Error("matrices absentes");
    this.source = data;
    this.gpu = data.slice();
  }
  thinInstancePartialBufferUpdate(
    _kind: string,
    n: number | Float32Array,
    start: number,
  ) {
    if (typeof n !== "number") throw Error("Nombre de matrices attendu");
    this.gpu.set(
      this.source.subarray(start * 16, (start + n) * 16),
      start * 16,
    );
    this.uploads++;
  }
}
it("conserve les matrices visibles en virage, après changement de qualité et de ceinture", () => {
  const batches = Array.from({ length: 8 }, () => new BufferProbe());
  const update = beltUpdate(batches, () => {});
  let previous = 0;
  for (const system of ["oris", "lyr", "oris"] as const) {
    const list = field({ system, index: 2, seed: 81 });
    for (let frame = 0; frame < 35; frame++) {
      const pos = new V(20, 55, frame * 75 - 570);
      const quality = frame < 18 ? "Ultra" : "Éco";
      update(pos, quality, true, V.Forward(), 0.8, list);
      for (const batch of batches) {
        if (!batch.enabled) continue;
        const size = 16 * batch.thinInstanceCount;
        if (
          !Buffer.from(batch.gpu.buffer, 0, size * 4).equals(
            Buffer.from(batch.source.buffer, 0, size * 4),
          )
        )
          throw Error("matrices obsolètes");
        for (let j = 12; j < size; j += 16) {
          const z = batch.source[j + 2];
          if (!Number.isFinite(z)) throw Error("position invalide");
        }
      }
      if (frame === 0) {
        expect(batches.reduce((n, b) => n + b.uploads, 0)).toBeGreaterThan(
          previous,
        );
        const positions = new Set(list.map((b) => Math.fround(b.pos.z)));
        for (const b of batches)
          if (b.enabled) expect(positions.has(b.gpu[14])).toBe(true);
      }
    }
    previous = batches.reduce((n, b) => n + b.uploads, 0);
  }
});
it("saute les envois quand le même lot redevient visible", () => {
  const batches = Array.from({ length: 8 }, () => new BufferProbe());
  const update = beltUpdate(batches, () => {});
  const list = [{ pos: new V(0, 0, 850), radius: 15 }];
  for (const direction of [V.Forward(), V.Backward(), V.Forward()]) {
    update(V.Zero(), "Éco", true, direction, 0.8, list);
    expect(batches.some((b) => b.enabled)).toBe(direction.z > 0);
  }
  expect(batches.reduce((n, b) => n + b.uploads, 0)).toBe(1);
});
