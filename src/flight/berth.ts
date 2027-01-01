import { station as port } from "./missions";
import { station, type ShipState } from "./model";
import { leaveLane } from "./lane";

export const berthSeconds = 5.6;
export const phases = [
  "Alignement",
  "Ouverture du sas",
  "Entrée au hangar",
  "Ancrage magnétique",
  "À quai",
] as const;
function ease(t: number, start: number, end: number) {
  const u = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

// Render-only coordinates in the station frame. The checkpoint always
// references the safe exterior position, even halfway through the doors.
export function berthPose(ship: ShipState, seconds: number) {
  const t = Math.min(berthSeconds, Math.max(0, seconds));
  const aligned = ease(t, 0, 1.65);
  // Clear the station rim before crossing laterally from an oblique approach.
  const axial = ease(t, 0, ship.pos.z - station.z < 116 ? 0.8 : 1.65);
  const travel = ease(t, 1.65, 5);
  const settle = ease(t, 4.1, 5.3);
  const open = ease(t, 1, 2.55);
  const lift = ease(t, 4.85, berthSeconds);
  return {
    x: ship.pos.x * (1 - aligned),
    y: ship.pos.y * (1 - aligned) - settle * 1.1,
    z: (ship.pos.z - station.z) * (1 - axial) + axial * 116 - 102 * travel,
    open,
    lift,
    travel,
    settle,
    phase: t < 1 ? 0 : t < 2.55 ? 1 : t < 4.85 ? 2 : t < berthSeconds ? 3 : 4,
  };
}

export function requestBerth(ship: ShipState) {
  if (port(ship) !== "outpost") return false;
  leaveLane(ship);
  ship.throttle = ship.bank = 0;
  ship.vel.setAll(0);
  ship.spin.setAll(0);
  ship.drive.tick(false, false, 0);
  ship.guidanceStop = undefined;
  return true;
}
