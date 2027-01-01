import type { ShipState } from "./model";
import type { Craft } from "./fleet";
import type { Cue } from "./combat";

export type Effect =
  | Cue
  | "resonance"
  | "miss"
  | "button"
  | "select"
  | "damage"
  | "shield"
  | "discharge"
  | "convoy"
  | "empty"
  | "success"
  | "lost"
  | "boost"
  | "hot"
  | "ready";

export const groups = ["engine", "combat", "alerts"] as const;
export type Group = (typeof groups)[number];
export type Mix = Record<Group, number>;
export const presets = {
  Équilibré: { engine: 74, combat: 80, alerts: 85 },
  Priorité: { engine: 38, combat: 52, alerts: 100 },
  Discret: { engine: 26, combat: 30, alerts: 46 },
} satisfies Record<string, Mix>;

export const routeSound = {
  boost: "engine",
  rupture: "combat",
  shoot: "combat",
  cannon: "combat",
  hit: "combat",
  salvo: "combat",
  explosion: "combat",
  lost: "combat",
  lock: "alerts",
  warning: "alerts",
  damage: "alerts",
  shield: "alerts",
  discharge: "alerts",
  convoy: "alerts",
  empty: "alerts",
  hot: "alerts",
  ready: "alerts",
  resonance: "alerts",
  miss: "alerts",
  siphon: "alerts",
  loot: "alerts",
  success: "alerts",
  button: "ui",
  select: "ui",
} as const satisfies Record<Effect, Group | "ui">;

export function level(percent: number) {
  return Number.isFinite(percent) ? Math.max(0, Math.min(1, percent / 100)) : 0;
}

// Ratios refer to the same recorded drive. The throttle raises the filter
// before the ship reaches cruising speed and falls as soon as it brakes.
const tone: Record<Craft, number> = {
  vanguard: 1,
  sillage: 1.24,
  cormoran: 0.78,
  orage: 0.86,
  rempart: 0.71,
  alcyon: 0.93,
  astre: 1.09,
  spectre: 1.16,
};
export function engineVoice(
  craft: Craft,
  speed: number,
  throttle: number,
  boost: boolean,
) {
  const load = boost ? 1 : Math.min(1, Math.max(0, throttle));
  const power = Math.min(1, Math.max(0, speed));
  return {
    pitch: tone[craft] * (0.79 + 0.57 * power + 0.14 * load),
    cutoff: 410 + load * 1450 + power * 620 + (boost ? 1050 : 0),
    gain: 0.068 + load * 0.09 + power * 0.078,
  };
}

// Project onto ship-right without allocating vectors in the sound loop.
// Retain some level on both channels, even with the emitter directly abeam.
export function beamPan(s: ShipState) {
  const f = s.fight;
  const origin = f?.enemies.find((e) => e.id === f.beam?.source)?.pos;
  if (!origin) return 0;
  const x = origin.x - s.pos.x,
    y = origin.y - s.pos.y,
    z = origin.z - s.pos.z;
  const q = s.q;
  const side =
    x * (1 - 2 * (q.y * q.y + q.z * q.z)) +
    y * 2 * (q.x * q.y + q.w * q.z) +
    z * 2 * (q.x * q.z - q.w * q.y);
  return Math.max(
    -0.75,
    Math.min(0.75, side / Math.max(1, Math.hypot(x, y, z))),
  );
}
