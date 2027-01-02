import { station } from "./missions";
import { technology, objective, courseIndex } from "./atlas";
import { finished } from "./echo";
import { hangar, magazine, type Craft } from "./fleet";
import { equipment, workshopOf, standard } from "./equipment";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { ShipState } from "./model";
import { Encounter, patrol } from "./combat";
import {
  ruptureMode,
  phaseMode,
  siphonMode,
  jamMode,
  repairMode,
} from "./talents";
import { freshLegacy, build, type Run, type Legacy } from "./expedition";

// IndexedDB does not retain Babylon prototypes. Persist coordinates and target ids.
const vector = (v: V) => [v.x, v.y, v.z];
function flightData(ship: ShipState) {
  const { drive, spin, pos, q, vel, fight, craft, freight, stable, ...flight } =
    ship;
  return {
    flight: {
      ...flight,
      group: flight.group ? structuredClone(flight.group) : undefined,
      courier: flight.courier ? structuredClone(flight.courier) : undefined,
    },
    spin: vector(spin),
    pos: vector(pos),
    q: q.asArray(),
    vel: vector(vel),
    drive: drive.snapshot(),
  };
}
function restoreFlight(ship: ShipState, saved: ReturnType<typeof flightData>) {
  Object.assign(ship, saved.flight);
  if (ship.group) ship.group = structuredClone(ship.group);
  if (ship.courier) ship.courier = structuredClone(ship.courier);
  ship.pos.copyFrom(V.FromArray(saved.pos));
  ship.spin.copyFrom(V.FromArray(saved.spin));
  ship.vel.copyFrom(V.FromArray(saved.vel));
  if (ship.freight && ship.speed > 500)
    ship.vel.normalize().scaleInPlace(ship.specs.speed);
  ship.q.fromArray(saved.q);
  ship.drive.restore(saved.drive);
}
export function sectorSave(ship: ShipState) {
  if (!ship.freight) throw Error("Hors secteur");
  return {
    ...flightData(ship),
    craft: ship.craft,
    freight: { ...ship.freight },
  };
}
export type SectorSave = ReturnType<typeof sectorSave>;
export function enterSector(bank: Legacy, saved?: SectorSave) {
  const craft = saved?.craft ?? bank.craft ?? "vanguard";
  const kit = saved
    ? (saved.flight.kit ?? standard(craft))
    : workshopOf(bank).kits[craft];
  const ship = new ShipState(false, equipment(craft, kit).drive, craft);
  ship.kit = kit;
  ship.freight = saved
    ? { ...saved.freight }
    : { from: "khepri", phase: "offer" };
  if (saved) restoreFlight(ship, saved);
  // Older saves could target the now concealed Voile–Solis connection.
  if (ship.nav && !bank.network?.passage) {
    const nav = ship.nav;
    const gate = objective(nav);
    if (gate.worm) {
      const destination = nav.destination ?? gate.to!;
      ship.nav = {
        ...nav,
        index: courseIndex(nav.system, destination),
        destination,
        shortcut: undefined,
      };
    } else if (nav.shortcut) {
      ship.nav = { ...nav, shortcut: undefined };
    }
  }
  // A new free flight after a rescue has no departure animation to replay.
  if (bank.network?.noria === "saved") ship.noriaDeparture ??= -6;
  else ship.noriaDeparture = undefined;
  ship.perks = technology(bank);
  if (bank.aurore) {
    const f = ship.freight;
    const echo = f.detour && !finished(bank) ? f.echo : undefined;
    ship.freight = { ...f, detour: !!echo, echo, salvaged: true };
  }
  return ship;
}
// A sector swap leaves the expedition and its preferred hull alone.
export function switchAtPort(ship: ShipState, bank: Legacy, craft: Craft) {
  const f = ship.freight;
  if (
    !station(ship) ||
    ship.haul ||
    !f ||
    (ship.nav
      ? f.phase === "trade" || f.phase === "loaded"
      : f.phase !== "offer" || f.detour) ||
    !ship.dockable ||
    ship.hull <= 0 ||
    !hangar(bank).includes(craft) ||
    ship.craft === craft
  )
    return ship;
  const saved = sectorSave(ship);
  const next = enterSector({ ...bank, craft });
  saved.flight.kit = next.kit;
  saved.flight.shield = (ship.shield / ship.specs.shield) * next.specs.shield;
  saved.drive.charge = (ship.energy / 100) * next.drive.spec.capacity;
  restoreFlight(next, saved);
  next.freight = saved.freight;
  next.vel.setAll(0);
  next.spin.setAll(0);
  next.throttle = next.bank = 0;
  return next;
}
export function snapshot(ship: ShipState) {
  const { enemies, shots, bursts, pickups, events, mods, sector, ...combat } =
    ship.fight!;
  return {
    ...flightData(ship),
    combat: {
      ...combat,
      gunnery: combat.gunnery && { ...combat.gunnery },
      scan: combat.scan && { ...combat.scan },
      ...(combat.arrival && { arrival: structuredClone(combat.arrival) }),
      ...(combat.volley && { volley: structuredClone(combat.volley) }),
      beam: combat.beam && { ...combat.beam, aim: [...combat.beam.aim] },
    },
    enemies: enemies.map(({ pos, vel, ...e }) => ({
      ...e,
      pos: vector(pos),
      vel: vector(vel),
    })),
    shots: shots.map(({ pos, vel, seek, ...p }) => ({
      ...p,
      pos: vector(pos),
      vel: vector(vel),
      seek: seek?.hp ? seek.id : undefined,
    })),
    pickups: pickups.map(({ pos, ...p }) => ({ ...p, pos: vector(pos) })),
  };
}
export type Snapshot = ReturnType<typeof snapshot>;
export function enterCombat(run: Run, bank: Legacy, saved?: Snapshot) {
  const mods = build(
    run.cards,
    run.day ? freshLegacy() : { ...bank, crew: run.crew },
    run.craft,
    run.kit ?? standard(run.craft ?? "vanguard"),
  );
  // Pre-mastery saves retain the original skill and its standard effect.
  if (!run.day && run.abilityKit) mods.ability = run.abilityKit.skill;
  mods.rupture =
    !run.day && run.abilityKit ? ruptureMode(run.abilityKit) : "base";
  mods.phaseShift =
    !run.day && run.abilityKit ? phaseMode(run.abilityKit) : "phase";
  mods.siphon =
    !run.day && run.abilityKit ? siphonMode(run.abilityKit) : "salvage";
  mods.jammer = !run.day && run.abilityKit ? jamMode(run.abilityKit) : "jam";
  mods.nano =
    !run.day && run.abilityKit ? repairMode(run.abilityKit) : "repair";
  if (run.tech === "ember") mods.damage *= 1.5;
  if (run.tech === "aegis") mods.resistance *= 0.65;
  const ship = new ShipState(false, mods.drive, run.craft);
  const f = (ship.fight = new Encounter(run.path.at(-1)!, mods));
  ship.pos.copyFrom(patrol);
  ship.hull = run.hull;
  f.missiles = Math.min(
    magazine(run.craft) + mods.extra,
    run.missiles + mods.extra,
  );
  // Old checkpoints lack cumulative hull damage. Leave that sector unmeasured.
  if (
    !saved &&
    !run.day &&
    !f.sector?.sentinel &&
    !f.sector?.mandate &&
    f.sector?.blockade === undefined
  )
    f.hullDamage = 0;
  if (!saved) return ship;
  restoreFlight(ship, saved);
  Object.assign(f, saved.combat);
  // Do not invent a partial accuracy for a sector suspended before beta 25.
  f.gunnery = saved.combat.gunnery && { ...saved.combat.gunnery };
  if (saved.combat.arrival) f.arrival = structuredClone(saved.combat.arrival);
  if (saved.combat.volley) f.volley = structuredClone(saved.combat.volley);
  if (saved.combat.scan) f.scan = { ...saved.combat.scan };
  if (saved.combat.beam)
    f.beam = { ...saved.combat.beam, aim: [...saved.combat.beam.aim] };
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
  const hull = lost ? 0 : Math.min(100, ship.hull + (fight.mods?.repair ?? 0));
  const sector = run.path.at(-1);
  let path = run.path;
  if (
    sector &&
    !run.day &&
    !sector.sentinel &&
    !sector.mandate &&
    sector.blockade === undefined
  ) {
    const damage = fight.hullDamage;
    // Reconcile actual hull changes including pickups, skills and capped repairs.
    // An abandoned ship can still have hull even though the run is over.
    const repaired =
      damage === undefined
        ? undefined
        : Math.max(0, (lost ? ship.hull : hull) + damage - run.hull);
    path = [
      ...path.slice(0, -1),
      { ...sector, log: { seconds: ship.time, damage, repaired } },
    ];
  }
  return {
    ...run,
    path,
    phase: "choice",
    ...(run.day && run.legs && fight.gunnery && fight.sector
      ? {
          legs: [
            ...run.legs,
            {
              ...fight.gunnery,
              tech: run.tech,
              shadow: !!fight.sector.shadow,
              name: fight.sector.name,
            },
          ],
        }
      : {}),
    ...(fight.scan?.storm && fight.scan.cleared && !lost
      ? { dodges: (run.dodges ?? 0) + 1 }
      : {}),
    ...(!fight.scan?.storm && fight.scan?.cleared !== undefined
      ? { parcel: fight.scan.cleared ? fight.scan.stage : ("saisi" as const) }
      : {}),
    ...(!lost && fight.salvage ? { salvage: fight.salvage } : {}),
    ...(!lost && fight.relayLog ? { relayLog: true } : {}),
    ...(!lost && fight.archived
      ? { recoveredSkills: [...(run.recoveredSkills ?? []), fight.archived] }
      : {}),
    hull,
    missiles: fight.missiles,
    kills: run.kills + fight.kills,
    time: run.time + ship.time,
    cargo: run.cargo + (lost ? 0 : fight.sector!.credits),
  };
}
