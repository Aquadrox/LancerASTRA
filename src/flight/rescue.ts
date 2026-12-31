import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { Courier } from "./convoy";
import type { Raid } from "./escort";

export const rescuePay = 100;
export const callAt = 13;
export const lastCall = 20;
export const transferSeconds = 4;
export const captureRadius = 36;
export type Rescue = {
  phase: "veille" | "appel" | "secours" | "à bord" | "clos";
  transfer: number;
};

// A stationary capsule above the traffic plane. Its position is independent
// of Mira's lateral avoidance and is reproducible after a save.
export function capsule(job: Courier) {
  const outbound = job.from === "khepri";
  return new V(outbound ? -111 : 111, 76, outbound ? 1210 : 566);
}
export const busy = (r: Raid) => r.rescue?.phase === "secours";
export function dispatch(job?: Courier) {
  const raid = job?.escort,
    rescue = raid?.rescue;
  if (!job || !raid || !rescue || job.paused || raid.integrity <= 0)
    return false;
  if (rescue.phase === "appel" && job.elapsed < lastCall) {
    rescue.phase = "secours";
    raid.allyFlash = 0;
  } else if (rescue.phase === "secours") rescue.phase = "clos";
  else return false;
  return true;
}
export const inReach = (wing: V, beacon: V) =>
  V.DistanceSquared(wing, beacon) <= captureRadius ** 2;
export function rescueTick(job: Courier, raid: Raid, dt: number) {
  const rescue = raid.rescue;
  if (!rescue) return;
  if (rescue.phase === "veille" && job.elapsed >= callAt)
    rescue.phase = "appel";
  if (rescue.phase === "appel" && job.elapsed >= lastCall)
    rescue.phase = "clos";
  if (rescue.phase !== "secours") return;
  if (!inReach(V.FromArray(raid.wing), capsule(job))) return;
  rescue.transfer = Math.min(transferSeconds, rescue.transfer + dt);
  if (rescue.transfer >= transferSeconds) rescue.phase = "à bord";
}
