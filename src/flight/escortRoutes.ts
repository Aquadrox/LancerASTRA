import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { ports, wreck } from "./freight";
import type { Raid } from "./escort";
import type { Courier } from "./convoy";

export const escortRoutes = {
  direct: { name: "Voie directe", duration: 28, waves: [4, 11, 18], extra: 0 },
  aurore: {
    name: "Arc de l’Aurore",
    duration: 35,
    waves: [4, 11, 18, 25],
    extra: 75,
  },
} as const;
export type EscortRoute = keyof typeof escortRoutes;
export function itinerary(raid?: Raid) {
  return raid?.route === "aurore" ? escortRoutes.aurore : escortRoutes.direct;
}

// Both directions share the same world-space curve. Zero slope at the docks
// makes the switch from escort guidance to the final approach continuous.
const length = ports.nacre.pos.z - ports.khepri.pos.z;
function fraction(z: number) {
  return Math.max(0, Math.min(1, (z - ports.khepri.pos.z) / length));
}
export function arcAt(z: number) {
  const scale = 0.59 * Math.sin(Math.PI * fraction(z)) ** 2;
  return new V(wreck.pos.x * scale, wreck.pos.y * scale, z);
}
export function alongArc(z: number, dz: number) {
  const slope =
    ((0.59 * Math.PI) / length) * Math.sin(2 * Math.PI * fraction(z));
  return new V(wreck.pos.x * slope * dz, wreck.pos.y * slope * dz, dz);
}
export function cruiseRate(job: Courier) {
  return length / (itinerary(job.escort).duration * 0.92);
}
export function convoyVelocity(job: Courier) {
  const route = itinerary(job.escort);
  const t = job.elapsed / route.duration;
  const sign = job.from === "khepri" ? 1 : -1;
  const dz = job.paused
    ? 0
    : sign * cruiseRate(job) * Math.min(1, t / 0.08, (1 - t) / 0.08);
  return job.escort?.route === "aurore"
    ? alongArc(routeZ(job), dz)
    : new V(0, 0, dz);
}
export function routeZ(job: Courier) {
  const a = ports[job.from],
    b = ports[a.to];
  const t = Math.min(1, job.elapsed / itinerary(job.escort).duration);
  const progress =
    (t < 0.08
      ? (t * t) / 0.16
      : t > 0.92
        ? 0.92 - (1 - t) ** 2 / 0.16
        : t - 0.04) / 0.92;
  return a.pos.z + (b.pos.z - a.pos.z) * progress;
}
