import { EvasionSession } from "../src/flight/evasion";
import { phaseModes } from "../src/flight/talents";
import { newInput } from "../src/flight/model";

// Compare early and late activation, then the same exercise with thrust only.
for (const mode of ["phase", "refract", "veil"] as const) {
  for (const scenario of [
    "immobile",
    "début",
    "impact",
    "translation",
  ] as const) {
    const r = new EvasionSession(mode),
      input = newInput();
    input.tap = true;
    for (let n = 0; n < 600 && !r.finished; n++) {
      if (
        (scenario === "début" && n === 1) ||
        (scenario === "impact" && n === 78)
      )
        r.ship.fight!.activate(r.ship);
      if (scenario === "translation") {
        if (n % 135 === 12) input.keys.add("right");
        if (n % 135 === 55) input.keys.delete("right");
      }
      r.tick(input);
    }
    if (!r.finished || r.interrupted) throw Error("Exercice incomplet");
    const t = r.trial;
    console.log(
      phaseModes[mode].name,
      scenario,
      t.outcomes.join("/"),
      "· reçus",
      Math.round(t.damage),
      "· annulés",
      Math.round(t.protectedDamage),
      "· bouclier +" + Math.round(t.restored),
      "· fin",
      Math.round(r.ship.shield),
      Math.round(r.ship.hull),
    );
  }
}
