import { station as port } from "./missions";
import { station, type ShipState } from "./model";
import { refinery } from "./freight";
import { leaveLane } from "./lane";

// The refinery faces the opposite way. Its open platform extends out
// from the solid refinery nose, leaving the collision volume unchanged.
export const nacreDeckZ = refinery.pos.z - 116;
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
  const nacre = port(ship) === "forge";
  const start = nacre ? nacreDeckZ - ship.pos.z : ship.pos.z - station.z;
  const approach = nacre ? 78 : 116;
  const aligned = ease(t, 0, 1.65);
  // Clear the station rim before crossing laterally from an oblique approach.
  const axial = ease(t, 0, start < approach ? 0.8 : 1.65);
  const travel = ease(t, 1.65, 5);
  const settle = ease(t, 4.1, 5.3);
  const open = ease(t, 1, 2.55);
  const lift = ease(t, 4.85, berthSeconds);
  return {
    nacre,
    x: ship.pos.x * (1 - aligned),
    y: ship.pos.y * (1 - aligned) - settle * 1.1,
    z: start * (1 - axial) + axial * approach - (approach - 14) * travel,
    open,
    lift,
    travel,
    settle,
    phase: t < 1 ? 0 : t < 2.55 ? 1 : t < 4.85 ? 2 : t < berthSeconds ? 3 : 4,
  };
}

export function requestBerth(ship: ShipState) {
  const here = port(ship);
  if (here !== "outpost" && here !== "forge") return false;
  leaveLane(ship);
  ship.throttle = ship.bank = 0;
  ship.vel.setAll(0);
  ship.spin.setAll(0);
  ship.drive.tick(false, false, 0);
  ship.guidanceStop = undefined;
  return true;
}
