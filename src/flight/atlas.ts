import { banks } from "./mist";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { premium, reconcile, type Accord } from "./accord";
import type { Watch } from "./inspection";
import { random } from "./random";
import type { ShipState } from "./model";
import type { Legacy } from "./expedition";
import { interact, market, units } from "./freight";
import { regroup } from "./formation";
import { grant } from "./fleet";
import { learned, type Skill } from "./talents";
import { leaveLane } from "./lane";

export const stars = {
  khepri: {
    name: "Khepri",
    landscape: "Orbites habitées",
    color: "#62dfff",
    info: "Trois quais, un marché et une voie rapide.",
  },
  oris: {
    name: "Oris",
    landscape: "Ceinture minière",
    color: "#ffb15e",
    info: "Les mineurs cherchent des cellules. Reste dans les trouées ou coupe entre les roches.",
  },
  voile: {
    name: "Le Voile",
    landscape: "Nébuleuse ionisée",
    color: "#cf97ff",
    info: "La brume ralentit la recharge du bouclier. Suis la ligne de fret pour rester hors des bancs.",
  },
  lyr: {
    name: "Lyr",
    landscape: "Anneaux de glace",
    color: "#67ffbf",
    info: "Le chant des cristaux traverse la banquise orbitale. Cherche les éclats verts près du plan des anneaux.",
  },
  solis: {
    name: "Solis",
    landscape: "Étoiles jumelles",
    color: "#ffbc55",
    info: "Les jets de plasma accélèrent le refroidissement du propulseur. Une sentinelle garde la Couronne.",
  },
  umbra: {
    name: "Umbra",
    landscape: "Trou noir",
    color: "#ff795a",
    info: "Observe le disque d’accrétion depuis le refuge des Déliés. Une faille mène à la Fracture.",
  },
} as const;
export type System = keyof typeof stars;
export type Site = {
  name: string;
  pos: V;
  radius: number;
  to?: System;
  worm?: boolean;
  action?:
    | "haven"
    | "anvil"
    | "prism"
    | "echo"
    | "fjord"
    | "dawn"
    | "night"
    | "ice"
    | "solar"
    | "hunt"
    | "signal"
    | "secret"
    | "mine"
    | "scan"
    | "refuge"
    | "rift"
    | "wreck"
    | "outpost"
    | "forge";
};
const gate = (
  to: System,
  x: number,
  y: number,
  z: number,
  worm = false,
): Site => ({
  name: (worm ? "Trou de ver · " : "Portail · ") + stars[to].name,
  pos: new V(x, y, z),
  radius: 90,
  to,
  worm,
});
const point = (
  action: Site["action"],
  name: string,
  x: number,
  y: number,
  z: number,
): Site => ({ name, action, pos: new V(x, y, z), radius: 95 });
export const sites: Record<System, Site[]> = {
  khepri: [
    gate("oris", 9200, 1800, 11200),
    gate("umbra", 16400, -7200, 2350),
    point("outpost", "Station Khepri", 0, 0, -94),
    point("forge", "Raffinerie de Nacre", 0, 0, 1870),
    gate("lyr", -13200, 3800, 5800),
    point("haven", "Docks du Levant", -17200, -4800, 3700),
  ],
  oris: [
    gate("khepri", 0, 0, -150),
    gate("voile", 3200, 3100, 18900),
    point("mine", "Mines d’Oris", 395, 85, 914),
    cache(1), // Slot 3 is reserved by existing saves. Resolve it with the pilot seed.
    point("anvil", "Fonderie de l’Enclume", -11500, -2400, 8200),
  ],
  voile: [
    gate("oris", -3300, 2500, -10500),
    gate("umbra", -3600, -2300, 15900),
    point("scan", "Balise des brumes", -480, 155, 935),
    gate("solis", 11900, 3200, 11900, true),
    point("prism", "Laboratoire du Prisme", 10200, 2200, 8000),
    point("echo", "Relais des Échos", -12500, -1800, 4100),
  ],
  lyr: [
    gate("khepri", -4100, -2100, -11000),
    gate("solis", 3800, 2400, 17600),
    point("ice", "Observatoire de Lyr", 430, 65, 1120),
    point("fjord", "Chantier du Fjord", -13800, 2650, 9800),
  ],
  solis: [
    gate("lyr", -3700, 2600, -11900),
    gate("voile", 12600, -3050, 11400, true),
    point("solar", "Station Hélios", -440, 40, 1200),
    point("hunt", "La Couronne", 530, -50, 1250),
    point("dawn", "Port de l’Aube", 10600, -2100, 7800),
  ],
  umbra: [
    gate("voile", -2600, 2000, -9800),
    gate("khepri", 4200, -3100, 15800),
    point("refuge", "Refuge des Déliés", 460, -120, 1090),
    point("rift", "Faille de la Fracture", -510, 120, 1360),
    point("night", "Comptoir de Minuit", -14200, -2250, 9700),
  ],
};
export type Navigation = {
  resumeIndex?: number;
  linkStarted?: number;
  system: System;
  index: number;
  seed: number;
  reverse?: boolean;
  arrival?: number;
  tracking?: number;
  delivery?: boolean;
  mandate?: number;
  destination?: System;
  endpoint?: number;
  shortcut?: boolean;
};
export type Haul =
  | { kind: "noria"; to: "echo" | "prism"; fee: number }
  | { kind: "sealed"; fee: 0; trace: number; quiet: boolean; watch?: Watch }
  | { kind: "delegation"; fee: 0 }
  | { kind: "cells" | "ore" | "aid"; fee: number };
