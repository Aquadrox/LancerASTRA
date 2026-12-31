import { craftIds, fleet, type Craft } from "../src/flight/fleet";
import { contacts, roster, type Specialist } from "../src/flight/crew";
import { enterCombat, finishSector } from "../src/flight/checkpoint";
import {
  choose,
  createRun,
  depart,
  freshLegacy,
  offers,
  settle,
} from "../src/flight/expedition";
import { newInput } from "../src/flight/model";

// Keep routes and module priorities identical across pilots. No renderer or save I/O.
function sortie(
  craft: Craft,
  crew: Specialist | undefined,
  seed: number,
  risky: boolean,
) {
  const bank = {
    ...freshLegacy(),
    deliveries: 1,
    escorts: 1,
    aurore: true,
    extracts: 1,
    crew,
  };
  let run = createRun(seed, craft, bank);
  let hot = 0,
    cleared = 0,
    cooldown = 0;
  for (let level = 0; level < 5; level++) {
    const cards = offers(run);
    const best = [0, 1, 7, 4, 3, 6, 2, 5].find((id) =>
      cards.some((c) => c.id === id),
    );
    run = depart(
      choose(
        run,
        cards.findIndex((c) => c.id === best),
      ),
      risky && level < 4 ? 1 : 0,
      bank,
    );
    const ship = enterCombat(run, bank);
    if (!level) cooldown = ship.drive.spec.cooldownSeconds;
    const input = newInput();
    input.keys.add("assist");
    input.fire = true;
    const fight = ship.fight!;
    let status = "flight";
    for (let frame = 0; frame < 5400 && status === "flight"; frame++) {
      input.missile = fight.lock === 1 && fight.reload === 0;
      status = ship.tick(input);
      if (fight.hot) hot++;
    }
    if (status === "flight")
      throw Error(
        "Secteur de plus de 90 s : " + [craft, crew, seed, level + 1].join("/"),
      );
    run = finishSector(run, ship, status !== "success");
    if (status !== "success") break;
    cleared++;
  }
  return {
    coque: fleet[craft].name,
    siège: crew ? roster[crew].name : "Solo",
    secteurs: cleared,
    secondes: +run.time.toFixed(1),
    structure: Math.round(run.hull),
    surchauffe: +(hot / 60).toFixed(1),
    délai: +cooldown.toFixed(2),
    crédits: settle(run, bank, cleared < 5).report.income,
  };
}
for (const [seed, risky] of [
  [36721, false],
  [36721, true],
] as const) {
  console.log("Graine", seed, risky ? "· danger élevé" : "· première route");
  console.table(
    craftIds.flatMap((craft) =>
      [undefined, ...contacts].map((crew) => sortie(craft, crew, seed, risky)),
    ),
  );
}
