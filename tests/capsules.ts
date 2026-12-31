import { freshLegacy } from "../src/flight/expedition";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { briefs, chapters, accept } from "../src/flight/pacts";
import { surveyIndex, network } from "../src/flight/atlas";
import { defaults, type SaveGame } from "../src/flight/model";

const b = freshLegacy();
b.network = { ...network(b), seed: 81 };
b.pacts = {
  serial: 3,
  history: [],
  story: chapters.slice(0, 3).map((id) => {
    const { title, choices } = briefs(b)[id],
      v = choices[0];
    return {
      id,
      title,
      decision: v.text,
      pay: v.pay,
      delta: "",
      after: v.after,
      choice: 0,
    };
  }),
};
const s = enterSector(b);
s.nav = { system: "umbra", index: 2, seed: 81 };
s.pos.copyFrom(s.target.pos);
const legacy = accept(s, b, "echoes");
s.nav = { ...s.nav, system: "voile", index: surveyIndex };
s.pos.copyFrom(s.target.pos);
export const data: SaveGame = {
  version: 1,
  completed: 0,
  best: 0,
  legacy,
  sector: sectorSave(s),
  settings: {
    ...defaults,
    quality: "Éco",
    keys: { ...defaults.keys, dock: "KeyH" },
  },
};
