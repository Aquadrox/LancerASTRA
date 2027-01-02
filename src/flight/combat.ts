import {
  arrivalDelay,
  entryPoint,
  mantaId,
  prepareVolley,
  safeEntry,
  volleyRays,
  volleyDelay,
  type Volley,
} from "./manta";

import { scanSeconds, tickScan, type Scan } from "./pax";
import { magazine } from "./fleet";
import { catalogue, type Weapon } from "./equipment";
import {
  skills,
  skillInfo,
  phaseModes,
  repairModes,
  siphonModes,
  jamModes,
  ruptureModes,
  type Skill,
} from "./talents";
import { intercept, solution } from "./aim";
import type { Sector, Loadout } from "./expedition";
import { emptyGunnery, type AimMode, type Gunnery } from "./gunnery";
import { random } from "./random";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { FlightInput, ShipState } from "./model";

// A separate patrol sector, clear of the training circuit.
export const patrol = new V(2400, 0, 0);
export const interceptSeconds = 26;
export function convoyFlyby(time: number) {
  return patrol.add(new V(-115 + time * 11, -34, 136 + time * 17));
}
const dt = 1 / 60;
export const guns: readonly Weapon[] = [catalogue.twin, catalogue.heavy];
export const shotLife = 1.75;
export const beamCharge = 1.35;
export const missileSpeed = 380;
function opponent(id: number, x: number, y: number, z: number) {
  const boss = id === 3,
    max = boss ? 560 : 108;
  return {
    id,
    boss,
    elite: false,
    name: boss ? "Le Briseur" : "Épervier 0" + (id + 1),
    pos: patrol.add(new V(x, y, z)),
    vel: V.Zero(),
    radius: boss ? 34 : 14,
    hp: max,
    max,
    shot: boss ? 3 : 2.6 + id * 0.82,
    flash: 0,
    bank: 0,
  };
}
export type Enemy = ReturnType<typeof opponent>;
// Use the same encounter clock for movement, weapons and instruments.
// A fighter breaks off briefly, then turns back to cover the next pass.
const breakStart = 4.8,
  breakEnd = 6.25;
export function passClock(time: number, id: number) {
  return (time + 2.7 * id) % 8;
}
function disengaging(pass: number) {
  return pass >= breakStart && pass < breakEnd;
}
export function peelWeight(pass: number) {
  return Math.max(
    0,
    Math.min(1, (pass - breakStart) / 0.42, (breakEnd - pass) / 0.55),
  );
}
export const attackerSeconds = 4,
  aimSeconds = 0.65;
export function fliesPasses(f: Encounter, e: Enemy) {
  return !(
    e.boss ||
    e.elite ||
    e.id === mantaId ||
    f.nadir ||
    f.drill ||
    f.pursuit ||
    f.evasion
  );
}
export function fighterPhase(f: Encounter, e: Enemy, distance: number) {
  if (!fliesPasses(f, e)) return;
  const pass = passClock(f.time, e.id);
  if (disengaging(pass)) return "break";
  if (
    distance <= 850 &&
    e.shot <= aimSeconds &&
    (pass >= breakEnd || pass + Math.max(e.shot, 0) < breakStart)
  )
    return "aim";
  return pass < breakStart ? "attack" : "return";
}
export type Shot = {
  source?: number;
  aimMode?: AimMode;
  afterHandoff?: boolean;
  tint?: Weapon["tint"] | "drone" | "manta" | "burst" | "sustain";
  pos: V;
  vel: V;
  kind: "laser" | "shell" | "missile" | "hostile" | "plasma";
  damage: number;
  life: number;
  seek?: Enemy;
};
export type Burst = {
  pos: V;
  age: number;
  size: number;
  color: "hit" | "blast" | "repair";
};
export type Pickup = {
  salvage?: number;
  relay?: boolean;
  archive?: Skill;
  pos: V;
  core: boolean;
  name: string;
  radius: number;
};
export type Cue =
  | "rupture"
  | "shoot"
  | "hit"
  | "salvo"
  | "explosion"
  | "loot"
  | "siphon"
  | "lock"
  | "warning"
  | "cannon";
const dot = V.Dot;
function segmentHit(a: V, b: V, p: V, r: number) {
  const v = b.subtract(a),
    t = Math.max(
      0,
      Math.min(1, dot(v, p.subtract(a)) / Math.max(0.001, v.lengthSquared())),
    );
  return V.DistanceSquared(p, a.add(v.scale(t))) < r * r;
}

