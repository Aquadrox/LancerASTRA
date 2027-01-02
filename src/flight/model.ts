import { yieldToNoria } from "./noria";
import { rechargeLoss } from "./mist";
import { yieldToTraffic } from "./traffic";
import { inspection } from "./inspection";
import { obstacle, planBypass, type Bypass } from "./bypass";
import { contactTime, horizon, minApproachSpeed } from "./alerts";
import { rallyLimit, cruiseLimit, wings, type Group } from "./formation";
import {
  objective,
  sites,
  signals,
  nearbySignal,
  localBodies,
  stationRadius,
  nearRoute,
  field,
  tessaPosition,
  tessaVelocity,
  type Network,
  type Navigation,
  type Haul,
} from "./atlas";
import { crossGate, leaveLane, laneSpeed } from "./lane";
import { arcAt, cruiseRate } from "./escortRoutes";
import { sign } from "./escort";
import { advance, routePosition, type Courier } from "./convoy";
import type { Kit } from "./equipment";
import { destination, refinery, wreck, ports, type Freight } from "./freight";
import type { Legacy, Run } from "./expedition";
import type { Snapshot, SectorSave } from "./checkpoint";
import { random } from "./random";
export { random } from "./random";
import { Thruster } from "./thruster";
import { craftOf, type Craft } from "./fleet";
import { Encounter, patrol } from "./combat";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
export const step = 1 / 60;
export const travelFrames = 600,
  travelSpeed = 2200;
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
  cycle: "Tab",
  weapon: "KeyR",
  ability: "KeyC",
  market: "KeyB",
  wing: "KeyV",
  atlas: "KeyN",
  journal: "KeyJ",
  priorities: "KeyT",
  rally: "KeyY",
  spacing: "KeyX",
  berth: "KeyK",
  travel: "KeyL",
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
  cycle: "Cible suivante",
  weapon: "Arme / Impulsion",
  ability: "Compétence / Signal",
  market: "Marché et contrats",
  wing: "Voie rapide / Ailier",
  atlas: "Carte stellaire",
  journal: "Missions et journal",
  priorities: "Changer d’objectif",
  rally: "Rappeler l’escouade",
  spacing: "Espacement des ailiers",
  berth: "Sas de station",
  travel: "Moteur de voyage",
};
export type GameSettings = {
  language?: "fr" | "en";
  stable?: boolean;
  contrast?: boolean;
  toggleGuide?: boolean;
  quality: "Auto" | "Éco" | "Standard" | "Ultra";
  volume: number;
  mix?: import("./mix").Mix;
  muted: boolean;
  layout: "AZERTY" | "QWERTY";
  sensitivity: number;
  fps: boolean;
  handling: "Souple" | "Direct";
  keys: typeof bindings;
};
export const defaults: GameSettings = {
  quality: "Auto",
  volume: 45,
  muted: false,
  layout: "AZERTY",
  sensitivity: 1,
  fps: false,
  handling: "Souple",
  keys: bindings,
};
export type SaveGame = {
  version: 1;
  settings: GameSettings;
  completed: number;
  best: number;
  victories?: number;
  combatBest?: number;
  legacy?: Legacy;
  run?: Run;
  snapshot?: Snapshot;
  sector?: SectorSave;
};
export type GameState =
  | "menu"
  | "flight"
  | "pause"
  | "success"
  | "lost"
  | "berth"
  | "tessa"
  | "priorities"
  | "journal"
  | "atlas"
  | "market"
  | "expedition";
