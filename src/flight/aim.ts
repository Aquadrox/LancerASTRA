import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { ShipState, FlightInput } from "./model";
import type { Enemy } from "./combat";

// The camera is behind and above the pilot. Use the actual nose, even for
// targets which have passed the ship but are still visible to the camera.
export function bearing(ship: ShipState, enemy: Pick<Enemy, "pos">) {
  const delta = enemy.pos.subtract(ship.pos);
  const local = delta.applyRotationQuaternion(ship.q.conjugate());
  const distance = local.length();
  const transverse = Math.hypot(local.x, local.y);
  const degrees = Math.round((Math.atan2(transverse, local.z) * 180) / Math.PI);
  const side =
    Math.abs(local.x) >= Math.abs(local.y)
      ? local.x > 0
        ? "Droite"
        : "Gauche"
      : local.y > 0
        ? "Haut"
        : "Bas";
  const label =
    degrees < 10
      ? "Devant"
      : degrees >= 170
        ? "Derrière"
        : degrees > 90
          ? "Arrière " + side.toLowerCase()
          : side;
  // Clockwise from the top of the instrument. A straight U-turn has no preferred side.
  const angle = transverse < 0.001 ? Math.PI / 2 : Math.atan2(local.x, local.y);
  return { degrees, label, angle, distance };
}

// Solve |delta + velocity*t| = projectileSpeed*t in world space.
// All current opponents move more slowly than a projectile.
export function intercept(origin: V, enemy: Enemy, speed: number) {
  const delta = enemy.pos.subtract(origin);
  const a = speed * speed - enemy.vel.lengthSquared();
  const b = V.Dot(delta, enemy.vel);
  const time =
    a > 0
      ? (b + Math.sqrt(b * b + a * delta.lengthSquared())) / a
      : delta.length() / speed;
  return enemy.pos.add(enemy.vel.scale(time));
}

export function solution(
  s: ShipState,
  input: FlightInput,
  enemies: Enemy[],
  speed: number,
) {
  const tracking = input.keys.has("assist");
  const view = s.view();
  const forward = s.forward;
  const origin = tracking
    ? s.pos
    : s.pos.add(s.chase.applyRotationQuaternion(view));
  const aim = tracking
    ? forward
    : new V(input.aimX, input.aimY, 1)
        .normalize()
        .applyRotationQuaternion(view);
  let match: Enemy | undefined,
    score = -Infinity;
  for (const e of enemies) {
    const fromShip = e.pos.subtract(s.pos);
    if (V.Dot(forward, fromShip) <= 5) continue;
    const delta = e.pos.subtract(origin);
    const cos = V.Dot(aim, delta.normalizeToNew());
    const threshold = Math.cos(0.09 + Math.atan2(e.radius, delta.length()));
    if (cos > threshold && cos > score) {
      score = cos;
      match = e;
    }
  }
  const muzzle = s.pos.add(forward.scale(5));
  const lead = match
    ? intercept(muzzle, match, speed)
    : origin.add(aim.scale(700));
  return { match, lead, muzzle, tracking };
}

export type Pose = Pick<ShipState, "pos" | "q">;
export function screenPoint(
  s: ShipState,
  pos: V,
  aspect: number,
  pose: Pose = s,
) {
  const r = pos
    .subtract(pose.pos)
    .applyRotationQuaternion(s.view(pose.q).conjugate())
    .subtract(s.chase);
  const scale = Math.tan(s.fov / 2) * Math.max(0.001, r.z);
  let x = r.x / scale / aspect;
  const y = -r.y / scale;
  if (r.z <= 0 && Math.hypot(x, y) < 0.1) x = 1;
  const bound = Math.max(1, Math.abs(x) / 0.85, Math.abs(y) / 0.62);
  return {
    x: x / bound,
    y: y / bound,
    depth: r.z,
    off: bound > 1 || r.z <= 0,
    angle: Math.atan2(y, x) + Math.PI / 4,
  };
}

// Leave room for both instruments while keeping full steering at the edges.
// Aim and projection must use the same bounds even after the FOV changes.
export function pointerAim(
  x: number,
  y: number,
  width: number,
  height: number,
  fov: number,
) {
  const margin = Math.max(84, Math.min(118, height * 0.116));
  const clamp = (n: number, extent: number) =>
    Math.sign(n) *
    Math.min(Math.abs(n), Math.max(0.2, 1 - (2 * margin) / extent));
  const scale = Math.tan(fov / 2);
  return {
    aimX: (clamp(x, width) * scale * width) / height,
    aimY: clamp(y, height) * scale,
  };
}