// Shared by the simulation and render layer. Rebuild the formation from
// encounter time so a checkpoint does not need to store two more transforms.
export function dronePosition(ship: ShipState, time: number, side: number) {
  const phase = time * 1.7;
  return ship.pos.add(
    new V(
      side * (9 + Math.cos(phase)),
      1.5 + side * Math.sin(phase) * 1.5,
      6 + side * 2 * Math.cos(phase),
    ).applyRotationQuaternion(ship.q),
  );
}
export class Encounter {
  gunnery?: Gunnery;
  hullDamage?: number;
  evasion?: import("./evasion").EvasionTrial;
  pursuit?: import("./pursuit").PursuitTrial;
  drill?: import("./range").Trial;
  scan?: Scan;
  enemies = [
    opponent(0, 0, 6, 275),
    opponent(1, -135, 34, 358),
    opponent(2, 155, -41, 385),
  ];
  constructor(
    readonly sector?: Sector,
    readonly mods?: Loadout,
  ) {
    if (!sector) return;
    if (sector.daily) this.gunnery = emptyGunnery();
    if (sector.passage)
      this.scan = {
        stage: sector.passage,
        center: patrol.x,
        remaining: scanSeconds,
      };
    if (sector.storm)
      this.scan = {
        storm: true,
        stage: sector.level === 0 ? 1 : 2,
        center: patrol.x,
        remaining: scanSeconds,
      };
    const rng = random(sector.formation);
    this.enemies = this.enemies.slice(0, sector.count);
    for (const enemy of this.enemies) {
      enemy.pos.addInPlace(
        new V((rng() - 0.5) * 140, (rng() - 0.5) * 145, rng() * 135),
      );
      const heavy = rng() < 0.35;
      enemy.name = (heavy ? "Bastion " : "Épervier ") + "0" + (enemy.id + 1);
      enemy.shot = 2 + rng() * 2 + (mods?.delay ?? 0);
      enemy.hp = enemy.max = Math.round(
        (heavy ? 145 : 95) * (1 + sector.level * 0.19),
      );
    }
    if (sector.elite) {
      const ace = this.enemies[0];
      ace.name = sector.shadow
        ? "Spectre · Élite"
        : (sector.ace ?? "Lynx") + " · Élite";
      ace.elite = true;
      ace.max = ace.hp = Math.round(
        (sector.shadow ? 290 : 205) * (1 + sector.level * 0.18),
      );
      ace.shot = 3.1 + (mods?.delay ?? 0);
      ace.radius = 16;
    }
  }
  // Coordinates stored as plain numbers for IndexedDB. The aim point stops
  // tracking the pilot as soon as the telegraph starts.
  beam?: { source: number; aim: number[]; charge: number; burn: number };
  arrival?: { point: number[]; at: number };
  volley?: Volley;
  nadir?: "approach" | "salvo" | "escort" | "laser" | "cleared";
  get seizureIn() {
    return this.sector?.blockade === undefined
      ? undefined
      : Math.max(0, interceptSeconds - this.time);
  }
  get beacon() {
    return this.sector?.nadir && !this.nadir;
  }
  get arrivalName() {
    return this.nadir === "escort"
      ? "Drone de Nadir"
      : this.nadir
        ? "Nadir"
        : "Manta";
  }
  get total() {
    return this.sector
      ? this.sector.count +
          Number(this.sector.boss) +
          Number(!!this.sector.manta) +
          (this.sector.nadir ? 2 : 0)
      : 4;
  }
  get bossName() {
    if (this.sector?.nadir) return "Nadir";
    if (this.sector?.janus) return "Janus";
    return this.sector?.sentinel
      ? "Le Zénith"
      : !this.sector
        ? "Le Briseur"
        : this.sector.level === 4
          ? "Le Gardien"
          : "Le Ravageur";
  }
  eclipse = false;
  barrierFlash = 0;
  droneDelay = 0;
  droneSide = -1;
  droneState: "En attente" | "Hors portée" | "Obstacle" | "En appui" =
    "En attente";
  // A defensive sector follows the bow, independently of camera lag and bank.
  incoming(s: ShipState, damage: number, direction: V, source?: number) {
    const protectedNow = !!this.activePhase;
    this.evasion?.contact(damage, protectedNow);
    if (protectedNow) return;
    if (
      s.craft === "rempart" &&
      s.shield > 0 &&
      V.Dot(s.forward, direction.normalizeToNew()) >= 0.5
    ) {
      // Only shielded damage benefits. The underlying hull has no free armour.
      const resistance = this.mods?.resistance ?? 1;
      damage -= 0.4 * Math.min(damage, s.shield / (0.6 * resistance));
      this.barrierFlash = 0.32;
    }
    // Remember the approach in ship space at the instant of impact.
    const local = direction
      .normalizeToNew()
      .applyRotationQuaternion(s.q.conjugate());
    const before = s.hull;
    s.damage(damage);
    this.impact = {
      source,
      at: this.time,
      pan: local.x,
      angle: (Math.atan2(local.x, local.z) * 180) / Math.PI,
      vertical: Math.abs(local.y) > 0.87 ? Math.sign(local.y) : 0,
      hull: s.hull < before,
    };
  }
  private support(
    s: ShipState,
    i: FlightInput,
    blocked: (a: V, b: V) => boolean,
  ) {
    this.droneDelay = Math.max(0, this.droneDelay - dt);
    const target = this.focus;
    if (!target || !(i.fire || i.tap)) {
      this.droneState = "En attente";
      return;
    }
    if (V.DistanceSquared(s.pos, target.pos) >= 420 ** 2) {
      this.droneState = "Hors portée";
      return;
    }
    if (this.droneDelay > 0) return;
    const pos = dronePosition(s, this.time, this.droneSide);
    const lead = intercept(pos, target, 650);
    if (blocked(pos, lead) || blocked(s.pos, pos)) {
      this.droneState = "Obstacle";
      this.droneDelay = 0.12;
    } else {
      this.droneState = "En appui";
      this.shots.push({
        pos,
        vel: lead.subtract(pos).normalize().scale(650),
        kind: "laser",
        tint: "drone",
        damage: 9,
        life: 0.85,
      });
      this.droneDelay = 0.36;
    }
    this.droneSide *= -1;
  }
  selected = 0;
  skillUsed = false;
  skillTime = 0;
  salvage?: number;
  relayLog?: boolean;
  archived?: Skill;
  skipArchive = false;
  get archive() {
    return this.pickups.find((p) => p.archive || p.relay || p.salvage);
  }
  get searching() {
    return !this.skipArchive && !!this.archive;
  }
  get abilityInfo() {
    return this.mods?.ability && skillInfo(this.mods.ability, this.mods);
  }
  get activeJam() {
    return this.mods?.ability === "jam" && this.skillTime > 0
      ? jamModes[this.mods.jammer]
      : undefined;
  }
  intercepted = 0;
  private purgeShots() {
    // Keep our missiles, drone rounds and player shots in flight.
    let kept = 0;
    for (const shot of this.shots) {
      if (shot.kind === "plasma" || shot.kind === "hostile") this.intercepted++;
      else this.shots[kept++] = shot;
    }
    this.shots.length = kept;
  }
  get activeRepair() {
    return this.mods?.ability === "repair" && this.skillTime > 0
      ? repairModes[this.mods.nano]
      : undefined;
  }
  repairFlash = 0;
  private restore(s: ShipState, hull: number, shield: number) {
    const beforeHull = s.hull,
      beforeShield = s.shield;
    s.hull = Math.min(100, s.hull + hull);
    s.shield = Math.min(s.specs.shield, s.shield + shield);
    if (this.evasion) {
      this.evasion.rebuilt += s.hull - beforeHull;
      this.evasion.restored += s.shield - beforeShield;
    }
    this.repairFlash = 0.6;
  }
  get activePhase() {
    return this.mods?.ability === "phase" && this.skillTime > 0
      ? phaseModes[this.mods.phaseShift]
      : undefined;
  }
  get activeRupture() {
    return this.mods?.ability === "rupture" && this.skillTime > 0
      ? ruptureModes[this.mods.rupture]
      : undefined;
  }
  siphonFlash = 0;
  shieldGain = 0;
  missileGain = 0;
  // Fixed turret in the exercise. Allow one step for the input to reach the launcher.
  canInterrupt(s: ShipState) {
    const target = this.focus;
    if (
      !this.evasion?.supplying ||
      !this.beam ||
      !target ||
      !this.missiles ||
      this.lock !== 1 ||
      this.reload
    )
      return false;
    return (
      (this.beam.charge - dt) * missileSpeed >
      V.Distance(target.pos, s.pos) - target.radius
    );
  }
  private siphon(s: ShipState) {
    const spec = siphonModes[this.mods!.siphon];
    this.shieldGain = Math.max(
      0,
      Math.min(spec.shield, s.specs.shield - s.shield),
    );
    this.missileGain = Math.max(
      0,
      Math.min(
        spec.missiles,
        magazine(s.craft) + this.mods!.extra - this.missiles,
      ),
    );
    if (!this.shieldGain && !this.missileGain) {
      this.note("Réserve pleine · Siphon disponible", 1.25);
      return false;
    }
    s.shield += this.shieldGain;
    this.missiles += this.missileGain;
    if (this.evasion) {
      this.evasion.restored = this.shieldGain;
      this.evasion.supplied = this.missileGain;
    }
    this.siphonFlash = 1.6;
    return true;
  }
  activate(s: ShipState) {
    const id = this.mods?.ability;
    if (
      !id ||
      !s.hull ||
      !this.enemies.length ||
      this.skillUsed ||
      (this.evasion && !this.evasion.started)
    )
      return false;
    if (id === "salvage" && !this.siphon(s)) return false;
    this.skillUsed = true;
    switch (id) {
      case "rupture":
        this.skillTime = ruptureModes[this.mods!.rupture].seconds;
        break;
      case "phase": {
        const phase = phaseModes[this.mods!.phaseShift];
        this.skillTime = phase.seconds;
        if (phase.shield) {
          const before = s.shield;
          s.shield = Math.min(s.specs.shield, s.shield + phase.shield);
          if (this.evasion) this.evasion.restored = s.shield - before;
        }
        break;
      }
      case "repair": {
        const spec = repairModes[this.mods!.nano];
        this.skillTime = spec.seconds;
        if (!spec.seconds) this.restore(s, spec.hull, spec.shield);
        break;
      }
      case "jam": {
        const spec = jamModes[this.mods!.jammer];
        this.skillTime = spec.seconds;
        if (spec.clear) this.purgeShots();
        if (spec.delay) {
          this.volley = undefined;
          this.beam = undefined;
          for (const e of this.enemies)
            e.shot = Math.max(0, e.shot) + spec.delay;
        }
        break;
      }
    }
    this.events.push(id === "salvage" ? "siphon" : "loot");
    if (id === "salvage") return true;
    this.note(
      id === "rupture" && this.mods?.rupture === "sustain"
        ? "Tir soutenu · Activé"
        : id === "jam" && this.mods?.jammer === "silence"
          ? "Silence radio · Activé"
          : id === "jam" && this.mods?.jammer === "jam"
            ? "Brouillage · Activé"
            : id === "phase" && this.mods?.phaseShift === "phase"
              ? "Déphasage · Activé"
              : this.abilityInfo!.name + " · Activée",
    );
    return true;
  }
  shots: Shot[] = [];
  bursts: Burst[] = [];
  pickups: Pickup[] = [];
  events: Cue[] = [];
  heat = 0;
  hot = false;
  gun = 0;
  get weapon() {
    return (this.mods?.guns ?? guns)[this.gun];
  }
  missiles = 6;
  lock = 0;
  cooldown = 0;
  reload = 0;
  kills = 0;
  recovered = 0;

