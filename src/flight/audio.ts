import type { Enemy } from "./combat";
import { travelVoice } from "./travel";
import type { GameSettings, ShipState, FlightInput } from "./model";
import {
  groups,
  level,
  presets,
  engineVoice,
  beamPan,
  audiblePasses,
  routeSound,
  type Group,
  type Effect,
} from "./mix";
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
  discharge: [
    ["laser", 0.3, 0.53],
    ["impact", 0.18, 0.7],
  ],
  shield: [
    ["impact", 0.38, 1.65],
    ["laser", 0.13, 2.25],
  ],
  convoy: [["impact", 0.3, 0.78]],
  damage: [
    ["impact", 0.54, 0.6],
    ["burst", 0.31, 1.35],
  ],
  hit: [["impact", 0.19, 1.3]],
  shoot: [
    ["laser", 0.29, 1.62],
    ["button", 0.19, 0.67],
  ],
  cannon: [
    ["heavy", 0.48, 1.2],
    ["impact", 0.29, 0.83],
  ],
  explosion: [["burst", 0.58, 1]],
  boost: [["boost", 0.205, 1.14]],
  ignition: [
    ["button", 0.5, 0.82],
    ["impact", 0.36, 0.72],
  ],
  decelerate: [
    ["laser", 0.14, 0.76],
    ["button", 0.32, 0.58, 0.11],
  ],
  cancelCharge: [["button", 0.35, 0.54]],
  portal: [
    ["impact", 0.34, 0.54],
    ["boost", 0.22, 1.72],
  ],
  wormhole: [
    ["burst", 0.18, 0.83],
    ["laser", 0.15, 0.52, 0.06],
  ],
  salvo: [["missile", 0.51, 1]],
  // A short intake and mechanical latch leave the beam and lock tones audible.
  siphon: [
    ["boost", 0.105, 2.15],
    ["button", 0.32, 0.74, 0.09],
    ["impact", 0.12, 1.85, 0.13],
  ],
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
  lost: [["burst", 0.62, 0.75]],
};
// Short cockpit signals remain distinct from exterior sounds.
const signals: Partial<Record<Effect, number[]>> = {
  lock: [1160, 1520],
  warning: [550, 550, 550],
  convoy: [760, 430, 760],
  empty: [380, 215],
  hot: [640, 325],
  ready: [950],
  loot: [900, 1240],
  success: [710, 1050, 1430],
};
// Reuse the textured middle of the existing mono thrust recording. Crossfade
// the seam once on decode, leaving the original afterburner intact.
function thrustLoop(ctx: BaseAudioContext, boost: AudioBuffer) {
  const rate = boost.sampleRate;
  const start = Math.round(rate * 0.25),
    length = Math.round(rate * 1.2),
    fade = Math.round(rate * 0.08);
  const clip = ctx.createBuffer(1, length, rate);
  const src = boost.getChannelData(0),
    out = clip.getChannelData(0);
  out.set(src.subarray(start, start + length));
  for (let i = 0; i < fade; i++) {
    const a = i / fade;
    out[length - fade + i] =
      (1 - a) * out[length - fade + i] + a * src[start - fade + i];
  }
  return clip;
}
function thrustChannel(ctx: AudioContext, clip: AudioBuffer, out: GainNode) {
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain(),
    pan = ctx.createStereoPanner();
  source.buffer = clip;
  source.loop = true;
  filter.type = "bandpass";
  filter.Q.value = 0.68;
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(pan).connect(out);
  return { source, filter, gain, pan };
}

