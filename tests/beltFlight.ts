import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { network } from "../src/flight/atlas";
import { organize, type Layout } from "../src/flight/formation";
import { defaults, type SaveGame } from "../src/flight/model";

export function beltFlight(system: "oris" | "lyr", layout: Layout) {
  const b = freshLegacy();
  b.network = { ...network(b), seed: 81 };
  const s = enterSector(b);
  s.nav = { system, index: 2, seed: 81 };
  s.haul = { kind: "ore", fee: 127 };
  s.pos.copyFrom(s.target.pos).z -= system === "lyr" ? 470 : 1500;
  organize(s, 3, layout);
  return { s, b };
}
const { s, b } = beltFlight("lyr", "V");
export const data: SaveGame = {
  version: 1,
  completed: 0,
  best: 0,
  legacy: b,
  sector: sectorSave(s),
  settings: {
    ...defaults,
    quality: "Éco",
    keys: { ...defaults.keys, weapon: "KeyH" },
  },
};
