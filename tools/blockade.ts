import { allCraft } from "../src/flight/fleet";
import { network, sites, transact } from "../src/flight/atlas";
import { enterCombat, enterSector } from "../src/flight/checkpoint";
import { interceptSeconds } from "../src/flight/combat";
import { interceptPatrol } from "../src/flight/blockade";
import { freshLegacy } from "../src/flight/expedition";
import { newInput } from "../src/flight/model";
for (const missiles of [false, true])
  for (const craft of allCraft) {
    let wins = 0,
      worst = 0,
      total = 0,
      min = 100;
    for (let seed = 1; seed <= 12; seed++) {
      const bank = freshLegacy();
      bank.craft = craft;
      bank.network = { ...network(bank), seed, elapsed: 100, watch: 2 };
      const sector = enterSector(bank);
      sector.nav = { system: "oris", index: 2, seed };
      sector.pos.copyFrom(sites.oris[2].pos);
      const b = transact(sector, bank, "delegate");
      const s = enterCombat(interceptPatrol(sector, b)!, b);
      const i = newInput();
      i.keys.add("assist");
      i.fire = true;
      let state = "flight";
      while (state === "flight" && s.time < interceptSeconds + 1) {
        i.missile = missiles && s.fight!.lock === 1 && !s.fight!.reload;
        state = s.tick(i);
      }
      if (state === "flight") throw Error("Chrono dépassé");
      wins += Number(state === "success");
      worst = Math.max(worst, s.time);
      total += s.time;
      min = Math.min(min, s.hull);
    }
    console.log(
      craft,
      missiles ? "missiles" : "laser",
      wins + "/12",
      (total / 12).toFixed(1),
      worst.toFixed(1),
      min.toFixed(1),
    );
  }
