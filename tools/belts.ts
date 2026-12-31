import { performance } from "node:perf_hooks";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { field } from "../src/flight/atlas";
import { beltUpdate, type Batch } from "../src/scene/belt";

// Simulate the renderer boundary. Count only matrix updates, excluding
// buffer allocation and driver costs. The previous loop sent every active
// batch whenever visibility was recomputed, even for unchanged prefixes.
for (const system of ["oris", "lyr"] as const) {
  const list = field({ system, seed: 81, index: 2 });
  const frames = Array.from({ length: 1800 }, (_, i) => {
    const angle = Math.sin(i / 118) * 0.9;
    return {
      pos: new V(280 * Math.sin(i / 210), 40, -720 + 2 * i),
      forward: new V(Math.sin(angle), 0, Math.cos(angle)),
    };
  });
  const samples = [];
  let uploads = 0,
    before = 0,
    bytes = 0,
    oldBytes = 0,
    checks = 0;
  for (let trial = 0; trial < 16; trial++) {
    uploads = before = bytes = oldBytes = checks = 0;
    const batches: Batch[] = Array.from({ length: 8 }, () => ({
      setEnabled() {},
      thinInstanceSetBuffer() {},
      get thinInstanceCount() {
        return this.count;
      },
      set thinInstanceCount(n: number) {
        this.count = n;
        before++;
        oldBytes += n * 64;
      },
      count: 0,
      thinInstancePartialBufferUpdate(_kind: string, n: number | Float32Array) {
        uploads++;
        bytes += Number(n) * 64;
      },
    }));
    const update = beltUpdate(batches, () => {
      checks++;
    });
    const start = performance.now();
    for (const { pos, forward } of frames)
      update(pos, "Éco", true, forward, 0.8, list);
    if (trial) samples.push(performance.now() - start);
  }
  console.log({
    system,
    rocks: list.length,
    checks,
    before,
    uploads,
    oldBytes,
    bytes,
    ms: samples.sort((a, b) => a - b)[7].toFixed(2),
  });
}