  time = 0;
  message = "";
  duration = 0;
  hitConfirm = 0;
  lastPan = 0;
  impact?: {
    source?: number;
    at: number;
    pan: number;
    angle: number;
    vertical: number;
    hull: boolean;
  };
  get recentImpact() {
    return this.impact && this.time - this.impact.at < 0.72
      ? this.impact
      : undefined;
  }
  get attacker() {
    const hit = this.impact;
    if (
      this.drill ||
      this.evasion ||
      this.pursuit ||
      hit?.source === undefined ||
      this.time - hit.at >= attackerSeconds
    )
      return;
    return this.enemies.find((e) => e.id === hit.source && e.hp > 0);
  }
  targetAttacker() {
    const enemy = this.attacker;
    if (!enemy || enemy.id === this.selected) return false;
    this.selected = enemy.id;
    this.lock = 0;
    return true;
  }
  // Reinforcements can reuse an id. Orphaned rounds still cause damage.
  private clearSource(id: number) {
    if (this.impact?.source === id)
      this.impact = { ...this.impact, source: undefined };
    for (const shot of this.shots)
      if (shot.source === id) shot.source = undefined;
  }
  get focus() {
    return this.enemies.find((e) => e.id === this.selected);
  }
  get goal() {
    if (this.arrival)
      return {
        pos: V.FromArray(this.arrival.point),
        radius: 0,
        name: this.arrivalName,
      };
    return (
      this.focus ??
      (this.searching ? this.archive! : this.pickups.find((p) => p.core)!)
    );
  }
  splitAt?: number;
  get janusBeam() {
    if (!this.sector?.janus) return false;
    const boss = this.enemies[0];
    return !!boss?.boss && boss.hp <= boss.max / 2;
  }
  get laserPhase() {
    return this.nadir === "laser" || this.janusBeam;
  }
  get warning() {
    return this.focus?.boss && !this.laserPhase && this.focus.shot < 1.2;
  }
  selectNext() {
    if (!this.enemies.length) {
      if (this.archive) this.skipArchive = !this.skipArchive;
      return;
    }
    const idx = this.enemies.findIndex((e) => e.id === this.selected);
    this.selected = this.enemies[(idx + 1) % this.enemies.length].id;
    this.lock = 0;
  }
  note(text: string, seconds = 2) {
    this.message = text;
    this.duration = seconds;
  }
  private strike(s: ShipState, enemy: Enemy, damage: number, where: V) {
    const split = this.sector?.janus && enemy.boss && enemy.hp > enemy.max / 2;
    if (this.evasion?.supplying) this.evasion.interrupt(this);
    else if (this.drill) this.drill.recordHit(damage);
    else if (!this.pursuit) enemy.hp = Math.max(0, enemy.hp - damage);
    if (this.nadir === "salvo" && enemy.boss && enemy.hp <= enemy.max / 2) {
      // Retreat is not a kill. The second phase always starts at half hull.
      enemy.hp = 0;
      this.clearSource(enemy.id);
      this.enemies = [];
      this.events.push("rupture");
      this.nadir = "escort";
      this.queueArrival(s);
      return;
    }
    if (split && enemy.hp && enemy.hp <= enemy.max / 2) {
      this.splitAt = this.time;
      enemy.shot = beamCharge;
      this.events.push("rupture");
      this.note("Janus · Faisceau de rupture", 2);
    }
    this.lastPan = enemy.pos
      .subtract(s.pos)
      .normalize()
      .applyRotationQuaternion(s.q.conjugate()).x;
    if (this.hitConfirm <= 0) this.events.push("hit");
    this.hitConfirm = 0.13;
    enemy.flash = 0.12;
    if (enemy.hp) {
      this.bursts.push({ pos: where.clone(), size: 9, age: 0, color: "hit" });
      return;
    }
    this.clearSource(enemy.id);
    if (this.beam?.source === enemy.id) this.beam = undefined;
    this.kills++;
    s.hull = Math.min(100, s.hull + (this.mods?.leech ?? 0));
    this.events.push("explosion");
    this.bursts.push({
      pos: enemy.pos.clone(),
      size: enemy.boss ? 120 : 50,
      age: 0,
      color: "blast",
    });
    if (this.nadir === "laser" && enemy.boss) this.nadir = "cleared";
    const core =
      enemy.boss ||
      (!!this.sector &&
        !this.sector.boss &&
        !this.nadir &&
        this.enemies.length === 1);
    this.pickups.push({
      pos: enemy.pos.clone(),
      core,
      name: core
        ? this.beacon
          ? "Balise de Nadir"
          : "Noyau"
        : "Cellule de réparation",
      radius: core ? 55 : (this.mods?.lure ?? 155),
    });
    this.enemies = this.enemies.filter((e) => e !== enemy);
    if (enemy.id === mantaId) this.volley = undefined;
    if (
      !this.enemies.length &&
      !core &&
      this.sector?.manta &&
      this.kills === this.sector.count
    ) {
      this.queueArrival(s);
    } else if (this.nadir === "escort") {
      this.nadir = "laser";
      this.queueArrival(s);
    } else if (!this.enemies.length && !core) {
      const boss = opponent(3, -30, 45, 635);
      boss.name = this.bossName;
      if (this.sector)
        boss.hp = boss.max = this.sector.sentinel
          ? 620
          : this.sector.level === 4
            ? 1100
            : 350 + 110 * this.sector.level;
      if (this.sector?.janus) {
        boss.max = boss.hp = this.sector.janus === "breach" ? 675 : 900;
        boss.shot = 2.2 * this.janusDelay;
      }
      this.enemies.push(boss);
      this.note("Renfort hostile · " + boss.name, 3);
      this.events.push("warning");
    } else if (core) {
      this.shots = [];
      const archive = this.sector?.archive;
      if (this.nadir === "cleared")
        this.note("Nadir vaincu · Récupère le noyau", 3);
      else if (this.sector?.wreck) {
        const { credits, name } = this.sector.wreck;
        this.pickups.push({
          pos: patrol.add(new V(310, 110, 405)),
          core: false,
          name: "Épave · " + credits + " CR",
          salvage: credits,
          radius: 55,
        });
        this.note("Balise de " + name + " · Ton épave", 3);
      } else if (this.sector?.relay) {
        this.pickups.push({
          pos: patrol.add(new V(-315, -96, 235)),
          core: false,
          name: "Journal du relais",
          relay: true,
          radius: 55,
        });
        this.note("Noor · Mon ancien relais ! Son journal est intact.", 3);
      } else if (archive) {
        const side = this.sector!.formation % 2 === 0 ? 1 : -1;
        const pos = patrol.add(new V(side * 235, 85, 385));
        this.pickups.push({
          pos,
          core: false,
          name: skills[archive].name,
          archive,
          radius: 55,
        });
        this.note("Signal détecté · " + skills[archive].name, 2);
      } else if (this.beacon) this.note("Active la balise de Nadir", 3);
      else this.note("Secteur sécurisé · Récupère le noyau", 3);
    } else this.note(enemy.name + " détruit");
    if (this.enemies.length && !this.focus) this.selectNext();
  }
  private coolWeapons() {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.reload = Math.max(0, this.reload - dt);
    this.heat = Math.max(
      0,
      this.heat - (this.hot ? 37 : 16) * dt * (this.mods?.cooling ?? 1),
    );
    if (this.heat < 20) this.hot = false;
  }
  private fire(s: ShipState, i: FlightInput) {
    const target = this.focus,
      forward = s.forward;
    const distance = target ? V.Distance(s.pos, target.pos) : Infinity;
    const canLock =
      !this.drill &&
      !this.pursuit &&
      target &&
      distance < 920 &&
      dot(forward, target.pos.subtract(s.pos).normalize()) > 0.9;
    const old = this.lock;
    this.lock = canLock
      ? Math.min(
          1,
          this.lock +
            dt *
              (this.sector?.anomaly === 3 ? 3.2 : 1.6) *
              (this.mods?.lockSpeed ?? 1),
        )
      : 0;
    if (old < 1 && this.lock === 1) this.events.push("lock");
    if (i.missile) {
      i.missile = false;
      if (!this.missiles) this.note("Réserve de missiles vide");
      else if (!target || this.lock < 1)
        this.note("Garde la cible dans le viseur");
      else if (!this.reload) {
        const bomber = s.craft === "orage";
        const count = Math.min(this.missiles, bomber ? 3 : 1);
        const right = V.Right().applyRotationQuaternion(s.q);
        for (let n = 0; n < count; n++) {
          const side = n - (count - 1) / 2;
          this.shots.push({
            pos: s.pos.add(right.scale(side * 2.7)),
            vel: forward.scale(320).add(right.scale(side * 185)),
            kind: "missile",
            damage: 82 * (this.mods?.missile ?? 1),
            life: 5,
            seek: target,
          });
        }
        this.reload = bomber ? 2.45 : 1.6;
        this.missiles -= count;
        if (this.evasion) this.evasion.launched += count;
        this.events.push("salvo");
      }
    }
    const shooting = i.fire || i.tap;
    i.tap = false;
    if (this.evasion || !shooting || this.hot || this.cooldown) return;
    if (this.drill) this.drill.score.fired += this.gun ? 1 : 2;
    const gun = this.weapon,
      rupture = this.activeRupture;
    this.heat = Math.min(
      100,
      this.heat +
        gun.heat *
          (1 + (rupture?.heat ?? 0) / 100) *
          (this.mods?.heat ?? 1) *
          (this.sector?.anomaly === 0
            ? 0.8
            : this.sector?.anomaly === 2
              ? 1.25
              : 1),
    );
    if (this.heat === 100) this.hot = true;
    this.cooldown = gun.interval / (this.mods?.rate ?? 1);
    const { lead, tracking } = solution(s, i, this.enemies, gun.speed);
    // Keep the mode at launch even if the pilot releases pursuit before impact.
    const aimMode = tracking ? "pursuit" : "manual";
    if (this.gunnery) this.gunnery[aimMode] += this.gun ? 1 : 2;
    for (const side of this.gun ? [0] : [-1, 1]) {
      const muzzle = s.pos.add(
        new V(side * 3, 0.1, 5).applyRotationQuaternion(s.q),
      );
      this.shots.push({
        aimMode: this.gunnery ? aimMode : undefined,
        afterHandoff: this.pursuit?.score.handoff && !tracking,
        kind: this.gun ? "shell" : "laser",
        pos: muzzle,
        vel: lead.subtract(muzzle).normalize().scale(gun.speed),
        life: shotLife,
        tint:
          rupture && this.mods && this.mods.rupture !== "base"
            ? this.mods.rupture
            : gun.tint,
        damage:
          gun.damage *
          (this.mods?.damage ?? 1) *
          (1 + (rupture?.bonus ?? 0) / 100) *
          (this.sector?.anomaly === 2 ? 1.25 : 1),
      });
    }
    this.events.push(this.gun ? "cannon" : "shoot");
  }
  private get janusDelay() {
    return this.sector?.janus === "jam" ? 1.35 : 1;
  }
  private queueArrival(s: ShipState) {
    this.arrival = {
      point: entryPoint(s, patrol, this.sector!.formation).asArray(),
      at: this.time + arrivalDelay,
    };
    this.lock = 0;
    this.duration = 0;
    this.events.push("warning");
  }
  private reinforce(s: ShipState) {
    const wave = this.arrival!;
    if (this.time < wave.at) return;
    const point = V.FromArray(wave.point);
    if (!safeEntry(s, point)) {
      this.queueArrival(s);
      return;
    }
    const escort = this.nadir === "escort";
    const e = opponent(this.nadir ? (escort ? 1 : 3) : mantaId, 0, 0, 0);
    if (this.nadir) {
      if (this.nadir === "approach") this.nadir = "salvo";
      e.name = this.arrivalName;
      e.max = escort
        ? 180 + 30 * this.sector!.level
        : 960 + 160 * this.sector!.level;
      e.hp = this.nadir === "laser" ? e.max / 2 : e.max;
      e.shot = 2.1 + (this.mods?.delay ?? 0);
    } else {
      e.name = "Manta · Élite";
      e.elite = true;
      e.radius = 19;
      e.hp = e.max = 415 + this.sector!.level * 50;
      e.shot = volleyDelay + 0.25 + (this.mods?.delay ?? 0);
    }
    e.pos.copyFrom(point);
    this.arrival = undefined;
    this.enemies.push(e);
    this.selectNext();
  }
  // The trainer uses the same lock, cues, projectiles and collision checks as Manta.
  attackManta(s: ShipState, e: Enemy, range: number) {
    const training = this.evasion?.jamming;
    if (
      !this.volley &&
      e.shot <= volleyDelay &&
      (training || (range >= 120 && range < 850))
    ) {
      this.volley = prepareVolley(s, this.time, this.sector?.formation ?? 0);
      this.events.push("warning");
    }
    if (!this.volley || this.time < this.volley.fireAt) return;
    for (const ray of volleyRays(e, this.volley)) {
      this.shots.push({
        source: e.id,
        pos: e.pos.clone(),
        vel: ray.scale(310),
        life: 3,
        damage: 26 + (this.sector?.level ?? 0) * 3,
        kind: "plasma",
        tint: "manta",
      });
    }
    this.events.push("salvo");
    this.volley = undefined;
    if (training) {
      this.evasion!.launches.push(this.evasion!.ticks * dt);
      this.note(
        this.activeJam?.delay === 0 ? "Salve dissipée" : "Salve en vol",
        1,
      );
    }
    e.shot = training ? 3 : 3.8;
  }
  private fly(s: ShipState, e: Enemy) {
    const t = this.time * (e.boss ? 0.45 : 0.76) + e.id * 2.15;
    const delta = s.pos.subtract(e.pos),
      range = delta.length(),
      dir = delta.normalize();
    const side = V.Cross(dir, V.Up()).normalize();
    // Stagger runs so one fighter presses while another peels away.
    // Reconstruct from the encounter clock, including after a checkpoint.
    const fighter = !e.boss && !e.elite && e.id !== mantaId;
    const pass = passClock(this.time, e.id);
    const breaking = fliesPasses(this, e) && disengaging(pass);
    const evade = fighter && e.flash > 0 && range < 500;
    const preferred = e.boss
      ? 260
      : e.elite
        ? 320
        : pass < breakStart
          ? 94
          : 248;
    const speed = e.boss ? 45 : e.elite ? 92 : 119;
    const chase = dir.scale(
      Math.max(
        -speed,
        Math.min(speed, (range - preferred) * (fighter ? 0.92 : 0.55)),
      ),
    );
    const lateral = fighter
      ? (e.id % 2 ? -1 : 1) *
        (pass < breakStart ? 34 : -71) *
        (evade ? 1.55 : 1)
      : Math.sin(t) * (e.boss ? 24 : 48);
    const desired = chase
      .add(side.scale(lateral))
      .add(new V(0, Math.cos(t * 1.7) * (evade ? 62 : fighter ? 30 : 19), 0));
    // Return to the patrol area when the pilot tries to lure a ship far away.
    const home = patrol.subtract(e.pos);
    if (home.length() > 850) desired.copyFrom(home.normalize().scale(speed));
    if (e.id === mantaId && this.volley) desired.setAll(0);
    V.LerpToRef(e.vel, desired, dt * (evade ? 6 : fighter ? 3 : 2), e.vel);
    e.pos.addInPlace(e.vel.scale(dt));
    e.bank = lateral * 0.007;
    e.flash = Math.max(0, e.flash - dt);
    e.shot -= dt;
    if (e.id === mantaId) return this.attackManta(s, e, range);
    if (e.elite || (e.boss && this.laserPhase)) {
      if (!this.beam && e.shot <= beamCharge && range < 850) {
        this.beam = {
          source: e.id,
          aim: s.pos.asArray(),
          charge: beamCharge,
          burn: e.boss ? 1.25 : 0.68,
        };
        // The audio follows the live charge, including after a suspension.
      }
      return;
    }
    if (e.boss && e.shot <= 1.2 && e.shot > 1.2 - dt)
      this.events.push("warning");
    // Hold fire while banking away. Give the pilot a visible aim window
    // after the turn, even if the weapon recharged during the break.
    if (breaking) {
      e.shot = Math.max(e.shot, 0.5);
      return;
    }
    if (e.shot > 0 || range > 850) return;
    const bolt = e.boss ? 218 : 204;
    const aim = s.pos
      .add(s.vel.scale(((fighter ? 0.82 : 0.65) * range) / bolt))
      .subtract(e.pos)
      .normalize();
    // The Guardian switches from a fan to a cross below half hull.
    const cross = e.boss && this.sector?.level === 4 && e.hp <= e.max / 2;
    const spread = e.boss ? [-0.12, -0.06, 0, 0.06, 0.12] : [0];
    // Keep separate lanes even when the pilot closes inside the Guardian's
    // preferred range. All offsets are slopes relative to the firing axis.
    const spacing =
      e.boss && this.sector?.level === 4
        ? Math.max(1, 11 / (0.06 * Math.max(range, 30)))
        : 1;
    const directions = spread.map((v) => side.scale(v * spacing));
    if (cross) {
      const up = V.Cross(dir, side).normalize();
      for (const v of [-0.12, -0.06, 0.06, 0.12])
        directions.push(up.scale(v * spacing));
    }
    if (e.boss && this.sector?.janus) {
      // Two horizontal banks, with a clear route to either side of the salvo.
      const up = V.Cross(dir, side).normalize();
      directions.length = 0;
      for (const y of [-0.02, 0.02])
        for (const x of [-0.18, -0.09, 0, 0.09, 0.18])
          directions.push(side.scale(x).addInPlace(up.scale(y)));
    }
    if (this.nadir === "salvo" && e.boss) {
      const up = V.Cross(dir, side).normalize();
      directions.length = 0;
      directions.push(V.Zero());
      for (let i = 0; i < 3; i++) {
        const angle = (i * 2 * Math.PI) / 3;
        const axis = side.scale(Math.sin(angle)).add(up.scale(Math.cos(angle)));
        directions.push(axis.scale(0.065), axis.scale(0.13), axis.scale(0.195));
      }
    }
    if (e.boss && this.sector?.sentinel) {
      const up = V.Cross(dir, side).normalize();
      const phase = e.hp < e.max / 2;
      if (phase && !this.eclipse) {
        this.eclipse = true;
        this.note("Éclipse · Double spirale", 3);
        this.events.push("warning");
      }
      directions.length = 0;
      const rays = phase ? 12 : 7;
      for (let i = 0; i < rays; i++) {
        const angle = this.time * 1.6 + (i * 2 * Math.PI) / rays;
        const radius = phase && i % 2 ? 0.18 : 0.086;
        directions.push(
          side
            .scale(Math.cos(angle) * radius)
            .add(up.scale(Math.sin(angle) * radius)),
        );
      }
      directions.push(V.Zero());
    }
    for (const offset of directions) {
      this.shots.push({
        source: e.id,
        pos: e.pos.clone(),
        vel: aim.add(offset).normalize().scale(bolt),
        life: 5,
        damage: (e.boss ? 20 : 9) * (1 + (this.sector?.level ?? 0) * 0.16),
        kind: e.boss ? "plasma" : "hostile",
      });
    }
    e.shot =
      (e.boss && this.sector?.janus
        ? 2.6 * this.janusDelay
        : e.boss && this.eclipse
          ? 1.7
          : cross
            ? 2.15
            : e.boss
              ? 2.65
              : 2.1 + (e.id % 3) * 0.17) *
      (this.sector?.danger && this.sector.level < 4 ? 0.87 : 1);
  }
  beamLine() {
    const b = this.beam;
    if (!b) return;
    const source = this.enemies.find((e) => e.id === b.source);
    if (!source) return;
    const start = source.pos;
    const direction = V.FromArray(b.aim).subtract(start).normalize();
    return {
      start,
      end: start.add(direction.scale(920)),
      charging: b.charge > 0,
    };
  }
  private discharge(s: ShipState, blocked: (a: V, b: V) => boolean) {
    const b = this.beam;
    if (!b) return;
    if (b.charge > 0) {
      b.charge = Math.max(0, b.charge - dt);
      return;
    }
    const line = this.beamLine();
    if (
      line &&
      segmentHit(line.start, line.end, s.pos, 6.5) &&
      !blocked(line.start, s.pos)
    )
      this.incoming(
        s,
        45 * dt * (1 + 0.1 * (this.sector?.level ?? 0)),
        line.start.subtract(s.pos),
        b.source,
      );
    b.burn -= dt;
    if (b.burn <= 0) {
      const enemy = this.enemies.find((e) => e.id === b.source);
      if (enemy)
        enemy.shot = enemy.boss
          ? 3 * this.janusDelay
          : this.sector?.shadow
            ? 2.9
            : 4.5;
      this.beam = undefined;
    }
  }
  tick(s: ShipState, i: FlightInput, blocked: (a: V, b: V) => boolean) {
    this.time += dt;
    this.barrierFlash = Math.max(0, this.barrierFlash - dt);
    this.siphonFlash = Math.max(0, this.siphonFlash - dt);
    this.repairFlash = Math.max(0, this.repairFlash - dt);
    const repair = this.activeRepair;
    // Whole-second pulses keep hull and shield integral and survive a mid-cycle snapshot.
    if (repair && s.hull > 0) {
      const frames = Math.round(this.skillTime / dt) - 1;
      this.skillTime = Math.max(0, frames * dt);
      if (frames % 60 === 0 && repair.seconds)
        this.restore(
          s,
          repair.hull / repair.seconds,
          repair.shield / repair.seconds,
        );
    } else if (this.activeJam) {
      this.skillTime = Math.max(0, (Math.round(this.skillTime / dt) - 1) * dt);
    } else this.skillTime = Math.max(0, this.skillTime - dt);
    this.duration = Math.max(0, this.duration - dt);
    this.hitConfirm = Math.max(0, this.hitConfirm - dt);
    this.bursts = this.bursts.filter(
      (b) => (b.age += dt) < (b.color === "hit" ? 0.19 : 0.85),
    );
    if (this.sector?.blockade !== undefined) {
      if (this.time >= interceptSeconds - 1e-9) return "lost";
      if (
        this.time >= interceptSeconds - 8 &&
        this.time - dt < interceptSeconds - 8
      )
        this.events.push("warning");
    }
    if (this.scan) tickScan(s, dt);
    if (!s.hull) return "lost";
    if (this.arrival) this.reinforce(s);
    if (this.evasion) this.evasion.prepare(this, s, i);
    else if (this.pursuit) this.pursuit.prepare(this, i);
    else if (this.drill) this.drill.prepare(this, s, i);
    else for (const enemy of this.enemies) this.fly(s, enemy);
    if (this.activeJam?.delay === 0) this.purgeShots();
    this.discharge(s, blocked);
    if (!s.hull) return "lost";
    if (this.enemies.length || this.arrival) this.coolWeapons();
    if (
      (this.evasion && !(this.evasion.supplying && this.evasion.started)) ||
      this.activePhase?.disarmed
    ) {
      i.tap = i.missile = false;
      this.lock = 0;
      this.droneState = "En attente";
    } else {
      if (s.craft === "alcyon") this.support(s, i, blocked);
      if (this.enemies.length) this.fire(s, i);
      else if (this.arrival) i.tap = i.missile = false;
    }
    this.drill?.measure(this);
    for (const shot of this.shots) {
      if (shot.seek?.hp) {
        const toward = shot.seek.pos.subtract(shot.pos).normalize();
        shot.vel = V.Lerp(shot.vel.normalize(), toward, 0.18)
          .normalize()
          .scale(missileSpeed);
      }
      const a = shot.pos,
        b = (shot.pos = a.add(shot.vel.scale(dt)));
      shot.life -= dt;
      if (blocked(a, b)) {
        shot.life = 0;
        continue;
      }
      if (shot.kind === "hostile" || shot.kind === "plasma") {
        if (segmentHit(a, b, s.pos, shot.kind === "plasma" ? 7 : 5)) {
          this.incoming(s, shot.damage, shot.vel.negate(), shot.source);
          if (!s.hull) return "lost";
          shot.life = 0;
        }
      } else {
        const enemy = this.enemies.find((e) =>
          segmentHit(a, b, e.pos, e.radius),
        );
        if (enemy) {
          if (shot.afterHandoff && this.pursuit)
            this.pursuit.score.recovered = true;
          if (shot.aimMode && this.gunnery)
            this.gunnery[
              shot.aimMode === "manual" ? "manualHits" : "pursuitHits"
            ]++;
          const other = this.mods?.chain
            ? this.enemies.find((e) => e !== enemy)
            : undefined;
          this.strike(s, enemy, shot.damage, b);
          if (other) this.strike(s, other, shot.damage * 0.4, other.pos);
          shot.life = 0;
        }
      }
    }
    this.shots = this.shots.filter((p) => p.life > 0);
    if (!s.hull) return "lost";
    // Destroying the last blockader opens the passage immediately.
    if (this.sector?.blockade !== undefined && !this.enemies.length)
      return "success";
    for (const drop of [...this.pickups]) {
      const dist = V.Distance(drop.pos, s.pos);
      if (dist > drop.radius) continue;
      if (drop.core) {
        if (this.searching || (this.scan && this.scan.cleared === undefined))
          continue;
        if (!this.beacon) return "success";
        // Consume the beacon and discard skipped objectives, keeping repairs.
        this.pickups = this.pickups.filter(
          (p) => !(p.core || p.archive || p.relay || p.salvage),
        );
        this.nadir = "approach";
        this.queueArrival(s);
        return "flight";
      }
      if (drop.archive || drop.relay || drop.salvage) {
        if (this.skipArchive) continue;
        if (drop.salvage) this.salvage = drop.salvage;
        else if (drop.relay) this.relayLog = true;
        else this.archived = drop.archive;
        this.pickups.splice(this.pickups.indexOf(drop), 1);
        this.events.push("loot");
        this.note(
          this.beacon
            ? "Butin en soute · Active la balise"
            : drop.salvage
              ? "Épave récupérée · Rejoins le noyau"
              : drop.relay
                ? "Journal en soute · Récupère le noyau"
                : "Archive en soute · Récupère le noyau",
          3,
        );
        continue;
      }
      if (dist > 16) {
        drop.pos.addInPlace(
          s.pos
            .subtract(drop.pos)
            .normalize()
            .scale(dt * 145),
        );
        continue;
      }
      this.pickups.splice(this.pickups.indexOf(drop), 1);
      this.recovered++;
      this.events.push("loot");
      this.bursts.push({
        pos: drop.pos.clone(),
        age: 0,
        color: "repair",
        size: 15,
      });
      s.hull = Math.min(100, s.hull + 12);
      s.shield = Math.min(s.specs.shield, s.shield + 20);
      this.missiles = Math.min(
        magazine(s.craft) + (this.mods?.extra ?? 0),
        this.missiles + 1,
      );
      this.note("Récupération · Coque, bouclier et missile");
    }
    return "flight";
  }
}
