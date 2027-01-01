import { type Encounter, patrol, type Enemy } from "./combat";
import { emptyGunnery, type Gunnery } from "./gunnery";
import { ShipState, step, type FlightInput } from "./model";

export const passes = ["Repérage", "Avec conseils", "Vol libre"] as const;
export type Pass = 0 | 1 | 2;
export const passSeconds = 10;
const frames = passSeconds / step;
export type PassScore = Gunnery & {
  followed: boolean;
  handoff: boolean;
  recovered: boolean;
};
export function accuracy(hits: number, shots: number) {
  return shots ? Math.round((100 * hits) / shots) : undefined;
}

// A fast close pass to starboard, then a slower crossing behind the starting
// position. Position and interception velocity use the same clock and curve.
function flyBy(target: Enemy, t: number) {
  const u = (t - 3.8) / 1.55;
  const z = Math.tanh(u);
  target.pos.set(
    patrol.x + 78 * Math.sin(0.56 * t),
    patrol.y + 18 * Math.sin(1.12 * t),
    patrol.z - 246 * z,
  );
  target.vel.set(
    78 * 0.56 * Math.cos(0.56 * t),
    18 * 1.12 * Math.cos(1.12 * t),
    (-246 * (1 - z * z)) / 1.55,
  );
  target.bank = -0.42 * Math.sin(0.56 * t);
  target.flash = Math.max(0, target.flash - step);
}

export class PursuitTrial {
  ticks = 0;
  score: PassScore = {
    ...emptyGunnery(),
    followed: false,
    handoff: false,
    recovered: false,
  };
  constructor(readonly pass: Pass) {}
  get closed() {
    return this.ticks >= frames;
  }
  get remaining() {
    return Math.max(0, frames - this.ticks) * step;
  }
  prepare(f: Encounter, i: FlightInput) {
    const e = f.enemies[0];
    i.missile = false;
    const closed = this.closed;
    flyBy(e, this.ticks++ * step);
    if (closed) {
      i.tap = i.fire = false;
      return;
    }
    if (i.keys.has("assist")) this.score.followed = true;
    else if (this.score.followed) this.score.handoff = true;
  }
}

function trainingShip(pass: Pass) {
  const s = new ShipState(true),
    f = s.fight!;
  f.pursuit = new PursuitTrial(pass);
  f.gunnery = f.pursuit.score;
  f.enemies.length = 1;
  f.enemies[0].name = "Cible mobile";
  flyBy(f.enemies[0], 0);
  f.missiles = 0;
  return s;
}

export class PursuitSession {
  ship = trainingShip(0);
  finished = false;
  interrupted = false;
  scores: Partial<Record<Pass, PassScore>> = {};
  get trial() {
    return this.ship.fight!.pursuit!;
  }
  restart(pass: Pass) {
    this.ship = trainingShip(pass);
    this.finished = this.interrupted = false;
    // A new baseline starts a fresh comparison.
    if (pass === 0) this.scores = {};
    delete this.scores[pass];
    delete this.scores[2];
  }
  tick(input: FlightInput) {
    if (this.finished) return;
    // Let the pilot read the briefing without spending any of the ten seconds.
    if (!this.trial.ticks && !input.fire && !input.tap) return;
    if (this.ship.tick(input) === "lost") {
      this.interrupted = this.finished = true;
    } else if (this.trial.closed && !this.ship.fight!.shots.length) {
      this.finished = true;
      this.scores[this.trial.pass] = { ...this.trial.score };
    }
  }
}
