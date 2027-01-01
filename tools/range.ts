// Repeat the same ten-second hold on both stock weapons to compare each
// firing window, including impacts after release and time lost to overheating.
import { RangeSession } from "../src/flight/range";
import { newInput } from "../src/flight/model";
import { guns } from "../src/flight/combat";
import { ruptureModes } from "../src/flight/talents";
const session = new RangeSession("base");
for (const gun of [0, 1])
  for (const mode of ["base", "burst", "sustain"] as const) {
    session.restart(mode, gun);
    const input = newInput();
    input.fire = true;
    input.keys.add("assist");
    for (let i = 0; i < 750 && !session.finished; i++) session.tick(input);
    if (!session.finished || session.interrupted)
      throw Error("Essai incomplet");
    const { hits, fired, opening, damage, peak } = session.trial.score;
    console.log(
      guns[gun].name,
      ruptureModes[mode].name,
      "· 2,5 s",
      Math.round(opening),
      "· total",
      Math.round(damage),
      "· impacts",
      hits + "/" + fired,
      "· pic",
      Math.round(peak) + " %",
    );
  }
