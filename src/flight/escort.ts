import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import {
  arcAt,
  convoyVelocity,
  itinerary,
  type EscortRoute,
} from "./escortRoutes";
import { attackPosition, hullAtWave, threat } from "./ambush";
import { busy, capsule, rescueTick, type Rescue } from "./rescue";
import { catalogue } from "./equipment";
import type { FlightInput, ShipState } from "./model";
import type { Courier } from "./convoy";
import { ports } from "./freight";

export const orders = ["Protéger", "Attaquer", "Regrouper"] as const;
export type Order = (typeof orders)[number];
type Point = [number, number, number];
export type Raid = {
  rescue?: Rescue;
  plan?: number;
  route?: EscortRoute;
  manual?: boolean;
  secondShot?: boolean;
  deflect?: number;
  order: Order;
  wing: Point;
  velocity: Point;
  avoiding: boolean;
  integrity: number;
  wave: number;
  hp: number;
  kills: number;
  cooldown: number;
  heat: number;
  hot: boolean;
  pulse: number;
  salvo: number;
  flash: number;
  allyFlash: number;
  hit: number;
  blast: number;
  impact: Point;
  gun: "laser" | "cannon";
};
export const bonus = 95;

export const xyz = (v: V): Point => [v.x, v.y, v.z];
export const sign = (job: Courier) => (job.from === "khepri" ? 1 : -1);
export function formation(job: Courier) {
  const pos = ports[job.from].pos;
  return new V(-Math.sign(job.offset) * 42, 18, pos.z + sign(job) * 114);
}
export function launchWing(job: Courier, ship: ShipState): Raid {
  const wing = formation(job);
  if (V.DistanceSquared(wing, ship.pos) < 35 ** 2) wing.y += 40;
  return {
    order: "Protéger",
    wing: xyz(wing),
    velocity: [0, 0, 0],
    avoiding: false,
    integrity: 100,
    wave: 0,
    hp: 0,
    kills: 0,
    cooldown: 0,
    heat: 0,
    hot: false,
    pulse: 0,
    salvo: 0,
    flash: 0,
    allyFlash: 0,
    hit: 0,
    blast: 0,
    impact: [0, 0, 0],
    gun: "laser",
  };
}
export function pirate(job: Courier, cargo: V) {
  const r = job.escort!;
  const t = job.elapsed - itinerary(r).waves[r.wave - 1];
  const attack = threat(r);
  if (attack) {
    const p = attackPosition(attack.kind, attack.side, sign(job), cargo, t);
    if (r.route !== "aurore") return p;
    const lane = arcAt(p.z);
    lane.x += p.x * 0.8;
    lane.y += p.y * 0.8;
    return lane;
  }
  const side = r.wave === 2 ? -1 : 1;
  return new V(
    side * (112 * Math.cos(t * 0.68)),
    44 + 32 * Math.sin(t * 1.6),
    cargo.z + sign(job) * (140 + 155 * Math.exp(-t * 0.6)),
  );
}
export function equipped(ship: ShipState, raid: Raid) {
  const part =
    catalogue[
      ship.kit?.[raid.gun] ?? (raid.gun === "laser" ? "twin" : "heavy")
    ];
  return part.slot === "reactor" ? catalogue.twin : part;
}
function nearLine(a: V, b: V, p: V, radius: number) {
  const d = b.subtract(a),
    t = V.Dot(p.subtract(a), d) / Math.max(1, d.lengthSquared());
  return (
    t > 0 && t < 1 && V.DistanceSquared(a.add(d.scale(t)), p) < radius ** 2
  );
}
export function blockedShot(s: ShipState, cargo: V, target: V) {
  const delta = target.subtract(s.pos);
  if (delta.lengthSquared() >= 640 ** 2) return "Hors de portée";
  if (V.Dot(s.forward, delta.normalize()) <= 0.57) return "Vire vers la cible";
  if (nearLine(s.pos, target, cargo, 8)) return "Mira dans l’axe";
  if (nearLine(s.pos, target, V.FromArray(s.courier!.escort!.wing), 6))
    return "Iris dans l’axe";
  if (
    s.group?.members
      .slice(0, 2)
      .some((w) => nearLine(s.pos, target, V.FromArray(w.p), 6))
  )
    return "Ailier dans l’axe";
  return "";
}
export function canShoot(s: ShipState, cargo: V, target: V) {
  return !blockedShot(s, cargo, target);
}
// Stay in the swept lane, even when the pilot breaks away into the belt.
function flyWing(
  s: ShipState,
  job: Courier,
  r: Raid,
  cargo: V,
  target: V,
  dt: number,
) {
  const dir = sign(job),
    side = -Math.sign(job.offset);
  const p = V.FromArray(r.wing),
    v = V.FromArray(r.velocity);
  const goal = busy(r)
    ? capsule(job).addInPlace(new V(0, -14, -dir * 14))
    : r.order === "Regrouper"
      ? s.pos.add(new V(side * 38, 22, -dir * 32))
      : r.hp > 0 && r.order === "Attaquer"
        ? target.add(new V(-side * 24, -16, -dir * 52))
        : cargo.add(new V(side * 98, 16, dir * 44));
  goal.z = Math.min(1850, Math.max(-62, goal.z));
  const lane = r.route === "aurore" ? arcAt(goal.z) : undefined;
  const cx = lane?.x ?? 0,
    cy = lane?.y ?? 0;
  const span = Math.hypot(goal.x - cx, goal.y - cy);
  r.avoiding = span > 150;
  if (r.avoiding) {
    goal.x = cx + ((goal.x - cx) * 150) / span;
    goal.y = cy + ((goal.y - cy) * 150) / span;
  }
  const desired = goal.subtract(p).scale(3);
  if (desired.lengthSquared() > 175 ** 2) desired.normalize().scaleInPlace(175);
  const neighbors = [cargo, s.pos];
  for (const [i, body] of neighbors.entries()) {
    const rel = p.subtract(body);
    const relative = desired.subtract(
      i === 1 ? s.vel : lane ? convoyVelocity(job) : new V(0, 0, dir * 75),
    );
    const t = Math.max(
      0,
      Math.min(
        0.5,
        -V.Dot(rel, relative) / Math.max(1, relative.lengthSquared()),
      ),
    );
    const ahead = rel.add(relative.scale(t));
    if (ahead.lengthSquared() < 30 ** 2) {
      r.avoiding = true;
      if (ahead.lengthSquared() < 1) ahead.y = 1;
      desired.addInPlace(ahead.normalize().scale(98));
    }
  }
  V.LerpToRef(v, desired, 1 - Math.exp(-dt * 7), v);
  p.addInPlace(v.scale(dt));
  for (const body of neighbors) {
    const delta = p.subtract(body);
    if (delta.lengthSquared() < 18 ** 2) {
      if (delta.lengthSquared() < 0.001) delta.y = 1;
      delta.normalize();
      p.copyFrom(body.add(delta.scale(18)));
      v.subtractInPlace(delta.scale(Math.min(0, V.Dot(delta, v))));
    }
  }
  r.wing = xyz(p);
  r.velocity = xyz(v);
}
export function guarding(r: Raid, cargo: V) {
  return (
    !busy(r) &&
    r.order === "Protéger" &&
    V.DistanceSquared(V.FromArray(r.wing), cargo) < 135 ** 2
  );
}
export function screening(s: ShipState, r: Raid) {
  return (
    r.order === "Regrouper" &&
    threat(r)?.kind === "jam" &&
    V.DistanceSquared(s.pos, V.FromArray(r.wing)) < 105 ** 2
  );
}
export function defend(
  s: ShipState,
  job: Courier,
  cargo: V,
  dt: number,
  input?: FlightInput,
) {
  const r = job.escort!;
  if (job.paused || r.integrity <= 0) return;
  for (const key of [
    "cooldown",
    "pulse",
    "salvo",
    "flash",
    "allyFlash",
    "hit",
    "blast",
  ] as const)
    r[key] = Math.max(0, r[key] - dt);
  if (r.deflect) r.deflect = Math.max(0, r.deflect - dt);
  r.heat = Math.max(0, r.heat - dt * (r.hot ? 32 : 17));
  if (r.heat <= 25) r.hot = false;
  const waves = itinerary(r).waves;
  if (r.wave < waves.length && job.elapsed >= waves[r.wave]) {
    if (r.hp > 0) r.integrity = Math.max(0, r.integrity - 15);
    r.wave++;
    r.hp = hullAtWave(r);
    r.salvo = threat(r)?.first ?? 1.65;
    if (r.plan !== undefined) r.secondShot = false;
  }
  const target = r.hp > 0 ? pirate(job, cargo) : cargo;
  flyWing(s, job, r, cargo, target, dt);
  rescueTick(job, r, dt);
  if (r.hp <= 0) return;
  const wing = V.FromArray(r.wing);
  const screened = screening(s, r);
  if (screened) r.heat = Math.max(0, r.heat - 24 * dt);
  if (
    !busy(r) &&
    r.pulse === 0 &&
    r.order !== "Regrouper" &&
    V.DistanceSquared(wing, target) < 355 ** 2 &&
    !nearLine(wing, target, s.pos, 7) &&
    !nearLine(wing, target, cargo, 9) &&
    !s.group?.members
      .slice(0, 2)
      .some((w) => nearLine(wing, target, V.FromArray(w.p), 7))
  ) {
    const allies =
      s.group?.members.slice(0, 2).filter((w) => {
        const p = V.FromArray(w.p);
        return (
          !w.avoiding &&
          V.DistanceSquared(p, target) < 355 ** 2 &&
          !nearLine(p, target, cargo, 12) &&
          !nearLine(p, target, s.pos, 10) &&
          !nearLine(p, target, wing, 7) &&
          !s.group?.members
            .slice(0, 2)
            .some(
              (other) =>
                other !== w && nearLine(p, target, V.FromArray(other.p), 7),
            )
        );
      }).length ?? 0;
    r.hp -=
      (r.order === "Attaquer" ? 14 : 7) +
      allies * (r.order === "Attaquer" ? 6 : 3);
    r.pulse = 0.56;
    r.allyFlash = 0.14;
  }
  if (
    input &&
    (input.fire || input.tap) &&
    !r.hot &&
    r.cooldown === 0 &&
    canShoot(s, cargo, target)
  ) {
    const weapon = equipped(s, r);
    r.hp -= weapon.damage * (r.gun === "laser" ? 2 : 1);
    r.cooldown = weapon.interval;
    r.flash = 0.095;
    r.heat = Math.min(100, r.heat + weapon.heat);
    if (r.heat >= 100) r.hot = true;
  }
  if (r.hp <= 0) {
    r.hp = 0;
    r.kills++;
    r.blast = 0.72;
    r.impact = xyz(target);
  } else if (r.salvo === 0) {
    const attack = threat(r);
    // A regrouped wing can cancel the jammer pulse before it reaches Mira.
    if (attack?.kind === "jam" && screened) {
      r.deflect = 0.26;
      r.salvo = attack.interval;
      return;
    }
    const covered = guarding(r, cargo);
    const damage = covered ? (attack?.guarded ?? 10) : (attack?.damage ?? 24);
    r.integrity = Math.max(0, r.integrity - damage);
    r.salvo = attack?.interval ?? 1.55;
    if (attack?.kind === "sweep") {
      r.secondShot = !r.secondShot;
      if (r.secondShot) r.salvo = 0.34;
    }
    if (attack?.kind === "jam") {
      r.heat = Math.min(100, r.heat + 37);
      if (r.heat >= 100) r.hot = true;
    }
    r.hit = 0.26;
  }
}
