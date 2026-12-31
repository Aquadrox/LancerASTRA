// Reproduce the same daily choices for a fixed set of dates and pilot inputs.
import {
  choose,
  dailyRun,
  depart,
  freshLegacy,
  settle,
  switchTech,
  dailyLength,
} from "../src/flight/expedition";
import { enterCombat, finishSector } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";

for (const route of [0, 1]) {
  for (const dodge of route ? [false, true] : [false])
    for (const tech of [undefined, "ember", "aegis"] as const) {
      const bank = freshLegacy();
      let wins = 0,
        score = 0,
        seconds = 0,
        hull = 0;
      const samples = 30;
      for (let n = 1; n <= samples; n++) {
        let run = dailyRun("2026-06-" + String(n).padStart(2, "0"));
        for (let i = 0; i < dailyLength; i++) {
          const map = choose(run, 0);
          run = depart(tech && !map.tech ? switchTech(map, tech) : map, route);
          const s = enterCombat(run, bank);
          const input = newInput();
          input.keys.add("assist");
          input.fire = true;
          let status = "flight";
          for (let t = 0; t < 7200 && status === "flight"; t++) {
            if (dodge && t === 60) input.keys.add("left");
            if (s.fight!.scan?.cleared !== undefined) input.keys.delete("left");
            input.missile = s.fight!.lock === 1 && s.fight!.reload === 0;
            status = s.tick(input);
          }
          run = finishSector(run, s, status !== "success");
          if (status !== "success") break;
        }
        const result = settle(run, bank, !run.hull);
        if (result.report.score) {
          wins++;
          score += result.report.score;
          seconds += run.time;
          hull += run.hull;
        }
      }
      const avg = (total: number) => (wins ? (total / wins).toFixed(1) : "—");
      console.log(
        route ? (dodge ? "Esquive" : "Danger") : "Patrouille",
        tech ?? "sans",
        wins + "/" + samples,
        avg(score),
        "pts",
        avg(seconds),
        "s",
        avg(hull),
        "%",
      );
    }
}
