import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { fleet } from "./fleet";
import type { ShipState } from "./model";
import { xyz, sign, pirate, type Order } from "./escort";
import {
  sites,
  patrolPosition,
  restricted,
  tessaPosition,
  tessaVelocity,
  type Network,
} from "./atlas";
import { routePosition } from "./convoy";

export const layouts = ["Auto", "File", "V", "Escorte"] as const;
export type Layout = (typeof layouts)[number];
type Wing = { p: number[]; v: number[]; avoiding: boolean };
export const wingTypes = [
  fleet.sillage,
  fleet.vanguard,
  fleet.cormoran,
] as const;
export type Group = {
  layout: Layout;
  order: Order;
  members: Wing[];
  sync?: boolean;
  berth?: { site: string; count: number };
};
export function cruiseLimit(g: Group) {
  return wingTypes[g.members.length - 1].speed;
}
export function wingStatus(s: ShipState) {
  const g = s.group;
  if (!g) return "";
  if (g.berth) return "À quai · " + g.berth.count + "/" + g.members.length;
  if (g.members.some((w) => w.avoiding)) return "Évitement";
  if (
    g.members.some((w) => V.DistanceSquared(s.pos, V.FromArray(w.p)) > 215 ** 2)
  )
    return "Retard · Vérifie la vitesse";
  return g.sync ? "Vitesse liée · " + g.layout : g.layout;
}
function dockingSite(s: ShipState) {
  if (!s.dockable) return;
  if (!s.nav) return s.freight?.detour ? undefined : s.target.name;
  return ["outpost", "mine", "forge", "refuge", "ice", "solar"].includes(
    sites[s.nav.system][s.nav.index]?.action ?? "",
  )
    ? s.target.name
    : undefined;
}

function slot(s: ShipState, i: number, layout: Layout, bypass = false) {
  const side = i === 0 ? -1 : i === 1 ? 1 : 0;
  const job = s.courier,
    raid = job?.escort;
  const berth = s.group?.berth;
  if (berth && i <= berth.count)
    return s.target.pos.add(new V(side * 42, 67, 0));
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
  const offset =
    dock && !bypass
      ? new V(side * 28, 14 + i * 10, -(i + 1) * 46)
      : narrow
        ? new V(0, 14, -(i + 1) * 41)
        : layout === "Escorte"
          ? new V(side * 36, side ? 7 : 22, side ? 48 : 78)
          : new V(side * 32, side ? 5 : 21, side ? -23 : -58);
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
    berth: s.group?.berth && {
      ...s.group.berth,
      count: Math.min(count, s.group.berth.count),
    },
    order: s.courier?.escort?.order ?? s.group?.order ?? "Protéger",
  };
}
export function regroup(s: ShipState) {
  if (!s.group) return;
  const { members, layout, order, sync } = s.group;
  s.group = undefined;
  organize(s, members.length, layout);
  s.group!.order = order;
  s.group!.sync = sync;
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
  else if (group.berth?.site !== site) group.berth = { site, count: 0 };
  const berth = group.berth,
    incoming = berth?.count;
  const neighbors = [{ pos: s.pos, vel: s.vel }];
  if (network && s.nav?.system === "oris") {
    if (network.convoy && network.convoy.remaining > 18)
      neighbors.push({
        pos: tessaPosition(network, s.time),
        vel: network.convoy.paused ? V.Zero() : tessaVelocity,
      });
    if (restricted(network) && network.rebels < 2) {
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
      vel: new V(0, 0, job.paused ? 0 : sign(job) * 76),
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
    const nearby = s.bodies.filter(
      (b) => V.DistanceSquared(p, b.pos) < (b.radius + 245) ** 2,
    );
    const bodies = [
      ...nearby.map((b) => ({ ...b, vel: V.Zero() })),
      ...neighbors.map((n) => ({ ...n, radius: 14 })),
    ];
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
        desired.addInPlace(gap.normalize().scale(135));
      }
    }
    V.LerpToRef(v, desired, 1 - Math.exp(-dt * 8), v);
    p.addInPlace(v.scale(dt));
    for (const b of bodies) {
      const normal = p.subtract(b.pos);
      if (normal.lengthSquared() >= (b.radius + 6) ** 2) continue;
      if (normal.lengthSquared() < 0.01) normal.y = 1;
      normal.normalize();
      p.copyFrom(b.pos.add(normal.scale(b.radius + 6)));
      v.subtractInPlace(normal.scale(Math.min(0, V.Dot(normal, v))));
    }
    if (
      berth &&
      incoming === i &&
      V.DistanceSquared(p, goal) < 12 ** 2 &&
      v.length() < 18
    )
      berth.count++;
    neighbors.push({ pos: p, vel: v });
    w.p = xyz(p);
    w.v = xyz(v);
  }
}