export type FlightInput = {
  toggleGuide?: boolean;
  cruise: boolean;
  // Transient instruments. Neither a pilot input nor a saved route.
  turnDegrees?: number;
  obstacleCenter?: V;
  travel?: { manual: boolean; frames: number; axis?: V; target?: V };
  bypass?: Bypass;
  keys: Set<Action>;
  x: number;
  y: number;
  pointerX: number;
  pointerY: number;
  aimX: number;
  aimY: number;
  tap: boolean;
  fire: boolean;
  missile: boolean;
  direct: boolean;
};
export const newInput = (): FlightInput => ({
  keys: new Set(),
  cruise: false,
  x: 0,
  y: 0,
  pointerX: 0,
  pointerY: 0,
  aimX: 0,
  aimY: 0,
  tap: false,
  fire: false,
  missile: false,
  direct: false,
});
const collisionRadius = 4;
export const route = [
  { name: "Balise 01", pos: new V(0, 0, 500), radius: 68 },
  { name: "Balise 02", pos: new V(194, 64, 1000), radius: 68 },
  { name: "Balise 03", pos: new V(130, -55, 1570), radius: 68 },
  { name: "Point d’observation", pos: new V(-275, 15, 1920), radius: 94 },
  { name: "Station Khepri", pos: new V(0, 0, -94), radius: 102 },
];
export const station = new V(0, 0, -220);
export const isDock = (i: number) => i === route.length - 1;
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
  // Two flanks leave a clear combat lane through the adjacent patrol sector.
  for (let i = 0; i < 190; i++) {
    const pos = patrol.add(
      new V(
        (i % 2 ? 1 : -1) * (470 + rand() * 890),
        rand() * 1100 - 550,
        rand() * 2100 - 600,
      ),
    );
    const radius = rand() ** 2 * 56 + 10;
    if (!rocks.some((a) => V.Distance(a.pos, pos) < radius + a.radius))
      rocks.push({ pos, radius });
  }
  return rocks;
}
export const rocks = course();
// Keep approaches to the optional salvage site clear, even if the pilot
// leaves the main lane halfway. Training and combat keep the original belt.
export function onLane(p: V, r: number) {
  if (nearRoute(p, r, [...sites.khepri, signals.khepri])) return true;
  if (p.z >= -330 && p.z <= 2250 && Math.hypot(p.x, p.y) < r + 205) return true;
  const t = Math.max(0, Math.min(1, p.x / wreck.pos.x));
  const minZ = ports.khepri.pos.z * (1 - t) + wreck.pos.z * t;
  const maxZ = ports.nacre.pos.z * (1 - t) + wreck.pos.z * t;
  const gap = Math.max(0, minZ - p.z, p.z - maxZ);
  return (
    Math.hypot(p.x - t * wreck.pos.x, p.y - t * wreck.pos.y, gap) < r + 150
  );
}
export const sectorRocks = rocks.filter((o) => !onLane(o.pos, o.radius));
const sectorObstacles = [
  { pos: station, radius: 105 },
  refinery,
  ...sites.khepri
    .filter((p) => stationRadius(p))
    .map((p) => ({ pos: p.pos, radius: stationRadius(p) })),
  { pos: wreck.pos, radius: 34 },
  ...sectorRocks,
];
export const obstacles = [{ pos: station, radius: 105 }, ...rocks];
export function blocked(a: V, b: V) {
  const length = V.Distance(a, b);
  return obstacles.some(
    (o) =>
      V.DistanceSquared(a, o.pos) < (o.radius + length) ** 2 &&
      segmentGap(o.pos, a, b) <= o.radius,
  );
}
export function curve(v: number, sensitivity: number) {
  const t = Math.max(0, (Math.abs(v) - 0.035) / 0.965);
  return Math.sign(v) * (0.47 * t + 1.18 * t * t) * sensitivity;
}
// One circular neutral zone in screen pixels. Keep the pointer used by the guns independent.
export function steering(
  x: number,
  y: number,
  aspect: number,
  sensitivity: number,
) {
  const u = x * Math.max(1, aspect),
    v = y * Math.max(1, 1 / aspect);
  const radius = Math.hypot(u, v);
  const gain =
    radius > 0
      ? Math.min(1, curve(Math.min(radius, 1), sensitivity)) / radius
      : 0;
  return { x: u * gain, y: v * gain };
}
export function turnResponse(current: number, goal: number, guided: boolean) {
  // Settle quickly on release and brake before crossing into a reverse turn.
  const rate = guided
    ? 16
    : current * goal < 0
      ? 24
      : Math.abs(goal) < Math.abs(current)
        ? 22
        : 12;
  return current + (goal - current) * (1 - Math.exp(-step * rate));
}
export class ShipState {
  noriaDeparture?: number;
  noriaGreetingAt?: number;
  get noriaInService() {
    return (
      this.noriaDeparture !== undefined && this.time - this.noriaDeparture >= 6
    );
  }
  noriaHeardAt?: number;
  stable = false;
  moored?: boolean;
  express?: import("./express").Express;
  fight?: Encounter;
  freight?: Freight;
  perks?: ReturnType<typeof import("./atlas").technology>;
  group?: Group;
  nav?: Navigation;
  haul?: Haul;
  get abroad() {
    return !!this.nav && this.nav.system !== "khepri";
  }
  get debris() {
    return this.nav && this.abroad
      ? field(this.nav)
      : this.freight
        ? sectorRocks
        : rocks;
  }
  get bodies() {
    return this.nav && this.abroad
      ? localBodies(this.nav)
      : this.freight
        ? sectorObstacles
        : obstacles;
  }
  courier?: Courier;
  kit?: Kit;
  drive: Thruster;
  get specs() {
    return craftOf(this.craft);
  }
  constructor(
    combat = false,
    drive = craftOf().drive,
    readonly craft: Craft = "vanguard",
  ) {
    this.shield = this.specs.shield;
    this.drive = new Thruster(drive);
    if (combat) {
      this.fight = new Encounter();
      this.pos.copyFrom(patrol);
    }
  }
  spin = V.Zero();
  bank = 0;

