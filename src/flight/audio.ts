import type { GameSettings } from "./model";
export class CockpitAudio {
  context?: AudioContext;
  master?: GainNode;
  engine?: OscillatorNode;
  thrust?: GainNode;
  start(settings: GameSettings) {
    if (!this.context) {
      const ctx = (this.context = new AudioContext());
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      this.thrust = ctx.createGain();
      this.thrust.gain.value = 0;
      this.thrust.connect(this.master);
      this.engine = ctx.createOscillator();
      this.engine.type = "triangle";
      this.engine.connect(this.thrust);
      this.engine.start();
    }
    if (this.context.state === "suspended") void this.context.resume();
    this.update(settings, 0, false);
  }
  update(settings: GameSettings, speed: number, flying: boolean) {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.master!.gain.setTargetAtTime(
      settings.muted ? 0 : settings.volume / 100,
      now,
      0.04,
    );
    this.engine!.frequency.setTargetAtTime(45 + speed * 0.25, now, 0.08);
    this.thrust!.gain.setTargetAtTime(
      flying ? 0.04 + speed * 0.00046 : 0,
      now,
      0.08,
    );
  }
  ping(freq = 580) {
    if (!this.context) return;
    const c = this.context,
      t = c.currentTime,
      osc = c.createOscillator(),
      gain = c.createGain();
    osc.frequency.value = freq;
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.16);
    gain.gain.value = 0.16;
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.master!);
    osc.start();
    osc.stop(t + 0.24);
  }
}
