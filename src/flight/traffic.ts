import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { ShipState } from "./model";

// Two pairs share an elevated loop above the Khepri–Nacre corridor.
// Phase comes from the saved clock. Physics, radar and meshes share a sample.
const rate = 0.117;
const tracks = [0, -0.21, Math.PI, Math.PI - 0.21];
function createTraffic() {
  return {
    time: -1,
    ships: tracks.map((_, i) => ({
      pos: new V(0, i % 2 ? 65 : 29, 0),
      vel: V.Zero(),
    })),
  };
}
const samples = new WeakMap<ShipState, ReturnType<typeof createTraffic>>();
const empty: ReturnType<typeof createTraffic>["ships"] = [];
export function localTraffic(s: ShipState) {
  if (!s.freight || s.abroad || s.courier?.escort) return empty;
  let sample = samples.get(s);
  if (!sample) {
    sample = createTraffic();
    samples.set(s, sample);
  }
  if (sample.time !== s.time) {
    sample.time = s.time;
    for (let i = 0; i < tracks.length; i++) {
      const a = s.time * rate + tracks[i],
        x = Math.cos(a),
        z = Math.sin(a);
      const { pos, vel } = sample.ships[i];
      pos.x = 48 * x;
      pos.z = 888 + 635 * z;
      vel.set(-48 * rate * z, 0, 635 * rate * x);
    }
  }
  return sample.ships;
}

// The central flight path stays clear. Soften a deliberate close pass
// without damage, throttle changes or taking the controls away.
export function yieldToTraffic(s: ShipState) {
  for (const { pos, vel } of localTraffic(s)) {
    if (V.DistanceSquared(s.pos, pos) >= 16 ** 2) continue;
    const normal = s.pos.subtract(pos);
    if (normal.lengthSquared() < 0.01) normal.y = -1;
    normal.normalize();
    s.pos.copyFrom(pos).addInPlace(normal.scale(16));
    const closing = V.Dot(s.vel, normal) - V.Dot(vel, normal);
    if (closing < 0) s.vel.subtractInPlace(normal.scale(closing));
  }
}
