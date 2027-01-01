import { EvasionSession } from "../src/flight/evasion";
import { newInput } from "../src/flight/model";
import { masteries, siphonModes } from "../src/flight/talents";
for (const mode of masteries.salvage.options) {
  for (const scenario of ["sans aide", "réserve", "riposte", "esquive"]) {
    const r = new EvasionSession(mode),
      i = newInput(),
      f = r.ship.fight!;
    i.tap = true;
    for (let n = 0; n < 700 && !r.finished; n++) {
      if (n === 1 && scenario !== "sans aide") f.activate(r.ship);
      if (
        scenario === "riposte" &&
        f.beam &&
        f.beam.charge >= 1 &&
        f.lock === 1 &&
        f.missiles &&
        !f.reload
      )
        i.missile = true;
      if (n === 70 && scenario === "esquive") i.keys.add("right");
      if (n === 116) i.keys.delete("right");
      r.tick(i);
    }
    if (!r.finished || r.interrupted) throw Error("Simulation incomplète");
    const t = r.trial;
    console.log(
      siphonModes[mode].name,
      scenario,
      "· tirs",
      t.launched,
      "· interruptions",
      t.outcomes.filter((x) => x === "Interrompu").length,
      "· dégâts",
      t.damage,
      "· coque",
      t.hullLeft,
      "· bouclier",
      t.shieldLeft,
      "· missiles",
      f.missiles,
    );
  }
}
