import { step, travelFrames, type FlightInput } from "./model";

type Drive = FlightInput["travel"];

// Full charge is not ignition. Guidance can still be lining up and a rock
// can cancel the launch even on the very last tick.
export function travelPhase(drive: Drive) {
  if (!drive) return "idle";
  if (drive.axis) return "locked";
  return drive.frames >= travelFrames ? "aligning" : "charging";
}
export type TravelPhase = ReturnType<typeof travelPhase>;

export function travelCountdown(frames: number) {
  return (Math.ceil((travelFrames - frames) * step * 10) / 10).toFixed(1);
}

export function travelCue(before: TravelPhase, after: TravelPhase) {
  if (after === before) return;
  if (after === "locked") return "ignition";
  if (before === "locked") return "decelerate";
  if (after === "idle") return "cancelCharge";
}

// Use simulation time for the sweep. A pause, a gate or a slow frame must
// never leave an ignition scheduled in Web Audio.
export function travelVoice(drive: NonNullable<Drive>) {
  if (drive.axis) return { pitch: 1.12, cutoff: 540, gain: 0.185 };
  const charge = Math.min(1, drive.frames / travelFrames);
  return {
    pitch: 0.66 + 1.24 * charge * charge,
    cutoff: 280 + 1100 * charge * charge,
    gain: 0.07 + 0.23 * charge,
  };
}
