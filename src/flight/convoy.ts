import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { Legacy } from "./expedition";
import {
  arcAt,
  convoyVelocity,
  escortRoutes,
  itinerary,
  routeZ,
} from "./escortRoutes";
import { rescuePay } from "./rescue";
import { defend, launchWing, bonus, type Raid } from "./escort";
import type { ShipState, FlightInput } from "./model";
import { market, ports, type Port, deliver } from "./freight";

// Mira operates her own Cormoran. Only simulated sector time advances a trip.
export type Courier = {
  mandate?: number;
  escort?: Raid;
  from: Port;
  elapsed: number;
  paused: boolean;
  units: number;
  fee: number;
  offset: number;
};
export const duration = escortRoutes.direct.duration;
export const eta = (job: Courier) =>
  Math.max(0, Math.ceil(itinerary(job.escort).duration - job.elapsed));
export function routePosition(job: Courier) {
  const z = routeZ(job);
  if (job.escort?.route !== "aurore") return new V(job.offset, 9, z);
  const pos = arcAt(z);
  pos.x += job.offset;
  pos.y += 9;
  return pos;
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
  if (s.courier?.escort) return b;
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
export function canEscort(s: ShipState, b: Legacy) {
  const f = s.freight;
  return !!(
    !s.nav &&
    !s.haul &&
    f &&
    f.phase === "offer" &&
    !f.detour &&
    s.dockable &&
    s.hull > 0 &&
    b.deliveries &&
    !s.courier &&
    (!b.mira || b.mira === f.from) &&
    market(b, f.from).stock
  );
}
export function escort(s: ShipState, b: Legacy): Legacy {
  if (!canEscort(s, b) || s.freight?.phase !== "offer") return b;
  const next = command(s, b);
  const job = s.courier!;
  job.escort = launchWing(job, s);
  if (s.group) job.escort.order = s.group.order;
  if (!b.pilotRescued) job.escort.rescue = { phase: "veille", transfer: 0 };
  s.freight = { ...s.freight!, phase: "free" };
  s.q.copyFromFloats(
    0,
    job.from === "nacre" ? 1 : 0,
    0,
    job.from === "khepri" ? 1 : 0,
  );
  s.throttle = s.bank = 0;
  s.spin.setAll(0);
  s.vel.setAll(0);
  return next;
}
export function advance(s: ShipState, dt: number, input?: FlightInput) {
  const job = s.courier;
  if (!job) return;
  if (!job.paused)
    job.elapsed = Math.min(itinerary(job.escort).duration, job.elapsed + dt);
  if (s.abroad) return;
  const cargo = routePosition(job);
  if (job.escort) defend(s, job, cargo, dt, input);
  const relative = s.pos.subtract(cargo);

  // Yield sideways to the pilot. Stay on a separate approach to the docking gates.
  const look = relative.add(s.vel.scale(0.42));
  if (job.escort?.route === "aurore")
    look.subtractInPlace(convoyVelocity(job).scaleInPlace(0.42));
  else look.z -= (job.from === "khepri" ? 1 : -1) * (job.paused ? 0 : 30);
  // Base avoidance on the nominal lane so yielding does not immediately cancel itself.
  const nominal = 34 * Math.sign(job.offset);
  const close =
    Math.hypot(relative.x + job.offset - nominal, relative.y, relative.z) <
      55 || Math.hypot(look.x + job.offset - nominal, look.y, look.z) < 42;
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
  if (!job || job.mandate || s.hull <= 0 || !s.freight) return;
  if (job.escort?.integrity === 0) {
    s.courier = undefined;
    return b;
  }
  if (job.elapsed < duration) return;
  s.courier = undefined;
  const saved = !b.pilotRescued && job.escort?.rescue?.phase === "à bord";
  const next = deliver(b, job.from, job.units, job.escort ? 1 : 0);
  return {
    ...next,
    mira: ports[job.from].to,
    credits:
      b.credits + job.fee + (job.escort ? bonus : 0) + (saved ? rescuePay : 0),
    ...(saved ? { pilotRescued: true } : {}),
    ...(job.escort ? { escorts: (b.escorts ?? 0) + 1 } : {}),
    delegated: (b.delegated ?? 0) + 1,
  };
}