export type Network = {
  noria?: "heard" | "saved";
  noriaGreeted?: boolean;
  accord?: Accord;
  seed: number;
  relief?: number;
  front?: number;
  clue?: boolean;
  passage?: boolean;
  plans?: boolean;
  prototype?: boolean;
  supply: number;
  ore: number;
  watch: number;
  rebels: number;
  refinery?: boolean;
  elapsed: number;
  convoy?: {
    remaining: number;
    fee: number;
    paused: boolean;
    intercepted: boolean;
    secured?: boolean;
    cover?: number;
  };
};
export function network(b: Legacy): Network {
  return (
    b.network ?? { seed: 1, supply: 1, ore: 6, watch: 0, rebels: 0, elapsed: 0 }
  );
}
export function cache(seed: number): Site {
  const rng = random(Math.imul(seed, 7919));
  return point(
    "wreck",
    "Épave du Spectre",
    -550 - rng() * 230,
    115 + rng() * 160,
    580 + rng() * 720,
  );
}
export function targets(nav: Navigation, clue: boolean, passage = false) {
  const list = sites[nav.system];
  // Keep the index stored in saves even when a hidden contact is omitted.
  return list.flatMap((site, index) => {
    if ((site.action === "wreck" && !clue) || (site.worm && !passage))
      return [];
    return [{ site: site.action === "wreck" ? cache(nav.seed) : site, index }];
  });
}
export const surveyIndex = 90,
  secretIndex = 91;
