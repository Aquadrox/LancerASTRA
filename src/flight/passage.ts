import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { alertKind, arrivalBanner } from "./alerts";
import { discoveryRadius, hiddenGate } from "./atlas";
import type { Legacy } from "./expedition";
import type { ShipState } from "./model";

const receptionRadius = 5300;
export const signalLevels = 5;

// Only coarse readings reach the cockpit. No waypoint, range or system name.
export function passageSignal(s: ShipState, b: Legacy) {
  if (
    !s.nav ||
    !s.freight ||
    b.network?.passage ||
    !b.scans?.includes(s.nav.system) ||
    s.moored ||
    !s.hull ||
    s.fight ||
    s.courier?.escort ||
    alertKind(s) ||
    arrivalBanner(s)
  )
    return;
  const gate = hiddenGate(s.nav.system);
  if (!gate) return;
  const delta = gate.pos.subtract(s.pos);
  const range = delta.length();
  if (range >= receptionRadius || range <= discoveryRadius) return;

  // Actual radial velocity, independent of throttle and where the pilot
  // is looking. A small dead zone covers coasting to rest and tangent passes.
  const closing = V.Dot(delta, s.vel) / range;
  const trend =
    closing > 1 ? "Se renforce" : closing < -1 ? "Faiblit" : "Stable";
  const level = Math.ceil(
    (signalLevels * (receptionRadius - range)) /
      (receptionRadius - discoveryRadius),
  );

  // Eight directions relative to the hull. Avoid a false "straight ahead"
  // when approaching directly backwards or flying with a tilted camera.
  const { x, y, z } = delta.applyRotationQuaternion(s.q.conjugate());
  const centered = Math.abs(z) / range >= Math.cos(Math.PI / 30);
  const sector = Math.round((Math.atan2(x, y) * 4) / Math.PI);
  const direction = bearingLabel(x, y, z, centered);
  return {
    level,
    trend,
    direction,
    turn: centered ? undefined : sector * 45,
  } as const;
}

function bearingLabel(x: number, y: number, z: number, centered: boolean) {
  if (centered) return z > 0 ? "Devant" : "Demi-tour";
  if (z < 0) return "Derrière";
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? "Droite" : "Gauche";
  return y > 0 ? "Haut" : "Bas";
}

export type PassageSignal = NonNullable<ReturnType<typeof passageSignal>>;
