import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { Legacy } from "./expedition";
import type { ShipState } from "./model";
import { market, ports, type Port, deliver } from "./freight";

// Mira operates her own Cormoran. Only simulated sector time advances a trip.
export type Courier = {
  from: Port;
  elapsed: number;
  paused: boolean;
  units: number;
  fee: number;
  offset: number;
};
export const duration = 28;
export const eta = (job: Courier) =>
  Math.max(0, Math.ceil(duration - job.elapsed));
export function routePosition(job: Courier) {
  const a = ports[job.from],
    b = ports[a.to];
  const t = Math.min(1, job.elapsed / duration);
  // Two seconds of acceleration and braking at either end of the lane.
  const progress =
    (t < 0.08
      ? (t * t) / 0.16
      : t > 0.92
        ? 0.92 - (1 - t) ** 2 / 0.16
        : t - 0.04) / 0.92;
  return new V(job.offset, 9, a.pos.z + (b.pos.z - a.pos.z) * progress);
}
export function contract(s: ShipState, b: Legacy) {
  const from = b.mira ?? s.freight!.from;
  const count = Math.min(5, market(b, from).stock);
  return {
    from,
    units: count,
    fee: count * (from === "khepri" ? 7 : 8),
    elapsed: 0,
    paused: false,
    offset: 34,
  };
}
export function command(s: ShipState, b: Legacy): Legacy {
  if (!s.freight || s.hull <= 0 || !b.deliveries) return b;
  if (s.courier) {
    s.courier = { ...s.courier, paused: !s.courier.paused };
    return b;
  }
  const trip = contract(s, b);
  if (!trip.units) return b;
  if (V.DistanceSquared(s.pos, routePosition(trip)) < 36 ** 2)
    trip.offset = -34;
  s.courier = trip;
  const economy = { khepri: market(b, "khepri"), nacre: market(b, "nacre") };
  const local = economy[trip.from];
  economy[trip.from] = { ...local, stock: local.stock - trip.units };
  return { ...b, economy, mira: trip.from };
}
export function advance(s: ShipState, dt: number) {
  const job = s.courier;
  if (!job) return;
  if (!job.paused) job.elapsed = Math.min(duration, job.elapsed + dt);
  const cargo = routePosition(job);
  const relative = s.pos.subtract(cargo);

  // Yield sideways to the pilot. Stay on a separate approach to the docking gates.
  const look = relative.add(s.vel.scale(0.42));
  look.z -= (job.from === "khepri" ? 1 : -1) * (job.paused ? 0 : 30);
  // Base avoidance on the nominal lane so yielding does not immediately cancel itself.
  const nominal = 34 * Math.sign(job.offset);
  const close =
    Math.hypot(s.pos.x - nominal, relative.y, relative.z) < 55 ||
    Math.hypot(look.x + job.offset - nominal, look.y, look.z) < 42;
  const side = job.offset > 0 ? 1 : -1;
  const goal = side * (close ? 70 : 34);
  job.offset += Math.max(-45 * dt, Math.min(45 * dt, goal - job.offset));
  const normal = s.pos.subtract(routePosition(job));
  if (normal.lengthSquared() < 16 ** 2) {
    if (normal.lengthSquared() < 1e-8) normal.x = -side;
    normal.normalize();
    s.pos.copyFrom(routePosition(job).add(normal.scale(16)));
    const speed = V.Dot(s.vel, normal);
    if (speed < 0) s.vel.subtractInPlace(normal.scale(speed));
  }
}
export function collect(s: ShipState, b: Legacy) {
  const job = s.courier;
  if (!job || job.elapsed < duration || s.hull <= 0 || !s.freight) return;
  s.courier = undefined;
  const next = deliver(b, job.from, job.units, 0);
  return {
    ...next,
    mira: ports[job.from].to,
    credits: b.credits + job.fee,
    delegated: (b.delegated ?? 0) + 1,
  };
}
