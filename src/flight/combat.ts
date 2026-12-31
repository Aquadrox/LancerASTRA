import { magazine } from "./fleet";
import { catalogue, type Weapon } from "./equipment";
import { skills, type Skill } from "./talents";
import { solution } from "./aim";
import type { Sector, Loadout } from "./expedition";
import { random } from "./random";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { FlightInput, ShipState } from "./model";

// A separate patrol sector, clear of the training circuit.
export const patrol = new V(2400, 0, 0);
const dt = 1 / 60;
export const guns: readonly Weapon[] = [catalogue.twin, catalogue.heavy];
export const shotLife = 1.75;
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
export type Shot = {
  tint?: Weapon["tint"];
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
  archive?: Skill;
  pos: V;
  core: boolean;
  name: string;
  radius: number;
};
export type Cue =
  | "shoot"
  | "hit"
  | "salvo"
  | "explosion"
  | "loot"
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

export class Encounter {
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
      ace.name = "Lynx · Élite";
      ace.elite = true;
      ace.max = ace.hp = Math.round(205 * (1 + sector.level * 0.18));
      ace.shot = 3.1 + (mods?.delay ?? 0);
      ace.radius = 16;
    }
  }
  // Coordinates stored as plain numbers for IndexedDB. The aim point stops
  // tracking the pilot as soon as the telegraph starts.
  beam?: { source: number; aim: number[]; charge: number; burn: number };
  get total() {
    return this.sector ? this.sector.count + Number(this.sector.boss) : 4;
  }
  get bossName() {
    return !this.sector
      ? "Le Briseur"
      : this.sector.level === 4
        ? "Le Gardien"
        : "Le Ravageur";
  }
  selected = 0;
  skillUsed = false;
  skillTime = 0;
  archived?: Skill;
  skipArchive = false;
  get archive() {
    return this.pickups.find((p) => p.archive);
  }
  get searching() {
    return !this.skipArchive && !!this.archive;
  }
  activate(s: ShipState) {
    const id = this.mods?.ability;
    if (!id || !this.enemies.length || this.skillUsed) return false;
    this.skillUsed = true;
    switch (id) {
      case "rupture":
        this.skillTime = 4;
        break;
      case "phase":
        this.skillTime = 3;
        break;
      case "repair":
        s.hull = Math.min(100, s.hull + 30);
        s.shield = Math.min(s.specs.shield, s.shield + 25);
        break;
      case "jam":
        this.beam = undefined;
        this.shots = this.shots.filter(
          (p) => p.kind !== "plasma" && p.kind !== "hostile",
        );
        for (const e of this.enemies) e.shot += 4;
        break;
      case "salvage":
        s.shield = Math.min(s.specs.shield, s.shield + 45);
        this.missiles = Math.min(
          magazine(s.craft) + (this.mods?.extra ?? 0),
          this.missiles + 2,
        );
        break;
    }
    this.events.push("loot");
    this.note(skills[id].name + " · Activée");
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
  get focus() {
    return this.enemies.find((e) => e.id === this.selected);
  }
  get goal() {
    return (
      this.focus ??
      (this.searching ? this.archive! : this.pickups.find((p) => p.core)!)
    );
  }
  get warning() {
    return this.focus?.boss && this.focus.shot < 1.2;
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
    enemy.hp = Math.max(0, enemy.hp - damage);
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
    const core =
      enemy.boss ||
      (!!this.sector && !this.sector.boss && this.enemies.length === 1);
    this.pickups.push({
      pos: enemy.pos.clone(),
      core,
      name: core ? "Noyau" : "Cellule de réparation",
      radius: core ? 55 : (this.mods?.lure ?? 155),
    });
    this.enemies = this.enemies.filter((e) => e !== enemy);
    if (!this.enemies.length && !core) {
      const boss = opponent(3, -30, 45, 635);
      boss.name = this.bossName;
      if (this.sector)
        boss.hp = boss.max =
          this.sector.level === 4 ? 1100 : 350 + 110 * this.sector.level;
      this.enemies.push(boss);
      this.note("Renfort hostile · " + boss.name, 3);
      this.events.push("warning");
    } else if (core) {
      this.shots = [];
      const archive = this.sector?.archive;
      if (archive) {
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
      } else this.note("Secteur sécurisé · Récupère le noyau", 3);
    } else this.note(enemy.name + " détruit");
    if (this.enemies.length && !this.focus) this.selectNext();
  }
  private fire(s: ShipState, i: FlightInput) {
    const target = this.focus,
      forward = s.forward;
    const distance = target ? V.Distance(s.pos, target.pos) : Infinity;
    const canLock =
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
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.reload = Math.max(0, this.reload - dt);
    this.heat = Math.max(
      0,
      this.heat - (this.hot ? 37 : 16) * dt * (this.mods?.cooling ?? 1),
    );
    if (this.heat < 20) this.hot = false;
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
        this.events.push("salvo");
      }
    }
    const shooting = i.fire || i.tap;
    i.tap = false;
    if (!shooting || this.hot || this.cooldown) return;
    const gun = this.weapon;
    this.heat = Math.min(
      100,
      this.heat +
        gun.heat *
          (this.mods?.heat ?? 1) *
          (this.sector?.anomaly === 0
            ? 0.8
            : this.sector?.anomaly === 2
              ? 1.25
              : 1),
    );
    if (this.heat === 100) this.hot = true;
    this.cooldown = gun.interval / (this.mods?.rate ?? 1);
    const { lead } = solution(s, i, this.enemies, gun.speed);
    for (const side of this.gun ? [0] : [-1, 1]) {
      const muzzle = s.pos.add(
        new V(side * 3, 0.1, 5).applyRotationQuaternion(s.q),
      );
      this.shots.push({
        kind: this.gun ? "shell" : "laser",
        pos: muzzle,
        vel: lead.subtract(muzzle).normalize().scale(gun.speed),
        life: shotLife,
        tint: gun.tint,
        damage:
          gun.damage *
          (this.mods?.damage ?? 1) *
          (this.mods?.ability === "rupture" && this.skillTime > 0 ? 1.6 : 1) *
          (this.sector?.anomaly === 2 ? 1.25 : 1),
      });
    }
    this.events.push(this.gun ? "cannon" : "shoot");
  }
  private fly(s: ShipState, e: Enemy) {
    const t = this.time * (e.boss ? 0.45 : 0.76) + e.id * 2.15;
    const delta = s.pos.subtract(e.pos),
      range = delta.length(),
      dir = delta.normalize();
    const side = V.Cross(dir, V.Up()).normalize();
    const preferred = e.boss ? 260 : e.elite ? 320 : 155;
    const speed = e.boss ? 45 : e.elite ? 92 : 81;
    const chase = dir.scale(
      Math.max(-speed, Math.min(speed, (range - preferred) * 0.55)),
    );
    const lateral = Math.sin(t) * (e.boss ? 24 : 48);
    const desired = chase
      .add(side.scale(lateral))
      .add(new V(0, Math.cos(t * 1.7) * 19, 0));
    // Return to the patrol area when the pilot tries to lure a ship far away.
    const home = patrol.subtract(e.pos);
    if (home.length() > 850) desired.copyFrom(home.normalize().scale(speed));
    V.LerpToRef(e.vel, desired, dt * 2, e.vel);
    e.pos.addInPlace(e.vel.scale(dt));
    e.bank = lateral * 0.007;
    e.flash = Math.max(0, e.flash - dt);
    e.shot -= dt;
    if (e.elite) {
      if (!this.beam && e.shot <= 1.35 && range < 850) {
        this.beam = {
          source: e.id,
          aim: s.pos.asArray(),
          charge: 1.35,
          burn: 0.68,
        };
        this.events.push("warning");
      }
      return;
    }
    if (e.boss && e.shot <= 1.2 && e.shot > 1.2 - dt)
      this.events.push("warning");
    if (e.shot > 0 || range > 850) return;
    const bolt = e.boss ? 218 : 178;
    const aim = s.pos
      .add(s.vel.scale((0.65 * range) / bolt))
      .subtract(e.pos)
      .normalize();
    // The Guardian switches from a fan to a cross below half hull.
    const cross = e.boss && this.sector?.level === 4 && e.hp <= e.max / 2;
    const spread = e.boss ? [-0.12, -0.06, 0, 0.06, 0.12] : [0];
    const directions = spread.map((v) => side.scale(v));
    if (cross) {
      const up = V.Cross(dir, side).normalize();
      for (const v of [-0.12, -0.06, 0.06, 0.12]) directions.push(up.scale(v));
    }
    for (const offset of directions) {
      this.shots.push({
        pos: e.pos.clone(),
        vel: aim.add(offset).normalize().scale(bolt),
        life: 5,
        damage: (e.boss ? 20 : 9) * (1 + (this.sector?.level ?? 0) * 0.16),
        kind: e.boss ? "plasma" : "hostile",
      });
    }
    e.shot =
      (cross ? 2.15 : e.boss ? 2.65 : 2.8 + e.id * 0.2) *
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
      !blocked(line.start, s.pos) &&
      !(this.mods?.ability === "phase" && this.skillTime > 0)
    )
      s.damage(45 * dt * (1 + 0.1 * (this.sector?.level ?? 0)));
    b.burn -= dt;
    if (b.burn <= 0) {
      const enemy = this.enemies.find((e) => e.id === b.source);
      if (enemy) enemy.shot = 4.5;
      this.beam = undefined;
    }
  }
  tick(s: ShipState, i: FlightInput, blocked: (a: V, b: V) => boolean) {
    this.time += dt;
    this.skillTime = Math.max(0, this.skillTime - dt);
    this.duration = Math.max(0, this.duration - dt);
    this.hitConfirm = Math.max(0, this.hitConfirm - dt);
    this.bursts = this.bursts.filter(
      (b) => (b.age += dt) < (b.color === "hit" ? 0.19 : 0.85),
    );
    for (const enemy of this.enemies) this.fly(s, enemy);
    this.discharge(s, blocked);
    if (!s.hull) return "lost";
    if (this.enemies.length) this.fire(s, i);
    for (const shot of this.shots) {
      if (shot.seek?.hp) {
        const toward = shot.seek.pos.subtract(shot.pos).normalize();
        shot.vel = V.Lerp(shot.vel.normalize(), toward, 0.18)
          .normalize()
          .scale(380);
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
          if (this.mods?.ability !== "phase" || !this.skillTime)
            s.damage(shot.damage);
          if (!s.hull) return "lost";
          shot.life = 0;
        }
      } else {
        const enemy = this.enemies.find((e) =>
          segmentHit(a, b, e.pos, e.radius),
        );
        if (enemy) {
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
    for (const drop of [...this.pickups]) {
      const dist = V.Distance(drop.pos, s.pos);
      if (dist > drop.radius) continue;
      if (drop.core) {
        if (!this.searching) return "success";
        continue;
      }
      if (drop.archive) {
        if (this.skipArchive) continue;
        this.archived = drop.archive;
        this.pickups.splice(this.pickups.indexOf(drop), 1);
        this.events.push("loot");
        this.note("Archive en soute · Récupère le noyau", 3);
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
