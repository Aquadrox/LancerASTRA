import { civilTraffic } from "./traffic";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { inspection } from "./inspection";
import { fleet } from "./fleet";
import type { ShipState } from "./model";
import { xyz, sign, pirate, type Order } from "./escort";
import {
  sites,
  isOutpost,
  patrolPosition,
  hostilePatrol,
  tessaPosition,
  tessaVelocity,
  type Network,
} from "./atlas";
import { convoyVelocity } from "./escortRoutes";
import { routePosition } from "./convoy";

export const layouts = ["Auto", "File", "V", "Escorte"] as const;
export type Layout = (typeof layouts)[number];
type Wing = { p: number[]; v: number[]; avoiding: boolean; ready?: boolean };
export const wingTypes = [
  fleet.sillage,
  fleet.vanguard,
  fleet.cormoran,
] as const;
export const spacings = ["Standard", "Serré", "Large"] as const;
export type Spacing = (typeof spacings)[number];
const scale: Record<Spacing, number> = {
  Standard: 1,
  Serré: 0.78,
  Large: 1.55,
};
export type Group = {
  spacing?: Spacing;
  layout: Layout;
  order: Order;
  members: Wing[];
  sync?: boolean;
  berth?: { site: string; count: number; places?: number[][] };
  rallyUntil?: number;
};
export function nextSpacing(current: Spacing) {
  return spacings[(spacings.indexOf(current) + 1) % spacings.length];
}
export function changeSpacing(s: ShipState, requested?: Spacing) {
  const g = s.group;
  if (!g || !s.freight || !s.hull || s.courier?.escort) return false;
  const current = g.spacing ?? "Standard";
  const next = requested ?? nextSpacing(current);
  if (next === current) return false;
  g.spacing = next;
  return true;
}
export function fixedSpacing(s: ShipState, bypass: boolean) {
  return !!(
    bypass ||
    s.freight?.lane ||
    s.courier?.escort ||
    s.group?.rallyUntil ||
    s.group?.berth ||
    gateApproach(s) ||
    gateExit(s) ||
    s.distance < 240
  );
}
export function cruiseLimit(g: Group) {
  return wingTypes[g.members.length - 1].speed;
}
export const lateDistance = 215;
export const rallyLimit = 58;
export function wingDistance(s: ShipState, w: Wing) {
  return Math.hypot(w.p[0] - s.pos.x, w.p[1] - s.pos.y, w.p[2] - s.pos.z);
}
export function canRally(s: ShipState) {
  return !!(
    s.group &&
    s.freight &&
    !s.freight.lane &&
    !s.courier?.escort &&
    s.hull > 0 &&
    s.group.berth?.count !== s.group.members.length &&
    (s.group.rallyUntil ||
      !(gateApproach(s) || gateExit(s)) ||
      s.group.members.some((w) => !w.ready))
  );
}
export function toggleRally(s: ShipState) {
  const group = s.group;
  if (!group || !canRally(s)) return false;
  group.rallyUntil = group.rallyUntil ? undefined : s.time + 12;
  for (const w of group.members) w.ready = false;
  return true;
}
export function gateApproach(s: ShipState) {
  return !!(s.nav && sites[s.nav.system][s.nav.index]?.to && s.distance < 300);
}
export function gateExit(s: ShipState) {
  return s.nav?.arrival !== undefined && s.time - s.nav.arrival < 3;
}

// Reserve the three external berths on the side the pilot approached.
// Khepri and Nacre use offset dock markers with the hull behind them.
function berthPlaces(s: ShipState) {
  const center = s.target.pos;
  const remote =
    s.abroad || (s.nav && isOutpost(sites[s.nav.system][s.nav.index]));
  const axis = remote
    ? s.pos.subtract(center).normalize()
    : new V(0, 0, center.z < 0 ? 1 : -1);
  const right = V.Cross(
    Math.abs(axis.y) > 0.9 ? V.Forward() : V.Up(),
    axis,
  ).normalize();
  // For an offset dock, rotate the row so the pilot never occupies a slot.
  if (!remote && Math.hypot(s.pos.x, s.pos.y) > 1)
    right.copyFrom(V.Cross(axis, s.pos.subtract(center)).normalize());
  const up = V.Cross(axis, right);
  const base = center.add(axis.scale(remote ? 68 : 12));
  return [right.scale(-50), right.scale(50), up.scale(52)].map((d) =>
    xyz(base.add(d)),
  );
}

function dockingSite(s: ShipState) {
  if (!s.dockable) return;
  if (!s.nav) return s.freight?.detour ? undefined : s.target.name;
  const site = sites[s.nav.system][s.nav.index];
  return site &&
    (site.action === "outpost" || site.action === "forge" || isOutpost(site))
    ? s.target.name
    : undefined;
}

