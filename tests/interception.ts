import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { jump, network } from "../src/flight/atlas";
import { accept, current, objectiveFor } from "../src/flight/pacts";
import { updateJob } from "../src/flight/missions";
import { defaults, type SaveGame } from "../src/flight/model";

// Arrive at Nadir's signal with two unrelated surveys still in the log.
export function atNadir() {
  let b = freshLegacy();
  b.network = { ...network(b), seed: 81 };
  const s = enterSector(b);
  b = updateJob(s, b, 0, "accept");
  b = updateJob(s, b, 6, "accept");
  b = accept(s, b, "veil");
  for (let i = 0; i < 2; i++) {
    s.pos.copyFrom(s.target.pos);
    if (!jump(s, objectiveFor(current(b)!, false)))
      throw Error("Portail manquant");
  }
  s.pos.copyFrom(s.target.pos);
  s.vel.setAll(0);
  s.time = 5;
  return { s, b };
}
const { s, b } = atNadir();
export const data: SaveGame = {
  version: 1,
  completed: 0,
  best: 0,
  legacy: b,
  sector: sectorSave(s),
  settings: {
    ...defaults,
    quality: "Éco",
    keys: { ...defaults.keys, priorities: "KeyG", right: "KeyL" },
  },
};