export const signals: Record<System, Site> = {
  khepri: point("signal", "Onde de marée", -280, 120, 420),
  oris: point("signal", "Flèche de magnétite", 220, 110, 700),
  voile: point("signal", "Écho des brumes", -200, 120, 720),
  umbra: point("signal", "Mirage gravitationnel", 195, -105, 1310),
  lyr: point("signal", "Chœur des glaces", -218, 26, 820),
  solis: point("signal", "Jet de plasma", 205, 130, 750),
};
export const resonanceEffects: Record<System, string> = {
  khepri: "Onde de marée · Bouclier +6/s",
  oris: "Magnétite · Réparation de coque +2/s",
  voile: "Écho · Brume neutralisée",
  umbra: "Mirage · Triple régénération",
  lyr: "Cristaux · Bouclier +10/s",
  solis: "Jet de plasma · Refroidissement ×2",
};
export function nearbySignal(s: ShipState) {
  if (!s.freight || s.courier?.escort) return;
  const star = s.nav?.system ?? "khepri";
  return V.DistanceSquared(s.pos, signals[star].pos) <
    (star === "solis" ? 340 : 210) ** 2
    ? star
    : undefined;
}
export function nextTarget(nav: Navigation, b: Legacy) {
  const ids = targets(nav, !!b.network?.clue, b.network?.passage).map(
    ({ index }) => index,
  );
  ids.push(surveyIndex);
  if (
    nav.system === "lyr" &&
    b.scans?.includes("lyr") &&
    b.scans.length >= 2 &&
    !b.ships?.includes("astre")
  )
    ids.push(secretIndex);
  return ids[(ids.indexOf(nav.index) + 1) % ids.length];
}
export function secret(seed: number) {
  const rng = random(Math.imul(12641, seed));
  return point(
    "secret",
    "Crypte de l’Astre",
    -540 - rng() * 230,
    180 + rng() * 160,
    1140 + rng() * 395,
  );
}
export const noriaIndex = 92;
export const noria: Site = {
  name: "SOS · Noria",
  pos: banks[1].center,
  radius: 95,
};
export function objective(nav: Navigation) {
  if (nav.system === "voile" && nav.index === noriaIndex) return noria;
  if (nav.index === surveyIndex) return signals[nav.system];
  if (nav.index === secretIndex) return secret(nav.seed);
  const site = sites[nav.system][nav.index];
  return !site || site.action === "wreck" ? cache(nav.seed) : site;
}
export function route(here: System, dest: System, passage = false) {
  const queue: System[][] = [[here]],
    seen = new Set<System>([here]);
  for (const path of queue) {
    const current = path.at(-1)!;
    if (current === dest) return path;
    for (const site of sites[current])
      if (site.to && (passage || !site.worm) && !seen.has(site.to)) {
        seen.add(site.to);
        queue.push([...path, site.to]);
      }
  }
  return [];
}
// Pin only the destination. Each crossing recomputes the next hop. A manual
// waypoint replaces the pin, without touching the journal or the hold.
export function courseIndex(
  here: System,
  destination: System,
  passage = false,
) {
  if (here === destination)
    return sites[here].findIndex((site) => site.action !== undefined);
  const next = route(here, destination, passage)[1];
  return next ? sites[here].findIndex((site) => site.to === next) : -1;
}
export function plot(
  s: ShipState,
  b: Legacy,
  index: number,
  destination?: System,
) {
  if (!s.freight || s.courier?.escort || !s.hull) return false;
  const system = s.nav?.system ?? "khepri",
    n = network(b);
  if (
    destination &&
    (destination === system ||
      index < 0 ||
      (index !== courseIndex(system, destination) &&
        index !== courseIndex(system, destination, n.passage)))
  )
    return false;
  if (index === -1 && system === "khepri" && !s.haul) {
    s.nav = undefined;
    return true;
  }
  const next = {
    system,
    index,
    seed: n.seed,
    reverse: s.nav?.reverse,
    shortcut:
      destination && index === courseIndex(system, destination, true)
        ? n.passage
        : undefined,
    destination,
  };
  if (index === secretIndex) {
    if (
      system !== "lyr" ||
      !b.scans?.includes("lyr") ||
      b.scans.length < 2 ||
      b.ships?.includes("astre")
    )
      return false;
  } else if (
    index !== surveyIndex &&
    !targets(next, !!n.clue, n.passage).some((x) => x.index === index)
  )
    return false;
  leaveLane(s);
  s.guidanceStop = undefined;
  if (s.haul?.kind === "sealed" && s.haul.watch?.bend && index !== s.nav?.index)
    s.haul = { ...s.haul, watch: { ...s.haul.watch, bend: undefined } };
  s.nav = next;
  return true;
}
export function gateAxis(p: Site) {
  return p.to && p.pos.lengthSquared() > 1000 ** 2
    ? p.pos.normalizeToNew()
    : p.action === "rift" || p.action === "hunt"
      ? new V(-1, 0, 1).normalize()
      : V.Forward();
}
export function hiddenGate(system: System) {
  return sites[system].find((p) => p.worm);
}
export const discoveryRadius = 900;
export function discoverPassage(s: ShipState, b: Legacy) {
  if (!s.nav || !s.freight || b.network?.passage) return b;
  const gate = hiddenGate(s.nav.system);
  if (!gate || V.DistanceSquared(s.pos, gate.pos) > discoveryRadius ** 2) return b;
  return { ...b, network: { ...network(b), passage: true } };
}
export const apertureRadius = 78;
export const crossingSpeed = 36;

// Unit directions yield metres for the HUD. A physics step yields the
// fraction of that step where the ship touches the same inclined plane.
export function gateIntersection(gate: Site, origin: V, direction: V) {
  const axis = gateAxis(gate);
  const rate = V.Dot(axis, direction);
  if (Math.abs(rate) < 1e-10) return;
  const along = V.Dot(axis, gate.pos.subtract(origin)) / rate;
  if (along < 0) return;
  const at = origin.add(direction.scale(along));
  const margin = apertureRadius - V.Distance(at, gate.pos);
  // A point on the rim may round to either side after rotating into world space.
  return { at, along, margin: Math.abs(margin) < 1e-8 ? 0 : margin };
}

