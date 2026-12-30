import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { ShipState } from "./model";
import { Encounter, patrol } from "./combat";
import { build, type Run, type Legacy } from "./expedition";

// IndexedDB does not retain Babylon prototypes. Persist coordinates and target ids.
const vector = (v: V) => [v.x, v.y, v.z];
export function snapshot(ship: ShipState) {
  const { drive, spin, pos, q, vel, fight, craft, ...flight } = ship;
  const { enemies, shots, bursts, pickups, events, mods, sector, ...combat } =
    fight!;
  return {
    flight,
    spin: vector(spin),
    pos: vector(pos),
    q: q.asArray(),
    vel: vector(vel),
    drive: drive.snapshot(),
    combat,
    enemies: enemies.map(({ pos, vel, ...e }) => ({
      ...e,
      pos: vector(pos),
      vel: vector(vel),
    })),
    shots: shots.map(({ pos, vel, seek, ...p }) => ({
      ...p,
      pos: vector(pos),
      vel: vector(vel),
      seek: seek?.id,
    })),
    pickups: pickups.map(({ pos, ...p }) => ({ ...p, pos: vector(pos) })),
  };
}
export type Snapshot = ReturnType<typeof snapshot>;
export function enterCombat(run: Run, bank: Legacy, saved?: Snapshot) {
  const mods = build(run.cards, bank, run.craft);
  const ship = new ShipState(false, mods.drive, run.craft);
  const f = (ship.fight = new Encounter(run.path.at(-1)!, mods));
  ship.pos.copyFrom(patrol);
  ship.hull = run.hull;
  f.missiles = Math.min(6 + mods.extra, run.missiles + mods.extra);
  if (!saved) return ship;
  Object.assign(ship, saved.flight);
  ship.pos.copyFrom(V.FromArray(saved.pos));
  ship.spin.copyFrom(V.FromArray(saved.spin));
  ship.vel.copyFrom(V.FromArray(saved.vel));
  ship.q.fromArray(saved.q);
  ship.drive.restore(saved.drive);
  Object.assign(f, saved.combat);
  f.enemies = saved.enemies.map((e) => ({
    ...e,
    pos: V.FromArray(e.pos),
    vel: V.FromArray(e.vel),
  }));
  f.shots = saved.shots.map((p) => ({
    ...p,
    pos: V.FromArray(p.pos),
    vel: V.FromArray(p.vel),
    seek: f.enemies.find((e) => e.id === p.seek),
  }));
  f.pickups = saved.pickups.map((p) => ({ ...p, pos: V.FromArray(p.pos) }));
  return ship;
}
export function finishSector(run: Run, ship: ShipState, lost: boolean): Run {
  const fight = ship.fight!;
  return {
    ...run,
    phase: "choice",
    ...(!lost && fight.archived
      ? { recoveredSkills: [...(run.recoveredSkills ?? []), fight.archived] }
      : {}),
    hull: lost ? 0 : Math.min(100, ship.hull + (fight.mods?.repair ?? 0)),
    missiles: fight.missiles,
    kills: run.kills + fight.kills,
    time: run.time + ship.time,
    cargo: run.cargo + (lost ? 0 : fight.sector!.credits),
  };
}
