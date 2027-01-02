import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { crossingSpeed, gateIntersection, sites } from "./atlas";
import { alertKind, arrivalBanner } from "./alerts";
import type { FlightInput, ShipState } from "./model";

export type GateAim = {
  name: string;
  distance: number;
  margin: number;
  angle: number;
  side: "Gauche" | "Droite" | "Haut" | "Bas";
  action: "correct" | "brake" | "pass" | "accelerate";
};

// Only read the current flight. Looking at a gate never redirects a route.
export function gateAim(
  s: ShipState,
  input: FlightInput,
  passage = false,
): GateAim | undefined {
  const drive = input.travel;
  if (
    !s.freight ||
    !s.hull ||
    s.moored ||
    s.freight.lane ||
    s.courier?.escort ||
    input.cruise ||
    input.keys.has("assist") ||
    input.bypass ||
    (drive && !drive.manual) ||
    arrivalBanner(s) ||
    alertKind(s)
  )
    return;

  // Travel locks the nose at ignition. In ordinary flight even a sideways
  // drift can take the hull through a gate, regardless of the reticle.
  const speed = s.speed;
  const direction =
    drive?.axis ?? (drive || speed < 1 ? s.forward : s.vel.normalizeToNew());
  let best: GateAim | undefined;
  const list = sites[s.nav?.system ?? "khepri"];
  for (const [index, gate] of list.entries()) {
    if (!gate.to || (gate.worm && !passage)) continue;
    const distance = V.Distance(s.pos, gate.pos);
    if (!drive && s.nav?.index !== index && distance > 5000) continue;
    const hit = gateIntersection(gate, s.pos, direction);
    if (!hit) continue;
    const inside = hit.margin >= 0;
    // Keep a near miss visible up close. Farther away restrict corrections
    // to a narrow approach so incidental gates don't crowd the cockpit.
    if (!inside && -hit.margin > Math.max(150, distance * 0.12)) continue;
    // A crossing takes priority over a correction for a different gate.
    if (best) {
      const bestInside = best.margin >= 0;
      if (bestInside && !inside) continue;
      if (bestInside === inside && best.distance <= distance) continue;
    }

    const delta = gate.pos.subtract(hit.at);
    const local = delta
      .subtract(direction.scale(V.Dot(delta, direction)))
      .applyRotationQuaternion(s.q.conjugate());
    best = {
      name: gate.name,
      distance,
      margin: hit.margin,
      angle: Math.atan2(-local.y, local.x),
      side:
        Math.abs(local.x) >= Math.abs(local.y)
          ? local.x >= 0
            ? "Droite"
            : "Gauche"
          : local.y > 0
            ? "Haut"
            : "Bas",
      action: inside
        ? !drive && speed < crossingSpeed
          ? "accelerate"
          : "pass"
        : drive?.axis
          ? "brake"
          : "correct",
    };
  }
  return best;
}
