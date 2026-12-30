export type ThrusterSpec = {
  capacity: number;
  costPerSecond: number;
  rechargePerSecond: number;
  cooldownSeconds: number;
  restartFraction: number;
  boostSpeed: number;
};
export const vanguardDrive: Readonly<ThrusterSpec> = {
  capacity: 100,
  costPerSecond: 31,
  rechargePerSecond: 13,
  cooldownSeconds: 3,
  restartFraction: 0.25,
  boostSpeed: 205,
};
// Hull supplies the base drive. A loadout can provide a derived spec without changing the hull.
export class Thruster {
  private charge: number;
  private held = false;
  cooling = 0;
  exhausted = false;
  active = false;
  constructor(readonly spec: Readonly<ThrusterSpec>) {
    this.charge = spec.capacity;
  }
  snapshot() {
    return {
      charge: this.charge,
      cooling: this.cooling,
      exhausted: this.exhausted,
    };
  }
  restore(data: ReturnType<Thruster["snapshot"]>) {
    this.charge = data.charge;
    this.cooling = data.cooling;
    this.exhausted = data.exhausted;
    this.active = this.held = false;
  }
  get percent() {
    return (100 * this.charge) / this.spec.capacity;
  }
  get ready() {
    return (
      this.cooling <= 0 &&
      this.charge >= this.spec.capacity * this.spec.restartFraction
    );
  }
  tick(pressed: boolean, enabled: boolean, dt: number) {
    const freshPress = pressed && !this.held;
    this.held = pressed;
    const tuning = this.spec;
    if (this.exhausted && this.ready && freshPress && enabled)
      this.exhausted = false;
    this.active = pressed && enabled && !this.exhausted;
    if (this.active) {
      this.charge = Math.max(0, this.charge - tuning.costPerSecond * dt);
      if (this.charge < 1e-8) {
        this.charge = 0;
        this.active = false;
        this.exhausted = true;
        this.cooling = tuning.cooldownSeconds;
      }
    } else if (this.cooling > 0) {
      this.cooling = Math.max(0, this.cooling - dt);
      if (this.cooling < 1e-8) this.cooling = 0;
    } else {
      this.charge = Math.min(
        tuning.capacity,
        this.charge + tuning.rechargePerSecond * dt,
      );
    }
  }
}
