import { EvasionSession } from "../src/flight/evasion";
import { newInput } from "../src/flight/model";
import { masteries, repairModes } from "../src/flight/talents";
for (const mode of masteries.repair.options) {
  for (const scenario of [
    "sans soin",
    "départ",
    "après 2 tirs",
    "esquive",
  ] as const) {
    const r = new EvasionSession(mode),
      i = newInput();
    i.tap = true;
    for (let n = 0; n < 600 && !r.finished; n++) {
      if (
        (n === 1 && (scenario === "départ" || scenario === "esquive")) ||
        (n === 270 && scenario === "après 2 tirs")
      )
        r.ship.fight!.activate(r.ship);
      if (scenario === "esquive" && n === 10) i.keys.add("right");
      if (n === 56) i.keys.delete("right");
      r.tick(i);
    }
    if (!r.finished) throw Error("Essai incomplet");
    const t = r.trial;
    console.log(
      repairModes[mode].name,
      scenario,
      "· coque",
      r.ship.hull,
      "· bouclier",
      r.ship.shield,
      "· gains",
      t.rebuilt,
      t.restored,
      "· dégâts",
      t.damage,
      r.interrupted ? "perdu" : "terminé",
    );
  }
}
