import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { network, noria, noriaIndex, type Network } from "./atlas";
import { outerTraffic } from "./traffic";
import { alertKind, arrivalBanner } from "./alerts";
import type { Legacy } from "./expedition";
import type { ShipState } from "./model";

export const linkSeconds = 4;
export const rescueFee = 75;

function available(s: ShipState) {
  return (
    s.nav?.system === "voile" &&
    s.freight &&
    !s.moored &&
    !s.fight &&
    !s.courier?.escort &&
    s.hull > 0
  );
}
export function radioOffer(s: ShipState) {
  return (
    available(s) &&
    (s.time - (s.noriaHeardAt ?? -Infinity) < 10 || withinRadio(s))
  );
}
export function withinRadio(s: ShipState) {
  return available(s) && V.DistanceSquared(s.pos, noria.pos) <= 4300 ** 2;
}

// Only mask the waypoint. Keep the entire contract, destination and route in place.
function resume(s: ShipState) {
  const { resumeIndex, linkStarted, ...route } = s.nav!;
  s.nav = { ...route, index: resumeIndex ?? 4 };
}
export function toggleNoria(s: ShipState, n: Network, fromChart = false) {
  if (!available(s) || n.noria !== "heard") return false;
  const nav = s.nav!;
  if (nav.index === noriaIndex) {
    if (!fromChart) resume(s);
  } else {
    if (!fromChart && !radioOffer(s)) return false;
    s.nav = { ...nav, resumeIndex: nav.index, index: noriaIndex };
  }
  s.guidanceStop = undefined;
  return true;
}
export function startLink(s: ShipState, n: Network) {
  const nav = s.nav;
  if (
    !available(s) ||
    n.noria !== "heard" ||
    nav?.index !== noriaIndex ||
    nav.linkStarted !== undefined ||
    !s.dockable
  )
    return false;
  s.nav = { ...nav, linkStarted: s.time };
  return true;
}
export function linkProgress(s: ShipState) {
  return Math.min(1, (s.time - (s.nav?.linkStarted ?? s.time)) / linkSeconds);
}
export function tickNoria(s: ShipState, b: Legacy) {
  if (!available(s)) return;
  const n = network(b);
  const nav = s.nav!;
  if (nav.index === noriaIndex && n.noria !== "heard") resume(s);
  if (
    n.noria === "saved" &&
    !n.noriaGreeted &&
    s.noriaInService &&
    !s.dockable &&
    !alertKind(s) &&
    !arrivalBanner(s)
  ) {
    const tug = outerTraffic(s).find((c) => c.noria);
    if (tug && V.DistanceSquared(tug.pos, s.pos) <= 1050 ** 2) {
      s.noriaGreetingAt = s.time;
      return {
        event: "greeting",
        bank: { ...b, network: { ...n, noriaGreeted: true } },
      } as const;
    }
  }
  if (!n.noria && withinRadio(s)) {
    s.noriaHeardAt = s.time;
    return {
      event: "heard",
      bank: { ...b, network: { ...n, noria: "heard" } },
    } as const;
  }
  if (
    n.noria !== "heard" ||
    nav.index !== noriaIndex ||
    nav.linkStarted === undefined
  )
    return;
  if (!s.dockable) {
    s.nav = { ...nav, linkStarted: undefined };
    return { event: "broken", bank: b } as const;
  }
  if (linkProgress(s) < 1) return;
  resume(s);
  s.noriaDeparture = s.time;
  return {
    event: "saved",
    bank: {
      ...b,
      credits: b.credits + rescueFee,
      network: { ...n, noria: "saved" },
    },
  } as const;
}

// Low-speed stand-off, even when approaching the stalled ship without a beacon.
export function yieldToNoria(s: ShipState, n?: Network) {
  if (
    s.nav?.system !== "voile" ||
    n?.noria === "saved" ||
    V.DistanceSquared(s.pos, noria.pos) >= 16 ** 2 ||
    s.speed > 500
  )
    return;
  const normal = s.pos.subtract(noria.pos);
  if (normal.lengthSquared() === 0) normal.x = 1;
  normal.normalize();
  s.pos.copyFrom(noria.pos).addInPlace(normal.scale(16));
  s.vel.subtractInPlace(normal.scale(Math.min(0, V.Dot(s.vel, normal))));
}
