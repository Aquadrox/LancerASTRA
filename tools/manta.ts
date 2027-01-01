// Compare the same first jump with and without the optional wave.
// All hulls use their stock kit, first card, assisted aim and missiles on lock.
import { allCraft } from "../src/flight/fleet";
import {
  choose,
  createRun,
  depart,
  freshLegacy,
  mantaAvailable,
} from "../src/flight/expedition";
import { enterCombat, finishSector } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";

const seeds: number[] = [];
for (let seed = 1; seeds.length < 12; seed++)
  if (mantaAvailable(choose(createRun(seed), 0))) seeds.push(seed);
console.log("Graines", seeds.join(", "));
for (const mode of ["normal", "manta", "esquive"]) {
  let wins = 0,
    seconds = 0,
    hits = 0,
    fired = 0,
    hull = 0;
  for (const seed of seeds)
    for (const craft of allCraft) {
      const b = freshLegacy(),
        map = choose(createRun(seed, craft, b), 0);
      const run = depart(map, 1, b, mode === "normal" ? undefined : "manta");
      const ship = enterCombat(run, b),
        f = ship.fight!,
        input = newInput();
      input.keys.add("assist");
      input.fire = true;
      let status = "flight",
        attack = false,
        struck = false;
      // At level one only Manta deals 26 damage. Count even a hit after her defeat.
      const incoming = f.incoming.bind(f);
      f.incoming = (ship, damage, dir) => {
        if (damage === 26) struck = true;
        incoming(ship, damage, dir);
      };
      for (let frame = 0; frame < 5400 && status === "flight"; frame++) {
        input.missile = f.lock === 1 && !f.reload;
        if (mode === "esquive" && f.volley) input.keys.add("right");
        else input.keys.delete("right");
        status = ship.tick(input);
        if (f.shots.some((p) => p.tint === "manta")) attack = true;
      }
      if (status === "flight")
        throw Error("Délai dépassé " + seed + " " + craft);
      if (status === "success") wins++;
      if (attack) fired++;
      if (struck && attack) hits++;
      const end = finishSector(run, ship, status !== "success");
      seconds += end.time;
      hull += end.hull;
    }
  const n = seeds.length * allCraft.length;
  console.log({
    mode,
    n,
    wins,
    fired,
    hits,
    time: (seconds / n).toFixed(2),
    hull: (hull / n).toFixed(1),
  });
}
