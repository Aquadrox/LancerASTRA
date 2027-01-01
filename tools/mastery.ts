// Use the first Nadir patrol to compare the same targets across all hulls.
// Trigger once on the first boss. Keep firing, including during the withdrawal.
import { allCraft } from "../src/flight/fleet";
import {
  createRun,
  choose,
  depart,
  freshLegacy,
  type Legacy,
} from "../src/flight/expedition";
import { assignRupture } from "../src/flight/talents";
import { enterCombat } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";

const seeds = [123, 1, 2, 3, 4, 5];
for (const gun of [0, 1]) {
  for (const mode of ["base", "burst", "sustain"] as const) {
    let escapes = 0,
      heat = 0,
      won = 0,
      seconds = 0,
      overheat = 0,
      peak = 0;
    for (const craft of allCraft)
      for (const seed of seeds) {
        const profile: Legacy = {
          ...freshLegacy(),
          archives: ["rupture"],
          credits: 150,
        };
        const bank = assignRupture(profile, mode);
        const run = depart(
          choose(createRun(seed, craft, bank), 0),
          0,
          bank,
          "nadir",
        );
        const s = enterCombat(run, bank),
          f = s.fight!,
          input = newInput();
        input.keys.add("assist");
        input.fire = true;
        f.gun = gun;
        let start = 0,
          status = "flight",
          max = 0;
        for (let tick = 0; tick < 5400 && status === "flight"; tick++) {
          const first = f.nadir === "salvo";
          if (first && !f.skillUsed) {
            f.activate(s);
            start = f.time;
          }
          status = s.tick(input);
          if (first) {
            max = Math.max(max, f.heat);
            if (f.nadir === "escort") {
              escapes++;
              seconds += f.time - start;
              heat += f.heat;
              peak += max;
              if (max === 100) overheat++;
            }
          }
        }
        if (status === "flight")
          throw Error("Combat bloqué " + seed + " " + craft);
        if (status === "success") won++;
      }
    console.log(gun ? "canon" : "laser", mode, {
      won,
      escapes,
      overheat,
      seconds: (seconds / escapes).toFixed(2),
      peak: (peak / escapes).toFixed(1),
      heat: (heat / escapes).toFixed(1),
    });
  }
}