  get fov() {
    return this.stable ? 1.08 : 1.03 + Math.min(400, this.speed) * 0.00092;
  }
  get chase() {
    return new V(
      0,
      4.4,
      this.stable ? -22 : -20.5 - Math.min(400, this.speed) * 0.019,
    );
  }
  view(q = this.q) {
    if (this.stable) return q;
    return q.multiply(
      Q.RotationYawPitchRoll(
        -this.spin.x * 0.036,
        -this.spin.y * 0.035,
        this.bank * 0.14,
      ),
    );
  }
  damage(value: number) {
    this.hit = 2.5;
    const loss = value * (this.fight?.mods?.resistance ?? 1);
    if (this.fight?.gunnery)
      this.fight.gunnery.damage += Math.min(this.shield + this.hull, loss);
    const before = this.hull;
    this.shield -= loss;
    this.hull = Math.max(0, this.hull + Math.min(0, this.shield));
    if (this.fight?.hullDamage !== undefined)
      this.fight.hullDamage += before - this.hull;
    this.shield = Math.max(0, this.shield);
  }
  pos = V.Zero();
  q = Q.Identity();
  vel = V.Zero();
  get energy() {
    return this.drive.percent;
  }
  shield = 100;
  hull = 100;
  throttle = 0;
  stage = 0;
  time = 0;
  hit = 0;
  nearest = Infinity;
  contact = Infinity;
  collisionAt?: number;
  guidanceStop?: number;
  get waitingForBypass() {
    return (
      this.guidanceStop !== undefined &&
      (this.nav?.system === "oris" || this.nav?.system === "lyr")
    );
  }
  // Legacy cargo retains the original static exit fields.
  get customs() {
    if (!this.nav || this.haul?.kind !== "sealed") return false;
    if (this.haul.watch) return inspection(this)?.inside ?? false;
    return sites[this.nav.system].some(
      (g) =>
        g.to &&
        V.DistanceSquared(g.pos, this.pos) < 465 ** 2 &&
        V.Dot(g.pos.subtract(this.pos), this.vel) > 0,
    );
  }
  get boosting() {
    return this.drive.active;
  }
  get target() {
    if (this.nav) return objective(this.nav);
    return this.freight
      ? destination(this.freight)
      : (this.fight?.goal ?? route[this.stage]);
  }
  get distance() {
    return V.Distance(this.pos, this.target.pos);
  }
  reachFor(site: ReturnType<typeof objective>) {
    if (
      this.perks?.scanner &&
      ["scan", "wreck", "signal", "secret"].includes(site.action ?? "")
    )
      return 180;
    return site.radius;
  }
  get reach() {
    return this.nav ? this.reachFor(objective(this.nav)) : this.target.radius;
  }
  get dockable() {
    return (
      !this.courier?.escort &&
      (this.freight || isDock(this.stage)) &&
      this.distance <= this.reach &&
      this.vel.length() < 35
    );
  }
  get speed() {
    return this.vel.length();
  }
  // The brake can be tapped and released between two simulation ticks.
  cancelTravel(input: FlightInput) {
    if (input.travel?.axis && this.speed > this.specs.speed)
      this.vel.normalize().scaleInPlace(this.specs.speed);
    input.travel = undefined;
  }
  get forward() {
    return V.Forward().applyRotationQuaternion(this.q);
  }
  // A departure can point straight through the dock. Steer around its hull
  // until the outgoing leg clears it. Only inspect nearby station sites, not
  // the whole asteroid belt, and never override manual control.
  private departureHeading(target: V) {
    if (!this.freight) return;
    for (const site of sites[this.nav?.system ?? "khepri"]) {
      const body =
        site.action === "outpost"
          ? sectorObstacles[0]
          : site.action === "forge"
            ? refinery
            : undefined;
      const radius = body?.radius ?? stationRadius(site);
      const center = body?.pos ?? site.pos;
      if (!radius || site.pos.equals(target)) continue;
      if (V.DistanceSquared(this.pos, center) > (radius + 120) ** 2) continue;
      const outward = this.pos.subtract(center).normalize();
      const direction = target.subtract(this.pos).normalize();
      const dot = V.Dot(direction, outward);
      if (
        dot >= 0 ||
        segmentGap(center, this.pos, target) > radius + collisionRadius + 24
      )
        continue;
      let tangent = direction.subtract(outward.scale(dot));
      if (tangent.lengthSquared() < 0.0001)
        tangent = V.Cross(
          outward,
          Math.abs(outward.y) < 0.9 ? V.Up() : V.Right(),
        );
      return tangent.normalize().add(outward.scale(0.45)).normalize();
    }
  }
  tick(input: FlightInput, network?: Network): GameState {
    let { keys, x, y } = input;
    this.time += step;
    this.hit = Math.max(0, this.hit - step);
    const pressed = (k: Action) => Number(keys.has(k));
    input.turnDegrees = undefined;
    input.obstacleCenter = undefined;
    // A held assist must yield to manual controls too. Require a new press
    // to resume so releasing the brake never silently re-engages guidance.
    if (
      this.freight &&
      !this.courier?.escort &&
      keys.has("assist") &&
      keys.size > 1
    )
      keys.delete("assist");
    if (input.cruise && (!this.freight || keys.size > 0)) input.cruise = false;
    if (
      this.freight?.lane &&
      (this.freight.detour ||
        this.courier?.escort ||
        this.hit ||
        keys.size > Number(keys.has("assist")))
    )
      leaveLane(this);
    const lane = !!this.freight?.lane;
    if (
      this.group?.rallyUntil &&
      (this.time >= this.group.rallyUntil ||
        lane ||
        this.courier?.escort ||
        keys.has("boost") ||
        keys.has("drift") ||
        keys.has("forward") ||
        keys.has("brake"))
    ) {
      // Manual braking must start at the actual speed, never at the higher
      // cruise setting saved before the temporary rally limit.
      if (keys.has("brake"))
        this.throttle = Math.min(this.throttle, this.speed);
      this.group.rallyUntil = undefined;
    }
    const watch = this.haul?.kind === "sealed" ? this.haul.watch : undefined;
    if (
      watch?.bend &&
      this.nav &&
      !this.guidanceStop &&
      !input.bypass &&
      this.nav?.index === inspection(this)?.route.gate
    ) {
      if (!input.cruise) this.throttle = 0;
      input.bypass = {
        points: [V.FromArray(watch.bend)],
        index: 0,
        customs: true,
      };
    }
    if (input.bypass?.customs) {
      if (keys.size || !this.nav || !watch?.bend) input.bypass = undefined;
    } else if (!this.waitingForBypass) input.bypass = undefined;
    else if (keys.size || lane || this.courier?.escort || this.dockable) {
      this.guidanceStop = undefined;
      input.bypass = undefined;
    } else if (!input.cruise) {
      // Pausing or loading a save never re-engages guidance. Recalculate
      // from rest rather than persisting stale waypoints in a checkpoint.
      this.throttle = 0;
      if (this.speed < 1 && !input.bypass) {
        const points = planBypass(this);
        if (points) input.bypass = { points, index: 0 };
        else this.guidanceStop = undefined;
      }
    }
    const bypass = input.cruise ? input.bypass : undefined;
    let waypoint = bypass?.points[bypass.index];
    if (
      bypass &&
      waypoint &&
      V.DistanceSquared(this.pos, waypoint) < 6 ** 2 &&
      this.speed < 12
    ) {
      waypoint = bypass.points[++bypass.index];
      if (!waypoint) {
        this.guidanceStop = undefined;
        input.bypass = undefined;
      }
    }
    const assist = lane || keys.has("assist") || input.cruise;
    const targetPos = this.target.pos;
    // On oblique arrivals from behind Nacre, line up on the outer edge
    // of the platform before switching to the normal docking marker.
    const aim =
      waypoint ??
      (assist &&
      this.freight &&
      !this.abroad &&
      targetPos.equals(ports.nacre.pos) &&
      this.pos.z > targetPos.z &&
      segmentGap(refinery.pos, this.pos, targetPos) < refinery.radius + 22
        ? targetPos.add(new V(0, 0, -72))
        : targetPos);
    const convoy = this.courier?.escort && assist ? this.courier : undefined;
    const slot =
      convoy &&
      routePosition(convoy).add(new V(-convoy.offset, -10, -sign(convoy) * 86));
    const dock = !!this.freight || isDock(this.stage);
    const departure =
      assist && !lane && !convoy ? this.departureHeading(aim) : undefined;
    // A long guided leg spools up while steering. Manual travel locks the
    // current nose only after the full countdown, with no waypoint required.
    const distance = this.freight ? V.Distance(this.pos, aim) : 0;
    const manual = !!input.travel?.manual && !assist;
    const running = !!input.travel?.axis;
    if (
      !this.freight ||
      lane ||
      convoy ||
      this.hit ||
      this.group?.rallyUntil ||
      this.courier?.escort ||
      keys.has("brake") ||
      keys.has("boost") ||
      keys.has("drift") ||
      this.contact <= 0.6 ||
      !(
        manual ||
        (assist &&
          !departure &&
          distance > (running ? 860 : input.travel ? 1450 : 3000))
      )
    ) {
      this.cancelTravel(input);
    } else {
      if (
        !input.travel ||
        input.travel.manual !== manual ||
        (!manual && !input.travel.target?.equals(aim))
      ) {
        this.cancelTravel(input);
        input.travel = {
          manual,
          frames: 0,
          target: manual ? undefined : aim.clone(),
        };
      }
      const drive = input.travel;
      if (drive.frames < travelFrames) drive.frames++;
      if (
        !drive.axis &&
        drive.frames === travelFrames &&
        (manual ||
          V.Dot(this.forward, aim.subtract(this.pos).normalize()) > 0.99999)
      ) {
        const direction = manual
          ? this.forward
          : aim.subtract(this.pos).normalize();
        // A stationary pilot has no predicted contact yet. Check the first
        // high-speed segment before leaving normal flight.
        if (
          obstacle(
            this.pos,
            this.pos.add(direction.scale(400)),
            this.bodies,
            manual ? this.pos : aim,
          )
        )
          input.travel = undefined;
        else drive.axis = direction;
      }
    }
    const axis = input.travel?.axis;
    const guiding = !!this.freight && assist && !convoy && !lane;
    if (assist) {
      const goal =
        slot && convoy
          ? convoy.escort?.route === "aurore"
            ? arcAt(slot.z + sign(convoy) * 165)
            : slot.add(new V(0, 0, sign(convoy) * 165))
          : aim;
      const relative = (
        departure ?? goal.subtract(this.pos).normalize()
      ).applyRotationQuaternion(this.q.conjugate());
      // Steer in the plane containing nose and target, including a target
      // above and behind us. Keep the old steering for combat and escorts.
      const lateral = Math.hypot(relative.x, relative.y);
      if (guiding && lateral > 1e-5) {
        const gain = (2.8 * Math.atan2(lateral, relative.z)) / lateral;
        x = relative.x * gain;
        y = -relative.y * gain;
      } else {
        x = Math.atan2(relative.x, relative.z) * 2.8;
        y = -Math.asin(Math.min(1, Math.max(-1, relative.y))) * 2.8;
      }
    }
    const max = Math.max(1, Math.hypot(x, y));
    const turn = new V(
      (x / max) * this.specs.turn,
      (y / max) * this.specs.turn,
      (pressed("rollL") - pressed("rollR")) * 2.15,
    );
    // Ease in, then settle more quickly for fine corrections around the reticle.
    const blend = (v: number, goal: number) =>
      input.direct ? goal : turnResponse(v, goal, assist);
    this.spin.set(
      blend(this.spin.x, turn.x),
      blend(this.spin.y, turn.y),
      blend(this.spin.z, turn.z),
    );
    if (axis) this.spin.setAll(0);
    this.q
      .multiplyInPlace(
        Q.RotationYawPitchRoll(
          this.spin.x * step,
          this.spin.y * step,
          this.spin.z * step,
        ),
      )
      .normalize();
    const tilt = axis
      ? 0
      : -this.spin.x * 0.28 + (pressed("left") - pressed("right")) * 0.23;
    this.bank +=
      ((input.direct ? 0 : tilt) - this.bank) * (1 - Math.exp(-step * 6));
    const forward = this.forward;
    const alignment = V.Dot(
      forward,
      departure ?? aim.subtract(this.pos).normalize(),
    );
    const aligned = alignment > (bypass ? 0.997 : departure ? 0.98 : 0.9);
    const pivot = guiding && !axis && !aligned;
    if (pivot)
      input.turnDegrees = Math.round(
        (Math.acos(Math.max(-1, alignment)) * 180) / Math.PI,
      );
    if (assist)
      this.throttle = aligned
        ? Math.min(
            this.specs.speed,
            Math.max(
              0,
              (this.distance -
                (this.fight?.focus
                  ? 120
                  : this.nav
                    ? 55
                    : this.freight?.detour
                      ? 76
                      : dock
                        ? 45
                        : 0)) *
                0.78,
            ),
          )
        : 0;
    else
      this.throttle = Math.max(
        0,
        Math.min(
          this.specs.speed,
          this.throttle +
            (pressed("forward") - 1.6 * pressed("brake")) *
              this.specs.thrust *
              step,
        ),
      );
    if (waypoint)
      this.throttle = aligned
        ? Math.min(78, V.Distance(this.pos, waypoint) * 1.5)
        : 0;
    if (guiding && aligned && !waypoint && !departure) {
      // Feed thrust back progressively after a turn.
      this.throttle *= Math.min(1, (alignment - 0.9) / 0.08);
    }
    if (assist && this.fight?.arrival) this.throttle = 0;
    if (departure) this.throttle = Math.min(58, this.throttle);
    // Brake on approach using the same damped velocity control as normal guidance.
    if (lane && aligned)
      this.throttle = Math.min(
        laneSpeed,
        Math.max(0, (this.distance - 55) * 1.05),
      );
    if (slot && convoy) {
      const offset = sign(convoy) * (slot.z - this.pos.z);
      this.throttle = Math.max(
        0,
        Math.min(
          this.specs.speed,
          (convoy.paused
            ? 0
            : convoy.escort?.route === "aurore"
              ? cruiseRate(convoy)
              : 76) +
            offset * 1.25,
          (this.distance - 40) * 0.84,
        ),
      );
    }
    const cargo = network?.convoy;
    if (
      assist &&
      aligned &&
      this.nav?.system === "oris" &&
      this.nav.index === 0 &&
      network &&
      cargo &&
      cargo.remaining > 18 &&
      cargo.cover !== undefined &&
      cargo.cover < 8
    ) {
      const along = V.Dot(
        tessaPosition(network, this.time).subtract(this.pos),
        forward,
      );
      this.throttle = Math.min(
        this.throttle,
        Math.max(
          0,
          (cargo.paused ? 0 : tessaVelocity.length()) + (along - 56) * 1.2,
        ),
      );
    }
    if (this.group?.sync && !lane && !convoy)
      this.throttle = Math.min(this.throttle, cruiseLimit(this.group));
    const silent = this.haul?.kind === "sealed" && this.haul.quiet;
    if (silent) this.throttle = Math.min(62, this.throttle);
    this.drive.tick(
      keys.has("boost"),
      !silent && !assist && !keys.has("drift"),
      step,
    );
    if (
      this.haul?.kind === "sealed" &&
      this.haul.trace < 1 &&
      this.customs &&
      this.speed > 72
    ) {
      const factor = (this.perks?.stealth ? 0.35 : 1) * (this.boosting ? 2 : 1);
      this.haul = {
        ...this.haul,
        trace: Math.min(1, this.haul.trace + (step * factor) / 2.6),
      };
    }
    const anomaly = nearbySignal(this);
    if (anomaly === "solis" && this.drive.cooling > 0)
      this.drive.cooling = Math.max(0, this.drive.cooling - step);
    if (this.nav && this.perks?.coolant && this.drive.cooling > 0)
      this.drive.cooling = Math.max(0, this.drive.cooling - step * 0.2);
    if (assist || !keys.has("drift")) {
      const strafe =
        assist && !this.fight
          ? 0
          : (pressed("right") - pressed("left")) *
            this.specs.strafe *
            (this.fight?.mods?.strafe ?? 1);
      // Slow down temporarily without overwriting the pilot's throttle.
      const speed = this.group?.rallyUntil
        ? Math.min(this.throttle, rallyLimit)
        : this.throttle;
      const goal = forward
        .scale(this.boosting ? this.drive.spec.boostSpeed : speed)
        .add(V.Right().applyRotationQuaternion(this.q).scale(strafe));
      // During a customs pass, guidance keeps aiming at the enemy but leaves
      // the entire scan axis to the pilot, even when the target crosses it.
      if (assist && this.fight?.scan && this.fight.scan.cleared === undefined)
        goal.x = strafe;
      V.LerpToRef(
        this.vel,
        goal,
        1 -
          Math.exp(
            -step * (assist || input.direct ? 4 : pressed("brake") ? 5 : 3.25),
          ),
        this.vel,
      );
    }
    if (axis) this.vel.copyFrom(axis).scaleInPlace(travelSpeed);
    const previousZ = this.pos.z;
    this.pos.addInPlace(this.vel.scale(step));
    if (lane) crossGate(this, previousZ);
    if (this.freight && this.courier) {
      advance(this, step, input);
      input.tap = false;
    }
    if (this.freight) yieldToTraffic(this);
    if (this.freight) yieldToNoria(this, network);
    this.nearest = Infinity;
    this.contact = Infinity;
    const speed2 = this.vel.lengthSquared();
    // Guidance stops at each bend. A rock beyond that stop is not on
    // this leg, but always include the distance needed for damped braking.
    const speed = Math.sqrt(speed2);
    // During a guided pivot the engines already command zero speed.
    // With damping of 4/s, residual drift is at most speed/4. Include
    // an extra margin and recompute every tick as thrust returns.
    let lookAhead = speed < minApproachSpeed ? 0 : speed * horizon;
    if (pivot && !this.throttle)
      lookAhead = Math.min(lookAhead, speed * 0.32 + 3);
    else if (waypoint)
      lookAhead = Math.min(
        lookAhead,
        Math.max(speed * 0.35, V.Distance(this.pos, waypoint)),
      );
    // Guidance slows down toward the selected dock. Don't project cruising
    // speed through its centre while there is still room for damped braking.
    let docking;
    if (assist && this.freight && !departure && !convoy) {
      const target = this.target;
      // Khepri and Nacre have approach markers offset from the solid hull.
      docking =
        target.name === ports.khepri.name
          ? station
          : target.name === ports.nacre.name
            ? refinery.pos
            : target.pos;
    }
    for (const body of this.bodies) {
      const distance2 = V.DistanceSquared(this.pos, body.pos);
      const radius = body.radius + collisionRadius;
      if (
        lookAhead &&
        distance2 <= (lookAhead + radius) ** 2 &&
        (body.pos !== docking || distance2 <= (radius + 0.32 * speed) ** 2)
      ) {
        const contact = contactTime(this, body.pos, radius, distance2, speed2);
        if (contact < this.contact && contact * speed <= lookAhead) {
          this.contact = contact;
          input.obstacleCenter = body.pos;
        }
      }
      if (distance2 >= (this.nearest + radius) ** 2) continue;
      const gap = Math.sqrt(distance2) - body.radius - collisionRadius;
      this.nearest = Math.min(gap, this.nearest);
      if (!Number.isFinite(this.contact)) input.obstacleCenter = body.pos;
      if (gap >= 0) continue;
      const normal = this.pos.subtract(body.pos).normalize();
      this.pos.addInPlace(normal.scale(1 - gap));
      const impact = Math.max(0, -V.Dot(this.vel, normal));
      this.vel.addInPlace(normal.scale(1.45 * impact));
      this.throttle = 0;
      if (impact > 3 && this.hit === 0) {
        this.collisionAt = this.time;
        this.damage(10 + impact * 0.42);
      }
    }
    if (this.group) {
      if (axis) {
        for (const member of this.group.members) {
          member.p[0] += this.vel.x * step;
          member.p[1] += this.vel.y * step;
          member.p[2] += this.vel.z * step;
        }
      } else wings(this, step, network, !!waypoint);
    }
    if (this.nav && !this.hit && this.hull > 0 && this.hull < 100) {
      const repair =
        (anomaly === "oris" ? 2 : 0) + Number(!!this.perks?.repair);
      this.hull = Math.min(100, this.hull + step * repair);
    }
    if (!this.hit && !this.fight?.evasion)
      this.shield = Math.min(
        this.specs.shield,
        this.shield +
          step *
            ((this.nav && this.perks?.shield ? 5 : 4) +
              (anomaly === "lyr" ? 10 : anomaly === "khepri" ? 6 : 0)) *
            (anomaly === "umbra" ? 3 : 1) *
            (this.nav?.system === "voile" && anomaly !== "voile"
              ? 1 - rechargeLoss(this.pos)
              : 1) *
            (this.fight?.mods?.regen ?? 1) *
            (this.fight?.sector?.anomaly === 1 ? 0.5 : 1),
      );
    if (!this.hull) return "lost";
    if (this.fight) return this.fight.tick(this, input, blocked);
    if (this.freight) {
      if (lane && (this.dockable || this.hit)) leaveLane(this);
      // Stop held and one-click guidance alike on a real obstruction.
      if (guiding && !departure && this.contact <= 0.6) {
        input.cruise = false;
        keys.delete("assist");
        input.turnDegrees = undefined;
        this.throttle = 0;
        input.bypass = undefined;
        this.guidanceStop = this.time;
      }
      // Brake within reach. Leave the docking decision to the pilot.
      if (input.cruise && (this.dockable || this.hit > 2.45)) {
        input.bypass = undefined;
        this.guidanceStop = undefined;
        input.cruise = false;
        this.throttle = 0;
      }
      if (watch?.bend && !input.bypass?.customs && this.haul?.kind === "sealed")
        this.haul = { ...this.haul, watch: { ...watch, bend: undefined } };
      if (
        !this.abroad &&
        !this.freight.discovered &&
        !this.freight.salvaged &&
        V.DistanceSquared(this.pos, wreck.pos) < 675 ** 2
      )
        this.freight = { ...this.freight, discovered: true };
      return "flight";
    }
    if (!dock && this.distance <= this.target.radius) this.stage++;
    else if (this.dockable && keys.has("dock")) return "success";
    return "flight";
  }
}
