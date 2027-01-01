import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { courseIndex, sites, type System } from "./atlas";
import { obstacle } from "./bypass";
import type { FlightInput, ShipState } from "./model";

// New sealed loads remember the actual entry site, independently of the
// selected target. The patrol clock is the saved sector clock.
export type Watch = {
  origin: number;
  destination: System;
  bend?: [number, number, number];
};
export const scanRadius = 184;
const orbit = 52;
const routes = new Map<string, ReturnType<typeof makeOrbit>>();
function makeOrbit(system: System, origin: number, destination: System) {
  const gate = courseIndex(system, destination);
  const end = sites[system][gate]?.pos,
    start = sites[system][origin]?.pos;
  if (!start || !end || start === end) return;
  const axis = end.subtract(start).normalize();
  const right = V.Cross(V.Up(), axis).normalize();
  const up = V.Cross(axis, right);
  const center = end.subtract(axis.scale(315));
  return { gate, end, axis, right, up, center };
}
type Route = NonNullable<ReturnType<typeof makeOrbit>>;
const samples = new WeakMap<ShipState, ReturnType<typeof sample>>();
export function inspection(s: ShipState) {
  const load = s.haul,
    nav = s.nav;
  if (!nav || load?.kind !== "sealed" || !load.watch) return;
  const { origin, destination } = load.watch;
  if (nav.system === destination) return;
  const key = nav.system + ":" + origin + ":" + destination;
  if (!routes.has(key))
    routes.set(key, makeOrbit(nav.system, origin, destination));
  const route = routes.get(key);
  if (!route) return;
  const last = samples.get(s);
  if (
    last?.route === route &&
    last.time === s.time &&
    last.anchor.equals(s.pos)
  )
    return last;
  const current = sample(s, route);
  samples.set(s, current);
  return current;
}
function sample(s: ShipState, route: Route) {
  const { center, right, up, axis } = route;
  const phase = s.time * 0.64,
    a = Math.sin(phase),
    b = Math.cos(phase);
  const pos = center
    .add(right.scale(orbit * a))
    .addInPlace(up.scale(orbit * b))
    .addInPlace(axis.scale(32 * Math.sin(phase * 2)));
  const vel = right
    .scale(orbit * b)
    .subtractInPlace(up.scale(orbit * a))
    .addInPlace(axis.scale(64 * Math.cos(phase * 2)))
    .scaleInPlace(0.64);
  const distance = V.Distance(pos, s.pos);
  return {
    time: s.time,
    anchor: s.pos.clone(),
    ahead: V.Dot(center.subtract(s.pos), axis),
    route,
    pos,
    vel,
    distance,
    inside: distance < scanRadius,
    near: distance < 740,
  };
}

// Two clear legs around the full moving volume, not just the current
// position. Only search on a pilot command. Existing debris avoidance
// remains authoritative, including during the turns.
export function canSkirt(s: ShipState, p = inspection(s)) {
  return (
    !!p &&
    s.haul?.kind === "sealed" &&
    s.haul.trace < 1 &&
    s.nav?.index === p.route.gate &&
    !s.waitingForBypass &&
    !s.dockable &&
    p.ahead > 320
  );
}
export function skirtPatrol(s: ShipState, input: FlightInput) {
  const patrol = inspection(s);
  if (
    s.haul?.kind !== "sealed" ||
    !s.haul.watch ||
    !patrol ||
    !canSkirt(s, patrol) ||
    input.keys.size > Number(input.keys.has("assist"))
  )
    return false;
  const { center, axis, right, up, end } = patrol.route;

  const envelope = [
    { pos: center, radius: scanRadius + Math.hypot(orbit, 32) },
  ];
  const bodies = s.bodies;
  for (const span of [490, 620, 810]) {
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const point = center
        .add(up.scale(span * Math.cos(angle)))
        .addInPlace(right.scale(span * Math.sin(angle)));
      if (
        obstacle(s.pos, point, envelope, end) ||
        obstacle(point, end, envelope, end) ||
        obstacle(s.pos, point, bodies, end) ||
        obstacle(point, end, bodies, end)
      )
        continue;
      s.haul = {
        ...s.haul,
        watch: { ...s.haul.watch, bend: [point.x, point.y, point.z] },
      };
      input.keys.delete("assist");
      input.bypass = { points: [point], index: 0, customs: true };
      input.cruise = true;
      input.x = input.y = 0;
      return true;
    }
  }
  return false;
}
export function approaching(s: ShipState, p = inspection(s)) {
  return (
    !!p &&
    s.haul?.kind === "sealed" &&
    s.haul.trace < 1 &&
    p.near &&
    p.ahead > 0
  );
}
