import { cargo, network } from "./atlas";
import { pledge, type Side } from "./accord";
import type { Legacy } from "./expedition";
import type { ShipState } from "./model";
import { cargoGoal, plotGoal, station } from "./missions";

export function accordLock(s: ShipState, b: Legacy) {
  if (s.courier?.escort) return "Attends le retour de Mira.";
  if (station(s) !== "mine") return "Rejoins les mines d’Oris.";
  if (network(b).convoy) return "Attends l’arrivée de Tessa.";
  if (cargo(s)) return "Vide ta soute.";
  return "";
}

export function sign(s: ShipState, b: Legacy, side: Side): Legacy {
  const n = network(b);
  if (n.accord || accordLock(s, b)) return b;
  return { ...b, network: pledge(n, side) };
}

// The delegation travels as ordinary freight. Losing the ship leaves the
// accord in force and the mine can dispatch a new delegation.
export function mediate(s: ShipState, b: Legacy) {
  if (!network(b).accord || accordLock(s, b)) return false;
  s.haul = { kind: "delegation", fee: 0 };
  const goal = cargoGoal(s);
  if (goal && plotGoal(s, b, goal)) return true;
  s.haul = undefined;
  return false;
}
