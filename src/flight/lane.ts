import type { ShipState } from "./model";
import type { Freight, Port } from "./freight";
import type { Legacy } from "./expedition";

// The centre of the protected corridor is shared by the two directions.
export const gates = [355, 888, 1421];
export const laneSpeed = 365;
export const calibrationPay = 90;
export const pulsePay = 10;
export const pulseRange = 270;
export function reward(f: Freight) {
  return calibrationPay + (f.synced ?? 0) * pulsePay;
}
export const gateSpeed = 210;
const heading = (from: Port) => (from === "khepri" ? 1 : -1);
export function nextGate(f: Freight) {
  const n = f.scans ?? 0;
  return gates[f.from === "khepri" ? n : gates.length - 1 - n];
}
export function remaining(s: ShipState) {
  const f = s.freight;
  if (!f || (f.scans ?? 0) >= gates.length) return 0;
  return (nextGate(f) - s.pos.z) * heading(f.from);
}
export function pulseReady(s: ShipState) {
  const f = s.freight;
  if (!f?.lane || f.scans === undefined || f.armed || !s.hull) return false;
  const distance = remaining(s);
  return (
    distance > 0 &&
    distance <= pulseRange &&
    s.vel.z * heading(f.from) >= gateSpeed
  );
}
export function pulse(s: ShipState) {
  if (!pulseReady(s)) return false;
  s.freight = { ...s.freight!, armed: true };
  return true;
}
export function canJoin(s: ShipState) {
  const f = s.freight;
  return !!(
    !s.nav &&
    f &&
    f.phase !== "offer" &&
    !f.detour &&
    !s.courier?.escort &&
    s.hull > 0 &&
    !s.hit &&
    Math.hypot(s.pos.x, s.pos.y) <= 63 &&
    s.pos.z >= -196 &&
    s.pos.z <= 1972 &&
    s.distance > 350
  );
}
export function canCalibrate(s: ShipState, b: Legacy) {
  const f = s.freight;
  return !!(
    !s.nav &&
    f &&
    b.deliveries &&
    !b.laneMapped &&
    f.phase !== "offer" &&
    !f.detour &&
    !s.courier?.escort &&
    remaining(s) > 0
  );
}
export function leaveLane(s: ShipState) {
  if (!s.freight?.lane) return;
  s.freight = { ...s.freight, lane: false, armed: false };
  // Cut the throttle. The usual velocity damping retains a short braking distance.
  s.throttle = 0;
}
export function toggleLane(s: ShipState, b: Legacy) {
  if (s.freight?.lane) {
    leaveLane(s);
    return true;
  }
  if (!s.freight || !canJoin(s)) return false;
  s.freight = {
    ...s.freight,
    lane: true,
    ...(canCalibrate(s, b) ? { scans: s.freight.scans ?? 0 } : {}),
  };
  return true;
}
// A crossing is counted once, in order, from opposite sides of the plane.
// Resuming just inside a ring must never grant a second scan.
export function crossGate(s: ShipState, previousZ: number) {
  const f = s.freight;
  if (!f?.lane || f.scans === undefined || f.scans >= gates.length) return;
  const z = nextGate(f),
    sign = heading(f.from);
  if (
    (previousZ - z) * sign < 0 &&
    (s.pos.z - z) * sign >= 0 &&
    Math.hypot(s.pos.x, s.pos.y) < 72 &&
    s.vel.z * sign >= gateSpeed
  )
    s.freight = {
      ...f,
      scans: f.scans + 1,
      synced: (f.synced ?? 0) + Number(!!f.armed),
      armed: false,
    };
}
