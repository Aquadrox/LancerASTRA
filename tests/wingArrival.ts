import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { network } from "../src/flight/atlas";
import { organize } from "../src/flight/formation";
import { defaults, type SaveGame } from "../src/flight/model";

// Old control profile with Y already in use. The third wingman is still
// 1,978 m behind the pilot, the gap in the original short-sector save.
const b = freshLegacy();
b.network = { ...network(b), seed: 81 };
const s = enterSector(b);
s.nav = { system: "oris", index: 1, seed: 81 };
s.pos.copyFrom(s.target.pos).z -= 82;
s.haul = { kind: "ore", fee: 127 };
organize(s, 3, "Escorte");
s.group!.sync = true;
s.group!.members[2].p[2] = s.pos.z - 1978;
const { rally, ...oldKeys } = defaults.keys;
export const data = {
  version: 1,
  completed: 0,
  best: 0,
  legacy: b,
  sector: sectorSave(s),
  settings: {
    ...defaults,
    quality: "Éco",
    keys: { ...oldKeys, ability: "KeyY" },
  },
} satisfies Omit<SaveGame, "settings"> & {
  settings: Omit<SaveGame["settings"], "keys"> & {
    keys: Omit<typeof defaults.keys, "rally">;
  };
};
