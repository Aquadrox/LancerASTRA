import { Encounter, patrol, beamCharge } from "./combat";
import { build, freshLegacy } from "./expedition";
import { ShipState, step, type FlightInput } from "./model";
import type { PhaseMode } from "./talents";

// Each pulse uses the same locked aim, warning, sound and collision as elite beams.
export const initialShield = 60;
const period = 135; // 2.25 s at 60 Hz
export const pulses = 4;
export type Outcome = "Esquivé" | "Traversé" | "Touché";
export class EvasionTrial {
  started = false;
  ticks = 0;
  outcomes: Outcome[] = [];
  private current: Outcome = "Esquivé";
  damage = 0;
  protectedDamage = 0;
  restored = 0;
  constructor(readonly mode: PhaseMode) {}
  get remaining() {
    return (period * pulses - this.ticks) * step;
  }
  get closed() {
    return this.ticks >= period * pulses;
  }
  get avoided() {
    return this.outcomes.filter((x) => x !== "Touché").length;
  }
  contact(damage: number, phased: boolean) {
    if (phased) {
      this.protectedDamage += damage;
      if (this.current !== "Touché") this.current = "Traversé";
    } else {
      this.damage += damage;
      this.current = "Touché";
    }
  }
  prepare(f: Encounter, s: ShipState, i: FlightInput) {
    if (!this.started && !(i.fire || i.tap)) return;
    this.started = true;
    if (this.ticks % period === 0) {
      const source = f.enemies[0];
      this.current = "Esquivé";
      f.beam = {
        source: source.id,
        aim: s.pos.asArray(),
        charge: beamCharge,
        burn: 0.55,
      };
    }
    this.ticks++;
  }
  finishPulse(f: Encounter) {
    if (
      this.started &&
      !f.beam &&
      this.outcomes.length < Math.ceil(this.ticks / period)
    ) {
      this.outcomes.push(this.current);
      f.note(this.current, 0.32);
    }
  }
}
function simulator(mode: PhaseMode) {
  const mods = build([], {
    ...freshLegacy(),
    archives: ["phase"],
    equipped: "phase",
    phaseShift: mode,
  });
  const s = new ShipState(false, mods.drive);
  const f = (s.fight = new Encounter(undefined, mods));
  s.pos.copyFrom(patrol);
  s.shield = initialShield;
  f.evasion = new EvasionTrial(mode);
  f.enemies.length = 1;
  const turret = f.enemies[0];
  turret.name = "Tourelle";
  turret.pos.copyFromFloats(patrol.x, patrol.y, patrol.z + 325);
  f.missiles = 0;
  return s;
}
export class EvasionSession {
  scores = new Map<PhaseMode, EvasionTrial>();
  finished = false;
  interrupted = false;
  ship: ShipState;
  constructor(mode: PhaseMode) {
    this.ship = simulator(mode);
  }
  get trial() {
    return this.ship.fight!.evasion!;
  }
  restart(mode: PhaseMode) {
    this.finished = this.interrupted = false;
    this.ship = simulator(mode);
  }
  tick(i: FlightInput) {
    if (this.finished) return;
    if (this.ship.tick(i) === "lost") {
      this.finished = this.interrupted = true;
      return;
    }
    this.trial.finishPulse(this.ship.fight!);
    if (this.trial.closed) {
      this.finished = true;
      this.scores.set(this.trial.mode, this.trial);
    }
  }
}
