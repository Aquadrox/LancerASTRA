import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { ShipState } from "./model";
import type { Enemy } from "./combat";

export const mantaId = 4;
export const arrivalDelay = 2.6;
export const volleyDelay = 1.6;

// Check the two flanks first, then the clear central lane. The pilot
// may close on the beacon during the warning, so check again on arrival.
export function entryPoint(s: ShipState, center: V, formation: number) {
  const side = formation % 2 ? 1 : -1;
  const high = formation & 2 ? 1 : -1;
  const candidates = [
    s.pos.add(new V(side * 195, high * 65, 360).applyRotationQuaternion(s.q)),
    s.pos.add(new V(-side * 195, high * 65, 360).applyRotationQuaternion(s.q)),
    // These two central points are clear of the rock belts and more
    // than two safety radii apart, so the ship cannot obstruct both.
    center.add(new V(side * 245, high * 95, 470)),
    center.add(new V(-side * 245, -high * 95, -185)),
  ];
  return candidates.find(
    (p) => V.DistanceSquared(p, center) < 800 ** 2 && safeEntry(s, p),
  )!;
}
export function safeEntry(s: ShipState, p: V) {
  return (
    V.DistanceSquared(p, s.pos) >= 290 ** 2 &&
    s.bodies.every((b) => V.DistanceSquared(p, b.pos) > (b.radius + 75) ** 2)
  );
}

// Plain immutable arrays survive IndexedDB and stay fixed even if the ship rolls.
export type Volley = { aim: number[]; axis: number[]; fireAt: number };
export function prepareVolley(
  s: ShipState,
  time: number,
  formation: number,
): Volley {
  const axis = new V(formation & 4 ? 0.18 : -0.18, 1, 0)
    .normalize()
    .applyRotationQuaternion(s.q);
  return {
    aim: s.pos.asArray(),
    axis: axis.asArray(),
    fireAt: time + volleyDelay,
  };
}
export function volleyRays(e: Enemy, v: Volley) {
  const aim = V.FromArray(v.aim).subtract(e.pos);
  const axis = V.FromArray(v.axis);
  return [-2, -1, 0, 1, 2].map((i) => aim.add(axis.scale(24 * i)).normalize());
}