// Intersect the actual segment with the aperture. A selected objective is
// unnecessary and the end of a fast step can already be beyond the ring.
export function crossing(s: ShipState, prev: V, seed = 1) {
  if (!s.freight || !s.hull || s.courier?.escort || s.speed < crossingSpeed)
    return false;
  const system = s.nav?.system ?? "khepri";
  const list = sites[system];
  for (let index = 0; index < list.length; index++) {
    const p = list[index];
    if (
      !p.to ||
      V.DistanceSquared(s.pos, p.pos) > (90 + V.Distance(s.pos, prev)) ** 2
    )
      continue;
    const hit = gateIntersection(p, prev, s.pos.subtract(prev));
    if (!hit || hit.along > 1 + 1e-10 || hit.margin < 0) continue;
    leaveLane(s);
    s.nav = { seed, ...s.nav, system, index };
    if (V.DistanceSquared(s.pos, p.pos) > p.radius ** 2) s.pos.copyFrom(hit.at);
    return true;
  }
  return false;
}
export function jump(s: ShipState, tracked?: { star: System; index: number }) {
  if (
    !s.nav ||
    !s.hull ||
    !s.freight ||
    s.courier?.escort ||
    s.distance > s.target.radius
  )
    return false;
  const { system, seed } = s.nav,
    destination = tracked?.star ?? s.nav.destination,
    endpoint = tracked?.index ?? s.nav.endpoint,
    gate = objective(s.nav);
  if (!gate.to) return false;
  const dest = gate.to,
    entry = sites[dest].findIndex((x) => x.to === system);
  const exit = sites[dest][entry],
    planned =
      dest === destination && endpoint !== undefined
        ? endpoint
        : destination === "khepri" &&
            dest === destination &&
            s.haul?.kind === "ore"
          ? sites[dest].findIndex((site) => site.action === "forge")
          : destination
            ? courseIndex(dest, destination, s.nav.shortcut)
            : -1,
    index =
      planned >= 0
        ? planned
        : sites[dest].findIndex((p, i) => i !== entry && !p.worm),
    underway = planned >= 0 && dest !== destination;
  s.nav = {
    system: dest,
    seed,
    index,
    destination: underway ? destination : undefined,
    endpoint: underway ? endpoint : undefined,
    shortcut: underway ? s.nav.shortcut : undefined,
    tracking: tracked ? s.nav.tracking : undefined,
    delivery: s.nav.delivery,
    mandate: tracked ? s.nav.mandate : undefined,
    reverse: entry === 1,
    arrival: s.time,
  };
  if (s.haul?.kind === "sealed" && s.haul.watch)
    s.haul = {
      ...s.haul,
      watch: { destination: s.haul.watch.destination, origin: entry },
    };
  // The old system's obstacles no longer surround the ship.
  s.contact = s.nearest = Infinity;
  s.collisionAt = undefined;
  s.guidanceStop = undefined;
  // Orient the ship and its wing toward the real objective, including signals
  // and the vault which do not have an entry in the regular sites array.
  const dir = objective(s.nav).pos.subtract(exit.pos).normalize();
  s.pos.copyFrom(exit.pos.add(dir.scale(132)));
  s.q.copyFrom(
    Q.RotationYawPitchRoll(Math.atan2(dir.x, dir.z), -Math.asin(dir.y), 0),
  );
  s.spin.setAll(0);
  s.bank = 0;
  s.throttle = Math.min(s.specs.speed, s.speed);
  s.vel.copyFrom(dir.scale(s.throttle));
  regroup(s);
  return true;
}
export type Body = { pos: V; radius: number };
export function nearRoute(pos: V, radius: number, points: Site[]) {
  return points.some((a, i) =>
    points.slice(i + 1).some((b) => {
      const d = b.pos.subtract(a.pos),
        t = Math.max(
          0,
          Math.min(1, V.Dot(pos.subtract(a.pos), d) / d.lengthSquared()),
        );
      // A ship exits 132 m beyond the gate, facing its planned target.
      // Keep space for changing course immediately onto a long radial leg.
      const exit =
        (a.to && V.DistanceSquared(pos, a.pos) < 2000 ** 2) ||
        (b.to && V.DistanceSquared(pos, b.pos) < 2000 ** 2);
      const clearance = exit && d.lengthSquared() > 3000 ** 2 ? 165 : 90;
      return (
        V.DistanceSquared(pos, a.pos.add(d.scale(t))) <
        (radius + clearance) ** 2
      );
    }),
  );
}
const belts = new Map<string, Body[]>();
export function field(nav: Navigation) {
  const id = nav.system + nav.seed;
  let bodies = belts.get(id);
  if (bodies) return bodies;
  bodies = [];
  const oris = nav.system === "oris",
    rng = random(
      oris
        ? 642
        : nav.system === "lyr"
          ? 317
          : nav.system === "solis"
            ? 213
            : nav.system === "voile"
              ? 127
              : 508,
    );
  const points = [
    ...targets(nav, true, true).map((x) => x.site),
    signals[nav.system],
    ...(nav.system === "lyr" ? [secret(nav.seed)] : []),
  ];
  for (let i = 0; i < (oris ? 1250 : nav.system === "lyr" ? 780 : 135); i++) {
    const pos = new V(
      rng() * 3300 - 1650,
      (rng() - 0.5) * (oris ? 980 : 1800),
      rng() * 3800 - 860,
    );
    if (nav.system === "lyr") pos.y = pos.x * 0.19 + (rng() - 0.5) * 190;
    const radius = 7 + rng() ** 4 * (oris ? 86 : 44);
    if (
      nearRoute(pos, radius, points) ||
      bodies.some(
        (b) => V.DistanceSquared(b.pos, pos) < (radius + b.radius) ** 2,
      )
    )
      continue;
    bodies.push({ pos, radius });
  }
  // Secondary ridges along the outer freight corridors. Generate them
  // after the central belt so seed order and saved local bearings survive.
  if (oris || nav.system === "lyr") {
    const hub = sites[nav.system][2].pos;
    for (const end of [sites[nav.system][1], sites[nav.system].at(-1)!]) {
      const along = end.pos.subtract(hub).normalize();
      const flank = V.Cross(along, V.Up()).normalize();
      const up = V.Cross(flank, along);
      for (let i = 0; i < 100; i++) {
        const pos = V.Lerp(hub, end.pos, 0.28 + 0.57 * rng())
          .addInPlace(flank.scale((i % 2 ? 1 : -1) * (240 + 750 * rng())))
          .addInPlace(up.scale((rng() - 0.5) * 590));
        const radius = 18 + rng() ** 3 * 108;
        if (
          !nearRoute(pos, radius, points) &&
          !bodies.some(
            (b) => V.DistanceSquared(b.pos, pos) < (radius + b.radius) ** 2,
          )
        )
          bodies.push({ pos, radius });
      }
    }
  }
  belts.set(id, bodies);
  return bodies;
}
// A convoy war alternates between a raid, a counterattack and a ceasefire.
// Cargo deliveries change the next front. Diplomacy can end an ongoing raid.
export function war(n: Network) {
  if ((n.relief ?? 0) > n.elapsed) return "Trêve négociée";
  const cycle = n.elapsed % 270;
  if (cycle < 90) return "Route ouverte";
  if (cycle < 180)
    return (n.front ?? 0) >= 3 ? "Oris défendue" : "Blocus des Déliés";
  return (n.front ?? 0) < 0 ? "Repli des Veilleurs" : "Contre-offensive";
}
export function restricted(n: Network) {
  return war(n) === "Blocus des Déliés";
}
export function hostilePatrol(n: Network) {
  return restricted(n) && n.rebels < 2 && !n.convoy?.secured;
}
export function technology(b: Legacy) {
  const n = network(b);
  return {
    repair: b.pacts?.story[4]?.choice === 0,
    shield: market(b, "khepri").trust >= 2,
    coolant: market(b, "nacre").trust >= 2,
    scanner: n.watch >= 2,
    stealth: n.rebels >= 2,
  };
}
export function patrolPosition(t: number) {
  const a = t * 0.22;
  return new V(
    Math.cos(a) * 195,
    100 + 35 * Math.sin(2 * a),
    915 + Math.sin(a) * 195,
  );
}
const transit = sites.oris[0].pos.subtract(sites.oris[2].pos);
export const tessaVelocity = transit.scale(1 / 30);
export function tessaPosition(n: Network, time = 0) {
  const job = n.convoy;
  const seconds = job ? 48 - job.remaining + (job.paused ? 0 : time % 1) : 0;
  // Parallel track outside the mine hull, merging with the portal at the end.
  return V.Lerp(
    sites.oris[2].pos.add(new V(60, 16, -24)),
    sites.oris[0].pos,
    Math.min(1, seconds / 30),
  );
}
export function radioRange(s: ShipState, n: Network) {
  return s.nav?.system === "oris" && n.convoy && n.convoy.remaining > 18
    ? V.Distance(s.pos, tessaPosition(n, s.time))
    : Infinity;
}
export function canAnswer(s: ShipState, n: Network) {
  const job = n.convoy;
  return !!(
    job &&
    !job.paused &&
    !job.secured &&
    job.cover === undefined &&
    job.remaining >= 26 &&
    s.freight &&
    !s.courier?.escort &&
    s.hull > 0 &&
    radioRange(s, n) <= 240
  );
}
export function coverTessa(s: ShipState, b: Legacy) {
  const n = network(b),
    job = n.convoy;
  if (!job || !canAnswer(s, n) || !plot(s, b, 0)) return b;
  return { ...b, network: { ...n, convoy: { ...job, cover: 0 } } };
}
export function isOutpost(
  site: Site,
): site is Site & {
  action: Exclude<import("./missions").Port, "outpost" | "forge">;
} {
  switch (site.action) {
    case "haven":
    case "anvil":
    case "prism":
    case "echo":
    case "fjord":
    case "dawn":
    case "night":
    case "mine":
    case "refuge":
    case "ice":
    case "solar":
      return true;
    default:
      return false;
  }
}
export function stationRadius(site: Site) {
  return isOutpost(site) ? 46 : site.action === "scan" ? 13 : 0;
}
export function localBodies(nav: Navigation) {
  const id = nav.system + nav.seed;
  let bodies = solids.get(id);
  if (bodies) return bodies;
  bodies = [
    ...field(nav),
    ...sites[nav.system].flatMap((site) => {
      const radius = stationRadius(site);
      return radius ? [{ pos: site.pos, radius }] : [];
    }),
  ];
  solids.set(id, bodies);
  return bodies;
}
const solids = new Map<string, Body[]>();
export function price(n: Network) {
  return (
    (n.ore <= 6 ? 140 : 105) +
    (restricted(n) ? 45 : 0) +
    (n.watch >= 2 ? 15 : 0) +
    premium(n.accord?.side, "watch")
  );
}
export const aidPrice = (n: Network) => 115 + premium(n.accord?.side, "rebels");
export function cargo(s: ShipState) {
  return s.haul ? 6 : s.freight ? units(s.freight) : 0;
}
export function destinationText(s: ShipState) {
  if (s.haul?.kind === "noria")
    return s.haul.to === "echo" ? "Noria → Échos" : "Noria → Prisme";
  return s.haul?.kind === "delegation"
    ? "Délégation → Lyr"
    : s.haul?.kind === "sealed"
      ? "Fret clandestin × 6"
      : s.haul?.kind === "cells"
        ? "Cellules → Oris"
        : s.haul?.kind === "ore"
          ? "Minerai → Nacre"
          : "Secours → Umbra";
}
export type Job =
  | "analyze"
  | "salvage"
  | "hunt"
  | "board"
  | "peace"
  | "take"
  | "deliver"
  | "upgrade"
  | "delegate"
  | "scan"
  | "recover"
  | "restore"
  | "dock"
  | "rift";
