import type { ShipState } from "./model";

// Constant-velocity intercept against the combined hull and obstacle radius.
// Use the coordinates directly in the collision loop to avoid allocating rays.
export const minApproachSpeed = 35;
export const horizon = 1.4;
export function contactTime(
  s: ShipState,
  center: { x: number; y: number; z: number },
  radius: number,
  distance2: number,
  speed2: number,
) {
  const approach =
    (center.x - s.pos.x) * s.vel.x +
    (center.y - s.pos.y) * s.vel.y +
    (center.z - s.pos.z) * s.vel.z;
  if (approach <= 0 || speed2 < minApproachSpeed ** 2) return Infinity;
  const discriminant =
    approach * approach - speed2 * (distance2 - radius * radius);
  if (discriminant < 0) return Infinity;
  const seconds = (approach - Math.sqrt(discriminant)) / speed2;
  return seconds >= 0 && seconds <= horizon ? seconds : Infinity;
}

export function arrivalBanner(s: ShipState) {
  const nav = s.nav;
  return nav?.arrival !== undefined && s.time - nav.arrival < 2.6
    ? nav.system
    : undefined;
}

// Reserve a single slot for the most time-sensitive instruction. Scans have
// their own steering display, so they only share the slot with urgent warnings.
export function alertKind(s: ShipState) {
  const f = s.fight;
  if (f?.beam) return f.beam.charge > 0 ? "charge" : "beam";
  if (f?.volley) return "manta";
  if (f?.warning) return "volley";
  if (s.contact <= horizon) return "collision";
  if (s.collisionAt !== undefined && s.time - s.collisionAt < 0.7)
    return "impact";
  if (f?.impact?.hull && f.time - f.impact.at < 1 && s.hull <= 30)
    return "hull";
  if (f?.arrival) return "arrival";
  if (f?.scan && f.scan.cleared === undefined) return;
  if (
    s.guidanceStop !== undefined &&
    s.time - s.guidanceStop < 2.5 &&
    s.throttle === 0
  )
    return "stop";
  if (
    s.nearest < 35 &&
    !(s.freight && s.dockable && s.speed < 6 && s.nearest > 5)
  )
    return "near";
  if (f && f.duration > 0 && f.message) return "message";
}
