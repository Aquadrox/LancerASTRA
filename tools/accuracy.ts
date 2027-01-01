// Use the same primary weapons, modules and patrols as balance:daily.
// Isolate the opening patrol before the second jump can trigger a Specter.
import {
  choose,
  dailyRun,
  dailyLength,
  depart,
  freshLegacy,
  settle,
  toggleLure,
  switchTech,
  type Run,
} from "../src/flight/expedition";
import { enterCombat, finishSector } from "../src/flight/checkpoint";
import { totals } from "../src/flight/gunnery";
import { newInput, steering } from "../src/flight/model";
import { screenPoint, pointerAim } from "../src/flight/aim";

const bank = freshLegacy();
function trial(
  day: string,
  tech: Run["tech"],
  guided: boolean,
  route: number,
  lure: boolean,
) {
  let run = dailyRun(day);
  for (let jump = 0; jump < dailyLength; jump++) {
    const map = choose(run, 0);
    const loadout = tech && !map.tech ? switchTech(map, tech) : map;
    run = depart(lure ? toggleLure(loadout) : loadout, route);
    const s = enterCombat(run, bank),
      f = s.fight!,
      i = newInput();
    if (guided) i.keys.add("assist");
    i.fire = true;
    let status = "flight";
    for (let frame = 0; frame < 7200 && status === "flight"; frame++) {
      if (!guided && frame % 6 === 0) {
        const p = screenPoint(s, s.target.pos, 16 / 9);
        Object.assign(i, steering(p.x, p.y, 16 / 9, 1));
        Object.assign(i, pointerAim(p.x, p.y, 1280, 720, s.fov));
        i.keys.clear();
        if (!p.off && s.distance > (f.focus ? 145 : 0)) i.keys.add("forward");
        else i.keys.add("brake");
        if (!p.off && s.distance > 320 && (!s.drive.exhausted || s.drive.ready))
          i.keys.add("boost");
      }
      i.missile = f.lock === 1 && !f.reload;
      status = s.tick(i);
    }
    if (status === "flight")
      throw Error(
        "Délai dépassé " + day + " " + tech + " " + guided + " " + route,
      );
    run = finishSector(run, s, status === "lost");
    if (status === "lost") break;
  }
  return settle(run, bank, !run.hull).report;
}
const dates = Array.from(
  { length: 30 },
  (_, n) => "2026-06-" + String(n + 1).padStart(2, "0"),
);
for (const route of [0, 1]) {
  for (const lure of [false, true])
    for (const guided of [false, true]) {
      for (const tech of [undefined, "ember", "aegis"] as const) {
        if (lure && tech === "ember") continue; // already guaranteed by corruption
        const reports = dates.map((day) =>
          trial(day, tech, guided, route, lure),
        );
        const wins = reports.filter((r) => r.score);

        const opening = totals(reports.map((r) => r.run.legs![0]));
        const sum = totals(reports.flatMap((r) => r.run.legs!));
        const mode = guided ? "pursuit" : "manual",
          hits = guided ? "pursuitHits" : "manualHits";
        const precision = (s: typeof sum) =>
          ((100 * s[hits]) / s[mode]).toFixed(1);
        const mean = (raw: number) => (raw / dates.length).toFixed(1);
        console.log(
          route ? "Danger" : "Patrouille",
          lure ? "Appel" : "Normal",
          mode,
          tech ?? "none",
          wins.length,
          "premier saut",
          precision(opening),
          "%",
          mean(opening.damage),
          "dégâts",
          "bilan",
          precision(sum),
          "%",
          mean(sum.damage),
          "dégâts",
          mean(reports.reduce((n, r) => n + (r.score ?? 0), 0)),
          "pts",
          mean(reports.reduce((n, r) => n + r.run.time, 0)),
          "s",
        );
      }
    }
}
