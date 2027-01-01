import { Encounter, patrol, type Enemy } from "./combat";
import { build, freshLegacy } from "./expedition";
import { ShipState, step, type FlightInput } from "./model";
import type { RuptureMode } from "./talents";

export const trialSeconds = 10;
const frames = trialSeconds / step;
export type TrialScore = {
  damage: number;
  opening: number;
  peak: number;
  hits: number;
  fired: number;
  heat: number[];
  mode: RuptureMode;
  gun: number;
};

// Time starts at the first trigger pull. Projectiles already in flight can still
// land after the window closes, even with a slow cannon and a distant target.
export class Trial {
  ticks = 0;
  private motion = 0;
  score: TrialScore;
  constructor(mode: RuptureMode, gun: number) {
    this.score = {
      mode,
      gun,
      damage: 0,
      opening: 0,
      peak: 0,
      hits: 0,
      fired: 0,
      heat: [0],
    };
  }
  get remaining() {
    return (frames - this.ticks) * step;
  }
  get closed() {
    return this.ticks >= frames;
  }
  prepare(f: Encounter, s: ShipState, input: FlightInput) {
    input.missile = false;
    if (this.closed) input.fire = input.tap = false;
    if (!this.ticks && (input.fire || input.tap)) {
      this.score.gun = f.gun;
      f.activate(s);
    }
    const target = f.enemies[0];
    this.move(target, this.motion * step);
    if (f.skillUsed) this.motion++;
  }
  private move(e: Enemy, t: number) {
    // Analytical velocity lets the normal lead indicator track the figure eight.
    e.pos.set(
      patrol.x + 86 * Math.sin(t),
      patrol.y + 29 * Math.sin(2 * t),
      patrol.z + 325,
    );
    e.vel.set(86 * Math.cos(t), 58 * Math.cos(2 * t), 0);
    e.flash = Math.max(0, e.flash - step);
    e.bank = 0.25 * Math.cos(t);
  }
  recordHit(damage: number) {
    this.score.damage += damage;
    this.score.hits++;
    if (this.ticks <= 2.5 / step) this.score.opening += damage;
  }
  measure(f: Encounter) {
    if (!f.skillUsed || this.closed) return;
    this.ticks++;
    this.score.peak = Math.max(this.score.peak, f.heat);
    if (this.ticks % 6 === 0) this.score.heat.push(f.heat);
  }
}

// Deliberately accepts no pilot or save. Every run starts from the same stock
// Vanguard, independent of purchases, daily restrictions and suspended flights.
export function rangeShip(mode: RuptureMode, gun = 0) {
  const mods = build([], {
    ...freshLegacy(),
    archives: ["rupture"],
    equipped: "rupture",
    rupture: mode,
  });
  const s = new ShipState(false, mods.drive);
  const f = (s.fight = new Encounter(undefined, mods));
  s.pos.copyFrom(patrol);
  f.drill = new Trial(mode, gun);
  f.gun = gun;
  f.enemies.length = 1;
  const target = f.enemies[0];
  target.name = "Cible mobile";
  target.pos.copyFromFloats(patrol.x, patrol.y, patrol.z + 325);
  f.missiles = 0;
  return s;
}

export class RangeSession {
  scores: TrialScore[] = [];
  finished = false;
  interrupted = false;
  ship: ShipState;
  constructor(mode: RuptureMode) {
    this.ship = rangeShip(mode);
  }
  get trial() {
    return this.ship.fight!.drill!;
  }
  restart(mode: RuptureMode, gun: number) {
    this.finished = this.interrupted = false;
    this.ship = rangeShip(mode, gun);
  }
  tick(input: FlightInput) {
    if (this.finished) return;
    const f = this.ship.fight!;
    if (this.ship.tick(input) === "lost") {
      this.finished = this.interrupted = true;
    } else if (this.trial.closed && !f.shots.length) {
      this.finished = true;
      const score = this.trial.score;
      this.scores = this.scores.filter(
        (s) => s.mode !== score.mode || s.gun !== score.gun,
      );
      this.scores.push(score);
    }
  }
}
