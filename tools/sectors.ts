import {
  choose,
  createRun,
  depart,
  freshLegacy,
} from "../src/flight/expedition";
import { enterCombat, finishSector } from "../src/flight/checkpoint";
import { newInput, steering } from "../src/flight/model";
import { screenPoint, pointerAim } from "../src/flight/aim";

const bank = freshLegacy();
const styles = ["manuel", "poursuite", "alternance"] as const;
const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
function trial(seed: number, danger: boolean, mode: (typeof styles)[number]) {
  let run = createRun(seed, "vanguard", bank);
  for (let jump = 0; jump < 5; jump++) {
    run = depart(choose(run, 0), danger && jump < 4 ? 1 : 0, bank);
    const s = enterCombat(run, bank),
      i = newInput(),
      f = s.fight!;
    let status = "flight";
    i.fire = true;
    for (let frame = 0; frame < 10800 && status === "flight"; frame++) {
      if (frame % 6 === 0) {
        const p = screenPoint(s, s.target.pos, 16 / 9);
        i.keys.clear();
        if (
          mode === "poursuite" ||
          (mode === "alternance" &&
            (p.off || !f.focus || Math.hypot(p.x, p.y) > 0.5))
        ) {
          i.keys.add("assist");
          i.x = i.y = 0;
        } else {
          Object.assign(
            i,
            steering(p.x, p.y, 16 / 9, 1),
            pointerAim(p.x, p.y, 1280, 720, s.fov),
          );
          if (!p.off && s.distance > (f.focus ? 145 : 0)) i.keys.add("forward");
          else i.keys.add("brake");
          if (
            !p.off &&
            s.distance > 320 &&
            (!s.drive.exhausted || s.drive.ready)
          )
            i.keys.add("boost");
        }
      }
      i.missile = f.lock === 1 && !f.reload;
      status = s.tick(i);
    }
    if (status === "flight")
      throw Error([seed, danger, mode, jump, "180s"].join("/"));
    run = finishSector(run, s, status === "lost");
    if (status === "lost") break;
  }
  return run;
}
for (const danger of [false, true]) {
  for (const mode of styles) {
    const runs = seeds.map((seed) => trial(seed, danger, mode));
    console.log(
      danger ? "Danger" : "Patrouille",
      mode,
      "victoires",
      runs.filter((r) => r.hull > 0).length,
      "/",
      runs.length,
    );
    for (let n = 0; n < 5; n++) {
      const logs = runs.flatMap((r) => r.path[n]?.log ?? []);
      const mean = (k: "seconds" | "damage" | "repaired") =>
        logs.length
          ? (logs.reduce((sum, l) => sum + l[k]!, 0) / logs.length).toFixed(1)
          : "—";
      console.log(
        n + 1,
        logs.length,
        mean("seconds"),
        mean("damage"),
        mean("repaired"),
        runs.filter((r) => !r.hull && r.path.length === n + 1).length,
      );
    }
  }
}
