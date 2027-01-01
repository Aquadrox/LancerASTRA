import { EvasionSession } from "../src/flight/evasion";
import { newInput } from "../src/flight/model";
import { masteries, jamModes } from "../src/flight/talents";
for (const mode of masteries.jam.options) {
  for (const scenario of ["sans aide", "alerte", "en vol", "esquive"]) {
    const r = new EvasionSession(mode),
      i = newInput();
    i.tap = true;
    for (let n = 0; n < 1000 && !r.finished; n++) {
      if (
        (n === 1 && scenario === "alerte") ||
        (n === 120 && ["en vol", "esquive"].includes(scenario))
      )
        r.ship.fight!.activate(r.ship);
      if (n === 10 && scenario === "esquive") i.keys.add("right");
      if (n === 56) i.keys.delete("right");
      r.tick(i);
    }
    if (!r.finished || r.interrupted) throw Error("Simulation incomplète");
    const t = r.trial;
    console.log(
      jamModes[mode].name,
      scenario,
      t.salvos,
      "salves",
      t.cleared,
      "interceptions",
      t.damage,
      "dégâts",
      t.hullLeft,
      t.shieldLeft,
    );
  }
}