export class CockpitAudio {
  private thrustClip?: AudioBuffer;
  private travel?: ReturnType<typeof thrustChannel>;
  private passes = new Map<Enemy, ReturnType<typeof thrustChannel>>();
  private ctx?: AudioContext;
  private master?: GainNode;
  private thrust?: GainNode;
  private engine?: AudioBufferSourceNode;
  private buffers: Partial<Record<Sample, AudioBuffer>> = {};
  private recent = new Map<Effect, number>();
  private accelerating = false;
  private jet?: GainNode;
  private lastVolume = -1;
  private buses!: Record<Group | "ui", GainNode>;
  private filter?: BiquadFilterNode;
  private duck?: GainNode;
  private lastMix?: GameSettings["mix"];
  private charging = false;
  private beam?: {
    tone: OscillatorNode;
    pan: StereoPannerNode;
    gain: GainNode;
  };
  private demo?: GainNode;
  private ready?: Promise<void[]>;
  private sampleId = 0;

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
      this.duck = ctx.createGain();
      this.duck.connect(this.master);
      this.buses = {
        engine: ctx.createGain(),
        combat: ctx.createGain(),
        alerts: ctx.createGain(),
        ui: this.master,
      };
      this.buses.engine.connect(this.duck);
      this.buses.combat.connect(this.duck);
      this.buses.alerts.connect(this.master);
      this.thrust = ctx.createGain();
      this.thrust.gain.value = 0;
      this.filter = ctx.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.Q.value = -3;
      this.thrust.connect(this.filter).connect(this.buses.engine);
      this.ready = Promise.all(
        (Object.keys(sounds) as Sample[]).map(async (name) => {
          // Inline PCM keeps the double-click edition independent of file permissions.
          const data = atob(sounds[name].split(",")[1]);
          const bytes = Uint8Array.from(data, (ch) => ch.charCodeAt(0));
          await ctx
            .decodeAudioData(bytes.buffer)
            .then((buffer) => {
              this.buffers[name] = buffer;
              if (name === "drive") {
                const loop = (this.engine = ctx.createBufferSource());
                loop.buffer = buffer;
                loop.loop = true;
                loop.connect(this.thrust!);
                loop.start();
              } else if (name === "boost")
                this.thrustClip = thrustLoop(ctx, buffer);
              else if (name === "button") this.play("button");
            })
            .catch(() => console.warn("Son indisponible", name));
        }),
      );
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.applyMix(settings, this.ctx.currentTime);
  }
  private applyMix(settings: GameSettings, now: number) {
    const volume = settings.muted ? 0 : level(settings.volume);
    if (volume !== this.lastVolume) {
      this.master!.gain.setTargetAtTime(volume, now, 0.012);
      this.lastVolume = volume;
    }
    const mix = settings.mix ?? presets.Équilibré;
    if (mix !== this.lastMix) {
      for (const group of groups)
        this.buses[group].gain.setTargetAtTime(level(mix[group]), now, 0.015);
      this.lastMix = mix;
    }
  }
  update(
    settings: GameSettings,
    ship?: ShipState,
    drive?: FlightInput["travel"],
  ) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.applyMix(settings, now);
    if (ship) {
      const voice = engineVoice(
        ship.craft,
        ship.speed / ship.drive.spec.boostSpeed,
        ship.throttle / ship.specs.speed,
        ship.boosting,
      );
      this.engine?.playbackRate.setTargetAtTime(voice.pitch, now, 0.14);
      this.filter!.frequency.setTargetAtTime(voice.cutoff, now, 0.07);
      this.thrust!.gain.setTargetAtTime(voice.gain, now, 0.09);
    } else this.thrust!.gain.setTargetAtTime(0, now, 0.045);
    const active = !!ship?.boosting;
    if (active && !this.accelerating) this.play("boost");
    if (!active && this.accelerating)
      this.jet?.gain.setTargetAtTime(0, now, 0.08);
    this.accelerating = active;
    this.followBeam(ship, now);
    this.followPasses(ship, now);
    this.followTravel(ship?.freight ? drive : undefined, now);
  }

  private followTravel(drive: FlightInput["travel"], now: number) {
    if (
      !drive ||
      !this.thrustClip ||
      !this.lastVolume ||
      !this.lastMix?.engine
    ) {
      if (this.travel) {
        this.travel.gain.gain.setTargetAtTime(0, now, 0.016);
        this.travel.source.stop(now + 0.085);
        this.travel = undefined;
      }
      return;
    }
    const voice = travelVoice(drive);
    if (!this.travel) {
      this.travel = thrustChannel(
        this.ctx!,
        this.thrustClip,
        this.buses.engine,
      );
      this.travel.source.playbackRate.value = voice.pitch;
      this.travel.filter.frequency.value = voice.cutoff;
      this.travel.source.start(now);
    }
    const ch = this.travel;
    ch.source.playbackRate.setTargetAtTime(voice.pitch, now, 0.06);
    ch.filter.frequency.setTargetAtTime(voice.cutoff, now, 0.06);
    ch.gain.gain.setTargetAtTime(voice.gain, now, 0.045);
  }

  private followPasses(ship: ShipState | undefined, now: number) {
    const clip = this.thrustClip;
    if (!clip) return;
    const audible =
      this.lastVolume && this.lastMix?.engine && ship?.fight ? ship : undefined;
    if (!audible && !this.passes.size) return;
    const voices = audible ? audiblePasses(audible, this.passes) : [];
    for (const [enemy, ch] of this.passes) {
      if (voices.some((v) => v.enemy === enemy)) continue;
      ch.gain.gain.setTargetAtTime(0, now, 0.012);
      ch.source.stop(now + 0.075);
      this.passes.delete(enemy);
    }
    for (const v of voices) {
      let ch = this.passes.get(v.enemy);
      if (!ch) {
        ch = thrustChannel(this.ctx!, clip, this.buses.engine);
        ch.pan.pan.value = v.pan;
        ch.filter.frequency.value = v.cutoff;
        ch.source.playbackRate.value = v.pitch;
        ch.source.start(now, (v.enemy.id * 0.37) % clip.duration);
        this.passes.set(v.enemy, ch);
      }
      ch.pan.pan.setTargetAtTime(v.pan, now, 0.032);
      ch.filter.frequency.setTargetAtTime(v.cutoff, now, 0.05);
      ch.source.playbackRate.setTargetAtTime(v.pitch, now, 0.045);
      ch.gain.gain.setTargetAtTime(v.gain, now, 0.04);
    }
  }

  // A charge can be interrupted by a kill or a pause. Never schedule its
  // discharge ahead of the simulation, particularly on a slow frame.
  private followBeam(ship: ShipState | undefined, now: number) {
    const beam = ship?.fight?.beam;
    if (!ship || !beam || !this.lastVolume || !this.lastMix?.alerts) {
      if (this.beam) {
        this.beam.gain.gain.setTargetAtTime(0, now, 0.015);
        this.beam.tone.stop(now + 0.09);
        this.beam = undefined;
        this.release(now);
      }
      return;
    }
    const charging = beam.charge > 0,
      side = beamPan(ship);
    if (!this.beam) {
      const tone = this.ctx!.createOscillator(),
        gain = this.ctx!.createGain();
      tone.type = "triangle";
      gain.gain.value = 0;
      const pan = this.ctx!.createStereoPanner();
      pan.pan.value = side;
      tone.connect(gain).connect(pan).connect(this.buses.alerts);
      this.beam = { tone, gain, pan };
      this.charging = true;
      gain.gain.setTargetAtTime(0.093, now, 0.02);
      tone.start();
      this.soften(now);
    }
    if (this.charging !== charging) {
      this.charging = charging;
      this.beam.gain.gain.setTargetAtTime(charging ? 0.093 : 0.068, now, 0.02);
      if (!charging) this.play("discharge", side);
    }
    this.beam.pan.pan.setTargetAtTime(side, now, 0.04);
    this.beam.tone.frequency.setTargetAtTime(
      charging ? 400 + 520 * (1 - beam.charge / 1.35) : 139,
      now,
      0.028,
    );
  }

  private soften(now: number) {
    const gain = this.duck!.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0.42, now, 0.016);
  }
  private release(now: number) {
    this.duck!.gain.setTargetAtTime(1, now, 0.12);
  }
  stopPreview() {
    this.sampleId++;
    if (!this.demo) return;
    this.demo.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.012);
    this.demo = undefined;
  }
  async preview(group: Group, settings: GameSettings) {
    this.stopPreview();
    this.start(settings);
    const id = this.sampleId;
    await this.ready;
    if (id !== this.sampleId || !this.ctx || !this.lastVolume) return;
    const out = (this.demo = this.ctx.createGain());
    out.connect(this.buses[group]);
    if (group === "engine" && this.thrustClip) {
      // Let the pilot check both channels without having to start a fight.
      const now = this.ctx.currentTime;
      for (const side of [-1, 1]) {
        const ch = thrustChannel(this.ctx, this.thrustClip, out);
        const start = now + (side === -1 ? 0 : 0.88);
        ch.pan.pan.value = side * 0.75;
        ch.filter.frequency.value = 900;
        ch.source.playbackRate.setValueAtTime(1.67, start);
        ch.source.playbackRate.linearRampToValueAtTime(0.89, start + 0.7);
        ch.gain.gain.setValueAtTime(0, start);
        ch.gain.gain.linearRampToValueAtTime(0.36, start + 0.28);
        ch.gain.gain.linearRampToValueAtTime(0, start + 0.75);
        ch.source.start(start);
        ch.source.stop(start + 0.76);
      }
      return;
    }
    this.emit(
      group === "engine" ? "boost" : group === "combat" ? "cannon" : "warning",
      0,
      out,
    );
  }
  play(effect: Effect, pan = 0) {
    const c = this.ctx;
    if (!c || !this.lastVolume) return;
    const group = routeSound[effect];
    if (group !== "ui" && !this.lastMix?.[group]) return;
    const now = c.currentTime;
    // A slow frame can contain several simulation ticks. Avoid stacked copies.
    const spacing =
      effect === "boost"
        ? 0.34
        : effect === "damage" || effect === "shield"
          ? 0.21
          : 0.045;
    if (now - (this.recent.get(effect) ?? -1) < spacing) return;
    this.recent.set(effect, now);
    if (
      !this.beam &&
      (effect === "warning" ||
        effect === "convoy" ||
        effect === "hot" ||
        effect === "empty" ||
        effect === "shield" ||
        effect === "damage")
    ) {
      this.soften(now);
      this.release(now + 0.4);
    }
    this.emit(effect, pan, this.buses[group]);
  }

  private emit(effect: Effect, pan: number, out: GainNode) {
    const c = this.ctx!;
    const now = c.currentTime;
    const position = c.createStereoPanner();
    position.pan.value = Math.min(0.85, Math.max(-0.85, pan));
    position.connect(out);
    for (const [sample, level, pitch, delay = 0] of layers[effect]) {
      const buffer = this.buffers[sample];
      if (!buffer) continue;
      const source = c.createBufferSource(),
        gain = c.createGain();
      source.buffer = buffer;
      source.playbackRate.value = pitch * (0.95 + Math.random() * 0.1);
      gain.gain.value = level;
      if (effect === "boost" && out === this.buses.engine) this.jet = gain;
      source.connect(gain).connect(position);
      source.start(now + delay);
    }
    signals[effect]?.forEach((frequency, i) => {
      const start = now + i * (effect === "warning" ? 0.145 : 0.08);
      const signal = c.createOscillator(),
        envelope = c.createGain();
      signal.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(
        effect === "warning" || effect === "convoy" ? 0.115 : 0.084,
        start + 0.004,
      );
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.125);
      signal.connect(envelope).connect(position);
      signal.start(start);
      signal.stop(start + 0.13);
    });
  }
}
