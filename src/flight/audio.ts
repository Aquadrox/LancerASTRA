import type { GameSettings } from "./model";
import type { Cue } from "./combat";
import burst from "../sounds/burst.wav?inline";
import drive from "../sounds/drive.wav?inline";
import heavy from "../sounds/heavy.wav?inline";
import laser from "../sounds/laser.wav?inline";
import missile from "../sounds/missile.wav?inline";
import impact from "../sounds/impact.wav?inline";
import boost from "../sounds/boost.wav?inline";
import button from "../sounds/switch.wav?inline";

const sounds = { burst, drive, heavy, laser, missile, impact, boost, button };
type Sample = keyof typeof sounds;
type Effect =
  | Cue
  | "resonance"
  | "miss"
  | "button"
  | "select"
  | "damage"
  | "empty"
  | "success"
  | "lost"
  | "boost"
  | "hot"
  | "ready";
type Layer = [Sample, number, number, number?]; // sample, level, pitch ratio, delay (seconds)
const layers: Record<Effect, Layer[]> = {
  resonance: [
    ["button", 0.28, 1.4],
    ["boost", 0.12, 1.7, 0.045],
  ],
  miss: [["button", 0.23, 0.55]],
  rupture: [
    ["heavy", 0.48, 0.62],
    ["burst", 0.32, 0.72, 0.14],
  ],
  button: [["button", 0.48, 1]],
  select: [
    ["button", 0.48, 0.76],
    ["button", 0.34, 1.22, 0.065],
  ],
  damage: [
    ["impact", 0.41, 0.6],
    ["burst", 0.21, 1.8],
  ],
  hit: [["impact", 0.19, 1.3]],
  shoot: [
    ["laser", 0.29, 1.62],
    ["button", 0.19, 0.67],
  ],
  cannon: [
    ["heavy", 0.65, 1.2],
    ["impact", 0.29, 0.83],
  ],
  explosion: [["burst", 0.78, 1]],
  boost: [["boost", 0.29, 1.14]],
  salvo: [["missile", 0.68, 1]],
  loot: [
    ["button", 0.34, 1.3],
    ["impact", 0.16, 1.7, 0.05],
  ],
  lock: [["button", 0.47, 1.05]],
  warning: [["impact", 0.19, 0.85]],
  empty: [["button", 0.55, 0.62]],
  hot: [["heavy", 0.16, 1.7]],
  ready: [["button", 0.3, 1.28]],
  success: [
    ["impact", 0.19, 1.4],
    ["boost", 0.16, 1.6],
  ],
  lost: [["burst", 0.86, 0.75]],
};
// Short cockpit signals remain distinct from exterior sounds.
const signals: Partial<Record<Effect, number[]>> = {
  lock: [1160, 1520],
  warning: [490, 490, 490],
  empty: [380, 215],
  hot: [640, 325],
  ready: [950],
  loot: [900, 1240],
  success: [710, 1050, 1430],
};
export class CockpitAudio {
  private ctx?: AudioContext;
  private master?: GainNode;
  private thrust?: GainNode;
  private engine?: AudioBufferSourceNode;
  private buffers: Partial<Record<Sample, AudioBuffer>> = {};
  private recent = new Map<Effect, number>();
  private accelerating = false;
  private jet?: GainNode;
  private lastVolume = -1;

  start(settings: GameSettings) {
    if (!this.ctx) {
      if (!window.AudioContext) return;
      const ctx = (this.ctx = new AudioContext());
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 7;
      limiter.ratio.value = 8;
      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(limiter).connect(ctx.destination);
      this.thrust = ctx.createGain();
      this.thrust.gain.value = 0;
      this.thrust.connect(this.master);
      for (const name of Object.keys(sounds) as Sample[]) {
        // Inline PCM keeps the double-click edition independent of file permissions.
        const data = atob(sounds[name].split(",")[1]);
        const bytes = Uint8Array.from(data, (ch) => ch.charCodeAt(0));
        void ctx
          .decodeAudioData(bytes.buffer)
          .then((buffer) => {
            this.buffers[name] = buffer;
            if (name === "drive") {
              const loop = (this.engine = ctx.createBufferSource());
              loop.buffer = buffer;
              loop.loop = true;
              loop.connect(this.thrust!);
              loop.start();
            } else if (name === "button") this.play("button");
          })
          .catch(() => console.warn("Son indisponible", name));
      }
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.update(settings, 0, false);
  }
  update(
    settings: GameSettings,
    speed: number,
    flying: boolean,
    boosting = false,
  ) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const volume = settings.muted ? 0 : settings.volume / 100;
    if (volume !== this.lastVolume) {
      this.master!.gain.setTargetAtTime(volume, now, 0.012);
      this.lastVolume = volume;
    }
    const power = Math.min(1, speed / 205);
    this.engine?.playbackRate.setTargetAtTime(0.88 + 0.86 * power, now, 0.14);
    this.thrust!.gain.setTargetAtTime(
      flying ? 0.105 + power * 0.22 : 0,
      now,
      0.09,
    );
    const active = flying && boosting;
    if (active && !this.accelerating) this.play("boost");
    if (!active && this.accelerating)
      this.jet?.gain.setTargetAtTime(0, now, 0.08);
    this.accelerating = active;
  }
  play(effect: Effect, pan = 0) {
    const c = this.ctx;
    if (!c || !this.master || this.lastVolume === 0) return;
    const now = c.currentTime;
    // A slow frame can contain several simulation ticks. Avoid stacked copies.
    if (
      now - (this.recent.get(effect) ?? -1) <
      (effect === "boost" ? 0.34 : 0.045)
    )
      return;
    this.recent.set(effect, now);
    const position = c.createStereoPanner();
    position.pan.value = Math.min(0.85, Math.max(-0.85, pan));
    position.connect(this.master);
    for (const [sample, level, pitch, delay = 0] of layers[effect]) {
      const buffer = this.buffers[sample];
      if (!buffer) continue;
      const source = c.createBufferSource(),
        gain = c.createGain();
      source.buffer = buffer;
      source.playbackRate.value = pitch * (0.95 + Math.random() * 0.1);
      gain.gain.value = level;
      if (effect === "boost") this.jet = gain;
      source.connect(gain).connect(position);
      source.start(now + delay);
    }
    signals[effect]?.forEach((frequency, i) => {
      const start = now + i * (effect === "warning" ? 0.145 : 0.08);
      const signal = c.createOscillator(),
        envelope = c.createGain();
      signal.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(0.07, start + 0.004);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.125);
      signal.connect(envelope).connect(position);
      signal.start(start);
      signal.stop(start + 0.13);
    });
  }
}
