import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { Body } from "./atlas";
import type { ShipState } from "./model";

export type Bypass = { points: V[]; index: number; customs?: boolean };

// Return the nearest obstruction along a finite leg. Allow a ship stopped
// inside the safety margin to back out, but never fly deeper into it.
export function obstacle(from: V, to: V, bodies: Body[], destination: V) {
  const axis = to.subtract(from);
  const length = axis.length();
  if (!length) return;
  axis.scaleInPlace(1 / length);
  let nearest = Infinity,
    first: Body | undefined;
  for (const body of bodies) {
    if (body.pos === destination) continue;
    const x = body.pos.x - from.x,
      y = body.pos.y - from.y,
      z = body.pos.z - from.z;
    const along = x * axis.x + y * axis.y + z * axis.z;
    if (along <= 0) continue;
    const d = Math.min(length, along);
    const gap2 = x * x + y * y + z * z - d * (2 * along - d);
    const radius = body.radius + 18;
    if (gap2 >= radius * radius) continue;
    const entry = along - Math.sqrt(radius * radius - gap2);
    if (entry < nearest) {
      nearest = entry;
      first = body;
    }
  }
  return first;
}

// Only run after braking. Try a fan around each obstruction, preferring a
// single clear leg back to the destination. Bound work even in a dead end.
export function planBypass(s: ShipState): V[] | undefined {
  const bodies = s.bodies,
    goal = s.target.pos;
  let budget = 144;
  function find(from: V, block: Body, depth: number): V[] {
    const axis = goal.subtract(from).normalize();
    const side = V.Cross(
      axis,
      Math.abs(axis.y) < 0.9 ? V.Up() : V.Right(),
    ).normalize();
    const up = V.Cross(side, axis);
    const along = V.Dot(block.pos.subtract(from), axis);
    const radius = block.radius + 30;
    const options: { point: V; next: Body; cost: number }[] = [];
    for (const scale of [1, 1.65]) {
      // If braking ended just off the rock, turn sideways and slightly
      // outward first. A diagonal directly at its shoulder can clip it.
      const base = from.add(axis.scale(Math.max(-16, along - radius)));
      for (let i = 0; i < 12; i++) {
        if (--budget < 0) return [];
        const a = (i * Math.PI) / 6;
        const point = base
          .add(up.scale(Math.cos(a) * radius * scale))
          .addInPlace(side.scale(Math.sin(a) * radius * scale));
        if (obstacle(from, point, bodies, goal)) continue;
        const next = obstacle(point, goal, bodies, goal);
        if (!next) return [point];
        if (depth < 3 && next !== block)
          options.push({
            point,
            next,
            cost: V.Distance(from, point) + V.Distance(point, goal),
          });
      }
    }
    for (const { point, next } of options.sort((a, b) => a.cost - b.cost)) {
      const tail = find(point, next, depth + 1);
      if (tail.length) return [point, ...tail];
      if (budget <= 0) break;
    }
    return [];
  }
  const block = obstacle(s.pos, goal, bodies, goal);
  return block ? find(s.pos, block, 1) : undefined;
}
