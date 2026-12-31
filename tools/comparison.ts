import { craftIds, type Craft } from "../src/flight/fleet";
import { type Specialist } from "../src/flight/crew";
import { enterCombat, finishSector } from "../src/flight/checkpoint";
import {
  choose,
  createRun,
  depart,
  destinations,
  freshLegacy,
  settle,
  type Legacy,
} from "../src/flight/expedition";
import { trees, buy, specialize, learned } from "../src/flight/talents";
import { newInput, curve } from "../src/flight/model";
import { pointerAim, screenPoint } from "../src/flight/aim";
import { toggleParcel } from "../src/flight/pax";

// A manual-input bot updates mouse and throttle every 100 ms. Same laser, missiles,
// module and route for the assisted control. Timeouts count as unfinished.
function trial(
  craft: Craft,
  crew: Specialist | undefined,
  seed: number,
  guided: boolean,
) {
  const b = {
    ...freshLegacy(),
    crew,
    deliveries: 1,
    extracts: 1,
    relayDelivered: true,
    escorts: 1,
    aurore: true,
  };
  let run = createRun(seed, craft, b),
    repaired = 0,
    restarts = 0,
    wins = 0;
  for (let level = 0; level < 5; level++) {
    run = depart(choose(run, 0), level === 4 ? 0 : 1, b);
    const s = enterCombat(run, b),
      f = s.fight!,
      i = newInput();
    if (guided) i.keys.add("assist");
    i.fire = true;
    let status = "flight";
    for (let frame = 0; frame < 5400 && status === "flight"; frame++) {
      if (!guided && frame % 6 === 0) {
        const p = screenPoint(s, s.target.pos, 16 / 9);
        i.x = curve(p.x, 1);
        i.y = curve(p.y, 1);
        Object.assign(i, pointerAim(p.x, p.y, 1280, 720, s.fov));
        i.keys.clear();
        if (!p.off && s.distance > (f.focus ? 145 : 0)) i.keys.add("forward");
        else i.keys.add("brake");
        if (!p.off && s.distance > 320 && (!s.drive.exhausted || s.drive.ready))
          i.keys.add("boost");
      }
      i.missile = f.lock === 1 && !f.reload;
      const empty = s.drive.exhausted;
      status = s.tick(i);
      if (empty && !s.drive.exhausted) restarts++;
    }
    if (status !== "success") break;
    wins++;
    run = finishSector(run, s, false);
    if (crew === "noor")
      repaired += Math.min(8, Math.max(0, 100 - s.hull - (f.mods!.repair - 8)));
  }
  return { wins, repaired, restarts, time: run.time };
}
const seeds = [36721, 1, 7, 33, 78];
for (const craft of craftIds) {
  const rows = [];
  for (const guided of [true, false])
    for (const crew of [
      undefined,
      "noor",
      "yuna",
      "lio",
      "sol",
      "pax",
    ] as const) {
      const data = seeds.map((seed) => trial(craft, crew, seed, guided));
      const sum = (k: keyof (typeof data)[number]) =>
        Math.round(data.reduce((n, r) => n + r[k], 0));
      rows.push({
        craft,
        guided,
        crew: crew ?? "solo",
        wins: sum("wins"),
        seconds: sum("time"),
        repair: sum("repaired"),
        restarts: sum("restarts"),
      });
    }
  console.table(rows);
}
// Isolate the customs window from the dogfight. Last safe reaction delay
// for a sustained right strafe, with no change in heading or guidance.
for (const craft of craftIds) {
  const b = { ...freshLegacy(), crew: "pax" as const, extracts: 1 };
  let run = createRun(36721, craft, b);
  for (let stage = 1; stage <= 2; stage++) {
    run = depart(toggleParcel(choose(run, 0), b), 0, b);
    let last = -1;
    for (let delay = 0; delay <= 216; delay += 3) {
      const s = enterCombat(run, b),
        i = newInput();
      for (let j = 0; j < 216; j++) {
        if (j === delay) i.keys.add("right");
        s.tick(i);
      }
      if (!s.fight!.scan?.cleared) break;
      last = delay;
    }
    console.log(craft, stage, last / 60);
    run = { ...run, phase: "choice", parcel: 1 };
  }
}
// Economic upper bound assuming all chosen sectors are cleared and extracted.
for (const depth of [1, 4])
  for (const archives of [true, false]) {
    let b: Legacy = freshLegacy(),
      flights = 0;
    while (!trees.every((t) => learned(b, t.skill)) && flights < 30) {
      let run = createRun(++flights);
      for (let n = 0; n < depth; n++) {
        const route = archives
          ? Math.max(
              0,
              destinations(run, b).findIndex((s) => s.archive),
            )
          : 0;
        run = depart(choose(run, 0), route, b);
        const s = run.path.at(-1)!;
        run = {
          ...run,
          phase: "choice",
          cargo: run.cargo + s.credits,
          recoveredSkills:
            archives && s.archive
              ? [...(run.recoveredSkills ?? []), s.archive]
              : run.recoveredSkills,
        };
      }
      b = settle(run, b, false).bank;
      if (!archives)
        for (const [id, t] of trees.entries()) {
          if (learned(b, t.skill)) continue;
          b = specialize(buy(buy(b, id), id), t.paths[0].id);
          if (!learned(b, t.skill)) break;
        }
    }
    console.log({ depth, archives, flights, credits: b.credits });
  }
for (const craft of craftIds) {
  const delay = (crew?: Specialist) => {
    const b = { ...freshLegacy(), crew, deliveries: 1 };
    const s = enterCombat(depart(choose(createRun(1, craft, b), 0), 0, b), b);
    const i = newInput();
    i.keys.add("boost");
    while (!s.drive.exhausted) s.tick(i);
    i.keys.clear();
    let t = 0;
    while (!s.drive.ready && t < 900) {
      s.tick(i);
      t++;
    }
    i.keys.add("boost");
    s.tick(i);
    if (!s.boosting) throw Error(craft);
    return +(t / 60).toFixed(2);
  };
  console.log(craft, delay(), delay("yuna"));
}
