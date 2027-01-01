import {
  crossing,
  jump,
  network,
  plot,
  sites,
  type System,
} from "../src/flight/atlas";
import { enterSector } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { allCraft, type Craft } from "../src/flight/fleet";
import { newInput, step } from "../src/flight/model";

// Change bearing immediately on exit, with the original velocity and facing.
// Include both ends of the hidden passage, exclude the seed-dependent wreck.
function fly(craft: Craft, system: System, gate: number, index: number) {
  const b = freshLegacy();
  b.network = { ...network(b), seed: 81, passage: true };
  const s = enterSector({ ...b, craft });
  s.nav = { system, index: gate, seed: b.network.seed };
  s.pos.copyFrom(s.target.pos);
  if (!jump(s) || !plot(s, b, index)) throw new Error("Cap inaccessible");
  const input = newInput();
  input.cruise = true;
  const leg = [
    craft,
    system,
    s.nav.system,
    s.target.name,
    Math.round(s.distance),
  ];
  for (let frame = 0; frame < 70 / step && input.cruise; frame++) {
    const prev = s.pos.clone();
    s.tick(input);
    if (crossing(s, prev, b.network.seed))
      throw new Error("Saut imprévu " + leg);
  }
  if (
    !s.dockable ||
    s.collisionAt !== undefined ||
    s.guidanceStop !== undefined
  ) {
    throw new Error("Approche interrompue " + leg);
  }
  return { leg, seconds: Math.round(s.time * 10) / 10 };
}

for (const craft of allCraft) {
  const flights = [];
  for (const from of Object.keys(sites) as System[]) {
    for (const [gate, exit] of sites[from].entries()) {
      if (!exit.to) continue;
      for (const [index, site] of sites[exit.to].entries()) {
        if (site.to === from || site.action === "wreck") continue;
        flights.push(fly(craft, from, gate, index));
      }
    }
  }
  console.log(
    flights.length,
    "trajets",
    flights.sort((a, b) => b.seconds - a.seconds)[0],
  );
}