export type Option = { job: Job; label: string };
export function options(s: ShipState, b: Legacy): Option[] {
  if (!s.nav || !s.freight || !s.hull) return [];
  const site = objective(s.nav),
    n = network(b),
    empty = !cargo(s),
    list: Option[] = [];
  const offer = (job: Job, label: string) => list.push({ job, label });
  const at = site.action;
  if (at === "signal" && !b.scans?.includes(s.nav.system))
    offer("analyze", "Analyser l’anomalie");
  if (
    at === "secret" &&
    b.scans?.includes("lyr") &&
    b.scans.length >= 2 &&
    !b.ships?.includes("astre")
  )
    offer("salvage", "Récupérer l’Astre");
  if (at === "hunt" && empty && !b.sentinel)
    offer("hunt", "Défier le Zénith · 240 CR");
  if (at === "ice" && s.haul?.kind === "delegation" && n.accord)
    offer("deliver", "Réconcilier les factions · Trêve de 90 s");
  if (isOutpost(site) && at !== "mine" && at !== "refuge")
    offer("board", "Panneau des missions");
  if (at === "outpost" || at === "forge") {
    if (
      !s.haul &&
      units(s.freight) &&
      at === (s.freight.from === "khepri" ? "forge" : "outpost")
    )
      offer("deliver", "Livrer la cargaison");
    if (at === "forge" && s.haul?.kind === "ore")
      offer("deliver", "Livrer le minerai · +" + s.haul.fee + " CR");
    if (at === "outpost" && empty && market(b, "khepri").stock >= 6)
      offer("take", "Cellules pour Oris · +" + (n.supply ? 100 : 145) + " CR");
    if (at === "outpost" && n.plans && !n.prototype)
      offer("restore", "Reconstruire le Spectre");
    if (!s.haul && !units(s.freight) && !s.freight.detour)
      offer("dock", "Ouvrir le quai");
  }
  if (at === "mine") {
    if (s.haul?.kind === "cells")
      offer("deliver", "Alimenter la mine · +" + s.haul.fee + " CR");
    if (empty && n.ore >= 6 && n.watch >= 0)
      offer("take", "Minerai pour Nacre · +" + price(n) + " CR");
    if (!n.refinery && n.watch >= 2 && b.credits >= 160)
      offer("upgrade", "Construire l’extracteur · −160 CR");
    if (!n.convoy && n.watch >= 2 && n.ore >= 6)
      offer(
        "delegate",
        restricted(n) && n.rebels < 2
          ? "Forcer le blocus · 6 minerais en danger"
          : "Affréter Tessa · +60 CR",
      );
  }
  if (at === "scan") {
    if (!n.clue) offer("scan", "Scanner la balise");
    if (empty)
      offer("take", "Aider les Déliés · +" + aidPrice(n) + " CR · Oris −1");
  }
  if (at === "refuge" && restricted(n) && n.rebels >= 1 && !s.haul)
    offer("peace", "Négocier la trêve · Déliés −1");
  if (at === "refuge" && s.haul?.kind === "aid")
    offer("deliver", "Livrer les secours · +" + s.haul.fee + " CR");
  if (at === "wreck" && n.clue && !n.plans)
    offer("recover", "Sauver les plans");
  if (at === "rift" && empty) offer("rift", "Entrer dans la Fracture");
  return list;
}
export function transact(s: ShipState, b: Legacy, job: Job): Legacy {
  if (
    !s.dockable ||
    !s.nav ||
    !s.freight ||
    !options(s, b).some((o) => o.job === job)
  )
    return b;
  const at = objective(s.nav).action;
  let n = { ...network(b) };
  let credits = b.credits,
    economy = b.economy;
  const m = {
    khepri: { ...market(b, "khepri") },
    nacre: { ...market(b, "nacre") },
  };
  switch (job) {
    case "analyze":
      return survey(b, s.nav.system);
    case "salvage":
      return grant(b, "astre");
    case "take":
      if (at === "outpost") {
        m.khepri.stock -= 6;
        economy = m;
        s.haul = { kind: "cells", fee: n.supply ? 100 : 145 };
      } else if (at === "mine") {
        s.haul = { kind: "ore", fee: price(n) };
        n.ore -= 6;
      } else s.haul = { kind: "aid", fee: aidPrice(n) };
      break;
    case "deliver": {
      // A return through a gate can end directly at the local delivery dock.
      // Reuse lane settlement so trade prices, reputation and bonuses agree.
      if (!s.haul) {
        const course = s.nav;
        s.nav = undefined;
        s.freight = { ...s.freight, detour: false, echo: undefined };
        const settled = interact(s, b);
        // Unloading a secondary shipment must not unpin a report or a bounty.
        if (
          !settled ||
          course.tracking !== undefined ||
          course.mandate !== undefined
        )
          s.nav = course;
        return settled?.bank ?? b;
      }
      const { kind, fee } = s.haul;
      credits += fee;
      s.haul = undefined;
      s.nav = { ...s.nav, delivery: undefined };
      if (kind === "delegation") {
        n = reconcile(n);
        break;
      }
      n.front = Math.min(
        4,
        Math.max(-3, (n.front ?? 0) + (kind === "aid" ? -2 : 1)),
      );
      if (kind === "cells") {
        n.supply = Math.min(5, n.supply + 1);
        n.ore = Math.min(24, n.ore + 6);
        n.watch = Math.min(10, n.watch + 2);
      } else if (kind === "ore") {
        economy = refine({ ...b, economy: m });
        n.watch = Math.min(10, n.watch + 1);
      } else {
        n.rebels = Math.min(10, n.rebels + 2);
        n.watch = Math.max(-2, n.watch - 1);
        if (n.convoy) n.convoy = { ...n.convoy, intercepted: false };
      }
      break;
    }
    case "peace":
      n.relief = n.elapsed + 90;
      n.rebels--;
      if (n.convoy) n.convoy = { ...n.convoy, intercepted: false };
      break;
    case "upgrade":
      credits -= 160;
      n.refinery = true;
      break;
    case "delegate":
      n.ore -= 6;
      n.convoy = {
        remaining: 48,
        fee: 60,
        paused: false,
        intercepted: restricted(n) && n.rebels < 2,
      };
      break;
    case "scan":
      n.clue = true;
      break;
    case "recover":
      n.plans = true;
      break;
    case "restore":
      n.prototype = true;
      break;
    case "dock":
      s.freight = {
        ...s.freight,
        order: undefined,
        phase: "offer",
        from: at === "forge" ? "nacre" : "khepri",
        scans: undefined,
        synced: undefined,
        armed: undefined,
      };
      s.nav = undefined;
      break;
    default:
      return b;
  }
  s.vel.setAll(0);
  s.throttle = 0;
  return { ...b, credits, economy, network: n };
}
function refine(b: Legacy) {
  const a = market(b, "nacre");
  return {
    khepri: market(b, "khepri"),
    nacre: {
      ...a,
      stock: Math.min(24, a.stock + 6),
      imports: Math.min(30, a.imports + 6),
      trust: Math.min(10, a.trust + 1),
    },
  };
}
// One strategic tick per second of actual flight. Nothing accrues in menus.
export function simulate(b: Legacy, s?: ShipState): Legacy {
  if (!b.network) return b;
  const n = { ...b.network, elapsed: b.network.elapsed + 1 };
  let next = { ...b, network: n };
  if (n.elapsed % 270 === 0) n.front = Math.trunc((n.front ?? 0) / 2);
  if (n.elapsed % 45 === 0) {
    if (n.supply && n.ore < 24) {
      n.supply--;
      n.ore = Math.min(24, n.ore + (n.refinery ? 12 : 6));
    }
    const k = market(b, "khepri"),
      a = market(b, "nacre");
    next.economy = {
      khepri: { ...k, stock: Math.min(24, k.stock + 2) },
      nacre: {
        ...a,
        stock: Math.max(0, a.stock - 2),
        imports: Math.max(0, a.imports - 3),
      },
    };
  }
  if (n.convoy && !n.convoy.paused) {
    n.convoy = { ...n.convoy, remaining: n.convoy.remaining - 1 };
    const job = n.convoy;
    if (
      s &&
      job.cover !== undefined &&
      job.cover < 8 &&
      job.remaining >= 18 &&
      s.nav?.system === "oris" &&
      s.hull &&
      V.DistanceSquared(s.pos, tessaPosition(n)) <= 155 ** 2
    ) {
      job.cover++;
      if (job.cover === 8) {
        job.intercepted = false;
        job.fee += 30;
      }
    }
    if (!n.convoy.remaining) {
      if (!n.convoy.intercepted || n.rebels >= 2) {
        next.credits += n.convoy.fee;
        n.front = Math.min(4, (n.front ?? 0) + 1);
        next.economy = refine(next);
      } else n.front = Math.max(-3, (n.front ?? 0) - 1);
      n.convoy = undefined;
    }
  }
  return next;
}

export const discoveries: Record<System, { story: string; skill?: Skill }> = {
  khepri: {
    story:
      "Les oscillations cachent les coordonnées d’une arche prise dans la glace de Lyr.",
  },
  oris: {
    story: "Une boussole minière pointe sous les anneaux de Lyr.",
    skill: "repair",
  },
  voile: {
    story: "Dans le bruit du Voile, une voix murmure le nom du vaisseau perdu.",
    skill: "phase",
  },
  umbra: {
    story:
      "Le signal émis par les Déliés précède son propre envoi de douze secondes.",
    skill: "jam",
  },
  lyr: {
    story: "Deux fréquences différentes ouvrent la crypte. L’une résonne ici.",
    skill: "salvage",
  },
  solis: {
    story:
      "Le jet dévoile le rythme des deux soleils et la séquence de tir du Zénith.",
    skill: "rupture",
  },
};
export function survey(b: Legacy, system: System): Legacy {
  if (b.scans?.includes(system)) return b;
  const skill = discoveries[system].skill;
  const next = { ...b, scans: [...(b.scans ?? []), system] };
  return skill && !learned(b, skill)
    ? { ...next, archives: [...(b.archives ?? []), skill] }
    : { ...next, credits: b.credits + 60 };
}
