// Identical opening card, aim and craft for each seed. Count damage before
// regeneration so shield recovery during a jump cannot hide a hit.
import { allCraft } from "../src/flight/fleet";
import {
  choose,
  createRun,
  depart,
  freshLegacy,
} from "../src/flight/expedition";
import { enterCombat, finishSector } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";

const seeds = [123, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
for (const mode of ["patrouille", "nadir", "esquive"]) {
  let wins = 0,
    time = 0,
    lasers = 0,
    hits = 0,
    damage = 0,
    rewards = 0,
    salvos = 0;
  for (const seed of seeds)
    for (const craft of allCraft) {
      const bank = freshLegacy(),
        map = choose(createRun(seed, craft, bank), 0),
        run = depart(map, 0, bank, mode === "patrouille" ? undefined : "nadir");
      const s = enterCombat(run, bank),
        f = s.fight!,
        i = newInput();
      i.keys.add("assist");
      i.fire = true;
      let status = "flight",
        charged = false,
        fired = false,
        struck = false;
      const incoming = f.incoming.bind(f);
      f.incoming = (ship, amount, direction) => {
        if (f.nadir && amount < 1) struck = true;
        if (f.nadir) damage += amount;
        incoming(ship, amount, direction);
      };
      for (let frame = 0; frame < 5400 && status === "flight"; frame++) {
        i.missile = f.lock === 1 && !f.reload;
        if (mode === "esquive" && f.nadir === "laser" && f.beam)
          i.keys.add("right");
        else i.keys.delete("right");
        status = s.tick(i);
        if (f.nadir === "laser" && f.beam) charged = true;
        if (f.nadir === "salvo" && f.shots.some((p) => p.kind === "plasma"))
          fired = true;
      }
      if (status === "flight")
        throw Error("Délai dépassé " + seed + " " + craft);
      if (status === "success") wins++;
      if (charged) lasers++;
      if (fired) salvos++;
      if (struck) hits++;
      const end = finishSector(run, s, status !== "success");
      time += end.time;
      rewards += end.cargo;
    }
  const n = allCraft.length * seeds.length;
  console.log({
    mode,
    n,
    wins,
    salvos,
    lasers,
    hits,
    damage: (damage / n).toFixed(1),
    seconds: (time / n).toFixed(2),
    credits: rewards / n,
  });
}
