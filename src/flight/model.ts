import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
export const step = 1 / 60;
export const bindings = {
  forward: "KeyW",
  brake: "KeyS",
  left: "KeyA",
  right: "KeyD",
  rollL: "KeyQ",
  rollR: "KeyE",
  boost: "ShiftLeft",
  drift: "ControlLeft",
  assist: "Space",
  dock: "KeyF",
};
export type Action = keyof typeof bindings;
export const labels: Record<Action, string> = {
  forward: "Accélérer",
  brake: "Freiner",
  left: "Translation gauche",
  right: "Translation droite",
  rollL: "Roulis gauche",
  rollR: "Roulis droit",
  boost: "Postcombustion",
  drift: "Dérive libre",
  assist: "Guidage automatique",
  dock: "Amarrage",
};
export type GameSettings = {
  quality: "Éco" | "Standard" | "Ultra";
  volume: number;
  muted: boolean;
  layout: "AZERTY" | "QWERTY";
  sensitivity: number;
  fps: boolean;
  keys: typeof bindings;
};
export const defaults: GameSettings = {
  quality: "Standard",
  volume: 45,
  muted: false,
  layout: "AZERTY",
  sensitivity: 1,
  fps: false,
  keys: bindings,
};
export type SaveGame = {
  version: 1;
  settings: GameSettings;
  completed: number;
  best: number;
};
export type GameState = "menu" | "flight" | "pause" | "success" | "lost";
export type FlightInput = { keys: Set<Action>; x: number; y: number };
export const newInput = (): FlightInput => ({ keys: new Set(), x: 0, y: 0 });
export const ship = {
  radius: 4,
  speed: 110,
  boost: 205,
  thrust: 78,
  turn: 1.55,
};
export const route = [
  { name: "Balise 01", pos: new V(0, 0, 500), radius: 68 },
  { name: "Balise 02", pos: new V(194, 64, 1000), radius: 68 },
  { name: "Balise 03", pos: new V(130, -55, 1570), radius: 68 },
  { name: "Point d’observation", pos: new V(-275, 15, 1920), radius: 94 },
  { name: "Station Khepri", pos: new V(0, 0, -94), radius: 102 },
];
export const station = new V(0, 0, -220);
export const isDock = (i: number) => i === route.length - 1;
export const random = (seed: number) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function segmentGap(p: V, a: V, b: V) {
  const ab = b.subtract(a);
  return V.Distance(
    p,
    V.Lerp(
      a,
      b,
      Math.max(0, Math.min(1, V.Dot(ab, p.subtract(a)) / ab.lengthSquared())),
    ),
  );
}
function course() {
  const rand = random(901);
  const rocks: { pos: V; radius: number }[] = [];
  const path = [V.Zero(), ...route.map((r) => r.pos)];
  for (let i = 0; i < 470; i++) {
    const p = new V(
        (rand() - 0.5) * 2300,
        (rand() - 0.5) * 960,
        rand() * 3000 - 510,
      ),
      r = 8 + rand() ** 3 * 60;
    if (p.length() < r + 195 || V.Distance(p, station) < r + 200) continue;
    if (route.some((_, j) => segmentGap(p, path[j], path[j + 1]) < r + 110))
      continue;
    if (rocks.some((a) => V.Distance(a.pos, p) < r + a.radius)) continue;
    rocks.push({ pos: p, radius: r });
  }
  return rocks;
}
export const rocks = course();
export const obstacles = [{ pos: station, radius: 105 }, ...rocks];
export class ShipState {
  pos = V.Zero();
  q = Q.Identity();
  vel = V.Zero();
  energy = 100;
  shield = 100;
  hull = 100;
  throttle = 0;
  stage = 0;
  time = 0;
  hit = 0;
  nearest = Infinity;
  boosting = false;
  get target() {
    return route[this.stage];
  }
  get distance() {
    return V.Distance(this.pos, this.target.pos);
  }
  get dockable() {
    return (
      isDock(this.stage) &&
      this.distance <= this.target.radius &&
      this.vel.length() < 35
    );
  }
  get speed() {
    return this.vel.length();
  }
  get forward() {
    return V.Forward().applyRotationQuaternion(this.q);
  }
  tick({ keys, x, y }: FlightInput): GameState {
    this.time += step;
    this.hit = Math.max(0, this.hit - step);
    const pressed = (k: Action) => Number(keys.has(k));
    const assist = keys.has("assist");
    const dock = isDock(this.stage);
    if (assist) {
      const relative = this.target.pos
        .subtract(this.pos)
        .normalize()
        .applyRotationQuaternion(this.q.conjugate());
      x = Math.atan2(relative.x, relative.z) * 2.8;
      y = -Math.asin(Math.min(1, Math.max(-1, relative.y))) * 2.8;
    }
    const rate = (ship.turn * step) / Math.max(1, Math.hypot(x, y));
    this.q
      .multiplyInPlace(
        Q.RotationYawPitchRoll(
          x * rate,
          y * rate,
          (pressed("rollL") - pressed("rollR")) * step * 2,
        ),
      )
      .normalize();
    const forward = this.forward;
    const aligned =
      V.Dot(forward, this.target.pos.subtract(this.pos).normalize()) > 0.9;
    if (assist)
      this.throttle = aligned
        ? Math.min(
            ship.speed,
            Math.max(0, (this.distance - (dock ? 45 : 0)) * 0.78),
          )
        : 0;
    else
      this.throttle = Math.max(
        0,
        Math.min(
          ship.speed,
          this.throttle +
            (pressed("forward") - 1.6 * pressed("brake")) * ship.thrust * step,
        ),
      );
    this.boosting = keys.has("boost") && this.energy > 1 && !assist;
    this.energy = Math.min(
      100,
      Math.max(0, this.energy + (this.boosting ? -31 : 13) * step),
    );
    if (assist || !keys.has("drift")) {
      const strafe = assist ? 0 : (pressed("right") - pressed("left")) * 56;
      const goal = forward
        .scale(this.boosting ? ship.boost : this.throttle)
        .add(V.Right().applyRotationQuaternion(this.q).scale(strafe));
      V.LerpToRef(this.vel, goal, step * 4, this.vel);
    }
    this.pos.addInPlace(this.vel.scale(step));
    this.nearest = Infinity;
    for (const body of obstacles) {
      const gap = V.Distance(this.pos, body.pos) - body.radius - ship.radius;
      this.nearest = Math.min(gap, this.nearest);
      if (gap >= 0) continue;
      const normal = this.pos.subtract(body.pos).normalize();
      this.pos.addInPlace(normal.scale(1 - gap));
      const impact = Math.max(0, -V.Dot(this.vel, normal));
      this.vel.addInPlace(normal.scale(1.45 * impact));
      this.throttle = 0;
      if (impact > 3 && this.hit === 0) {
        this.hit = 2.5;
        this.shield -= 10 + impact * 0.42;
        this.hull = Math.max(0, this.hull + Math.min(0, this.shield));
        this.shield = Math.max(0, this.shield);
      }
    }
    if (!this.hit) this.shield = Math.min(100, this.shield + step * 4);
    if (!this.hull) return "lost";
    if (!dock && this.distance <= this.target.radius) this.stage++;
    else if (this.dockable && keys.has("dock")) return "success";
    return "flight";
  }
}
