import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { itinerary, escortRoutes } from "./escortRoutes";
import type { Courier } from "./convoy";
import type { Order, Raid } from "./escort";

// The entry side is relative to the direction of the convoy, even in free flight.
const profiles = {
  sweep: {
    name: "Intercepteur",
    weapon: "Rafale double",
    order: "Attaquer",
    hp: 122,
    first: 1.05,
    interval: 1.75,
    damage: 14,
    guarded: 8,
  },
  dive: {
    name: "Bombardier",
    weapon: "Canon de siège",
    order: "Protéger",
    hp: 205,
    first: 1.45,
    interval: 2.3,
    damage: 36,
    guarded: 6,
  },
  jam: {
    name: "Brouilleur",
    weapon: "Surcharge thermique",
    order: "Regrouper",
    hp: 154,
    first: 0.9,
    interval: 1.9,
    damage: 18,
    guarded: 9,
  },
} as const satisfies Record<
  string,
  {
    name: string;
    weapon: string;
    order: Order;
    hp: number;
    first: number;
    interval: number;
    damage: number;
    guarded: number;
  }
>;
type Pattern = keyof typeof profiles;
function contact(kind: Pattern, side: 1 | -1) {
  return {
    kind,
    side,
    ...profiles[kind],
    bearing: kind === "dive" ? "Haut" : side === 1 ? "Droite" : "Gauche",
  } as const;
}
const right = contact("sweep", 1),
  left = contact("sweep", -1);
const above = contact("dive", 1),
  reverse = contact("dive", -1);
const port = contact("jam", -1),
  starboard = contact("jam", 1);
// One numeric key per accepted contract. Existing saves without a plan retain
// the original trajectory and damage, including the market escort with Sol.
const plans = [
  [right, above, port],
  [reverse, starboard, left],
  [port, right, above],
  [left, reverse, starboard],
  [above, port, right],
  [starboard, left, reverse],
] as const;
export function ambushPlan(
  serial: number,
  from: Courier["from"],
  chapter: boolean,
) {
  return (
    (serial - 1 + (chapter ? 0 : from === "khepri" ? 2 : 4)) % plans.length
  );
}
export const waves = escortRoutes.direct.waves;
export const leadTime = 3;
export function threat(r: Raid, index = r.wave - 1) {
  if (r.plan === undefined) return;
  if (index === 3 && r.route === "aurore")
    return r.plan % 2 === 0 ? left : right;
  return plans[r.plan]?.[index];
}
export function ambushWarning(job: Courier) {
  const r = job.escort;
  if (!r || r.plan === undefined) return;
  const seconds = itinerary(r).waves[r.wave] - job.elapsed;
  if (seconds > 0 && seconds <= leadTime) return threat(r, r.wave);
}
export const hullAtWave = (r: Raid) => threat(r)?.hp ?? 90 + 25 * r.wave;

// Stay inside the swept corridor. Keep the approach short of the hull at
// the destination, even if the pilot never fires during the last wave.
export function attackPosition(
  kind: Pattern,
  side: number,
  dir: number,
  cargo: V,
  t: number,
) {
  const approach = Math.exp(-0.75 * t);
  let x, y, z;
  if (kind === "sweep") {
    x = 138 * Math.cos(t * 1.25);
    y = 46 + 20 * Math.sin(t * 2);
    z = 133 + 120 * approach;
  } else if (kind === "dive") {
    x = 52 * Math.sin(1.4 * t);
    y = 62 + 103 * approach + 17 * Math.sin(1.8 * t);
    z = 178 + 109 * approach;
  } else {
    x = 102 + 38 * Math.cos(t * 1.65);
    y = -61 + 25 * Math.sin(2.1 * t);
    z = 148 + 93 * approach;
  }
  return new V(
    dir * side * x,
    y,
    Math.max(-68, Math.min(1860, cargo.z + dir * z)),
  );
}
