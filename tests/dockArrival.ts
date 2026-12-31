import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { afterBattle, encounter } from "../src/flight/pacts";
import { goal, jobs, plotGoal } from "../src/flight/missions";
import { defaults, type SaveGame } from "../src/flight/model";
import { organize } from "../src/flight/formation";
import { atNadir } from "./interception";

// A detour via Nacre after the bounty. Cargo, a survey and Nadir's core
// all reach the same dock, with the survey chosen in the route selector.
export function arrival() {
  const { s, b } = atNadir();
  const legacy = afterBattle(b, encounter(s, b)!, false);
  legacy.scans = ["khepri"];
  legacy.missions!.pin = 0;
  const ship = enterSector(legacy);
  ship.freight = { from: "nacre", phase: "loaded" };
  plotGoal(ship, legacy, goal(legacy, jobs[0]), 0);
  organize(ship, 3, "Escorte");
  return { ship, legacy };
}
const { ship, legacy } = arrival();
export const data: SaveGame = {
  version: 1,
  completed: 0,
  best: 0,
  legacy,
  sector: sectorSave(ship),
  settings: {
    ...defaults,
    quality: "Éco",
    keys: { ...defaults.keys, dock: "KeyH" },
  },
};