function slot(s: ShipState, i: number, layout: Layout, bypass = false) {
  const side = i === 0 ? -1 : i === 1 ? 1 : 0;
  const job = s.courier,
    raid = job?.escort;
  const berth = s.group?.berth;
  if (berth?.places && i <= berth.count) return V.FromArray(berth.places[i]);
  const narrow =
    bypass ||
    layout === "File" ||
    (layout === "Auto" && (s.nearest < 100 || s.speed > 155));
  const dock = s.distance < 240 && !raid;
  if (job && raid && raid.order !== "Regrouper") {
    const p = routePosition(job);
    const target =
      raid.hp > 0 && raid.order === "Attaquer" ? pirate(job, p) : p;
    return target.add(
      new V(
        55 * side,
        -21,
        sign(job) * (narrow ? -46 * (i + 1) : layout === "Escorte" ? 75 : -50),
      ),
    );
  }
  // Leave the gate axis clear and keep all three ships behind the pilot.
  if (
    !raid &&
    !bypass &&
    !berth &&
    (s.group?.rallyUntil || gateApproach(s) || gateExit(s))
  ) {
    const offset = side ? new V(side * 32, 6, -35) : new V(0, -32, -36);
    return s.pos.add(offset.applyRotationQuaternion(s.q));
  }
  const offset =
    dock && !bypass
      ? new V(side * 28, 14 + i * 10, -(i + 1) * 46)
      : narrow
        ? new V(0, 14, -(i + 1) * 41)
        : layout === "Escorte"
          ? new V(side * 36, side ? 7 : 22, side ? 48 : 78)
          : new V(side * 32, side ? 5 : 21, side ? -23 : -58);
  if (
    s.group?.spacing &&
    !dock &&
    !bypass &&
    !berth &&
    !raid &&
    !s.freight?.lane
  )
    offset.scaleInPlace(scale[s.group.spacing]);
  return s.pos.add(offset.applyRotationQuaternion(s.q));
}
export function organize(s: ShipState, count: number, layout: Layout) {
  if (!s.freight || count < 0 || count > 3 || !Number.isInteger(count)) return;
  if (!count) {
    s.group = undefined;
    return;
  }
  const members = Array.from(
    { length: count },
    (_, i) =>
      s.group?.members[i] ?? {
        p: xyz(slot(s, i, layout)),
        v: xyz(s.vel),
        avoiding: false,
      },
  );
  s.group = {
    members,
    layout,
    sync: s.group?.sync,
    spacing: s.group?.spacing,
    rallyUntil: s.group?.rallyUntil,
    berth: s.group?.berth && {
      ...s.group.berth,
      count: Math.min(count, s.group.berth.count),
    },
    order: s.courier?.escort?.order ?? s.group?.order ?? "Protéger",
  };
}
export function regroup(s: ShipState) {
  if (!s.group) return;
  const { members, layout, order, sync, spacing } = s.group;
  s.group = undefined;
  organize(s, members.length, layout);
  for (const w of s.group!.members) w.ready = true;
  s.group!.order = order;
  s.group!.sync = sync;
  s.group!.spacing = spacing;
}
export function wings(
  s: ShipState,
  dt: number,
  network?: Network,
  bypass = false,
) {
  const group = s.group;
  if (!group) return;
  const job = s.courier,
    raid = job?.escort;
  const site = dockingSite(s);
  if (!site) group.berth = undefined;
  else if (group.berth?.site !== site)
    group.berth = { site, count: 0, places: berthPlaces(s) };
  else group.berth.places ??= berthPlaces(s);
  if (group.rallyUntil && !canRally(s)) group.rallyUntil = undefined;
  let ready = 0;
  const berth = group.berth,
    incoming = berth?.count;
  // The same static field can contain over a thousand rocks. Cull it
  // once around the pilot, keeping the full 245 m margin for the most
  // distant wingman. Preserve body order for deterministic avoidance.
  const field = s.bodies;
  const reach = 245 + Math.max(...group.members.map((w) => wingDistance(s, w)));
  const nearby =
    field.length > 100 && group.members.length > 1
      ? field.filter(
          (b) => V.DistanceSquared(s.pos, b.pos) <= (reach + b.radius) ** 2,
        )
      : field;
  const stationary = V.Zero();
  const neighbors = [{ pos: s.pos, vel: s.vel }];
  for (const civilian of civilTraffic(s)) {
    if (V.DistanceSquared(s.pos, civilian.pos) < reach ** 2)
      neighbors.push(civilian);
  }
  const inspector = inspection(s);
  if (inspector) neighbors.push(inspector);
  if (network && s.nav?.system === "oris") {
    if (network.convoy && network.convoy.remaining > 18)
      neighbors.push({
        pos: tessaPosition(network, s.time),
        vel: network.convoy.paused ? V.Zero() : tessaVelocity,
      });
    if (hostilePatrol(network)) {
      const pos = patrolPosition(s.time);
      neighbors.push({
        pos,
        vel: patrolPosition(s.time + dt)
          .subtract(pos)
          .scale(1 / dt),
      });
    }
  }
  if (job && !s.abroad)
    neighbors.push({
      pos: routePosition(job),
      vel: convoyVelocity(job),
    });
  if (raid)
    neighbors.push({
      pos: V.FromArray(raid.wing),
      vel: V.FromArray(raid.velocity),
    });
  // Iris takes the third slot on convoy duty. The others cover the flanks.
  for (const [i, w] of group.members.entries()) {
    if (raid && i === 2) {
      w.p = raid.wing.slice();
      w.v = raid.velocity.slice();
      break;
    }
    const p = V.FromArray(w.p),
      v = V.FromArray(w.v);
    const goal = slot(s, i, group.layout, bypass);
    const desired = goal.subtract(p).scale(2.6);
    if (!berth || i > berth.count) desired.addInPlace(s.vel);
    const limit = s.freight?.lane ? 415 : wingTypes[i].drive.boostSpeed;
    if (desired.lengthSquared() > limit ** 2)
      desired.normalize().scaleInPlace(limit);
    w.avoiding = false;
    const bodies = [];
    for (const b of nearby)
      if (V.DistanceSquared(p, b.pos) < (b.radius + 245) ** 2)
        bodies.push({ pos: b.pos, radius: b.radius, vel: stationary });
    for (const n of neighbors)
      bodies.push({ pos: n.pos, vel: n.vel, radius: 14 });
    if (raid && job && raid.hp > 0) {
      const axis = pirate(job, routePosition(job)).subtract(s.pos);
      const t =
        V.Dot(p.subtract(s.pos), axis) / Math.max(1, axis.lengthSquared());
      if (
        t > 0 &&
        t < 1 &&
        V.DistanceSquared(p, s.pos.add(axis.scale(t))) < 24 ** 2
      ) {
        desired.y -= 105;
        w.avoiding = true;
      }
    }
    for (const b of bodies) {
      const rel = p.subtract(b.pos),
        velocity = desired.subtract(b.vel);
      const look = Math.max(
        0,
        Math.min(
          0.5,
          -V.Dot(rel, velocity) / Math.max(1, velocity.lengthSquared()),
        ),
      );
      const gap = rel.add(velocity.scale(look));
      if (gap.lengthSquared() < (b.radius + 13) ** 2) {
        w.avoiding = true;
        if (gap.lengthSquared() < 1) gap.y = i % 2 ? 1 : -1;
        // Blend away from moving contacts instead of kicking the wing
        // through its slot every time a cargo skims the safety margin.
        const push =
          b.vel === stationary
            ? 135
            : Math.min(135, (b.radius + 13 - gap.length()) * 7);
        desired.addInPlace(gap.normalize().scale(push));
      }
    }
    if (w.avoiding && desired.lengthSquared() > limit ** 2)
      desired.normalize().scaleInPlace(limit);
    V.LerpToRef(v, desired, 1 - Math.exp(-dt * 8), v);
    p.addInPlace(v.scale(dt));
    for (const b of bodies) {
      const normal = p.subtract(b.pos);
      if (normal.lengthSquared() >= (b.radius + 6) ** 2) continue;
      if (normal.lengthSquared() < 0.01) normal.y = 1;
      normal.normalize();
      p.copyFrom(b.pos.add(normal.scale(b.radius + 6)));
      const closing = V.Dot(normal, v) - V.Dot(normal, b.vel);
      if (closing < 0) v.subtractInPlace(normal.scale(closing));
    }
    if (
      berth &&
      incoming === i &&
      V.DistanceSquared(p, goal) < 12 ** 2 &&
      v.length() < 18
    )
      berth.count++;
    w.ready = berth
      ? i < berth.count
      : V.DistanceSquared(p, goal) < 18 ** 2 &&
        V.DistanceSquared(v, s.vel) < 32 ** 2;
    if (w.ready) ready++;
    neighbors.push({ pos: p, vel: v });
    w.p = xyz(p);
    w.v = xyz(v);
  }
  if (group.rallyUntil && !bypass && ready === group.members.length)
    group.rallyUntil = undefined;
}
