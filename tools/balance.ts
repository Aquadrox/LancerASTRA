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
    relayDelivered: true,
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
const series = process.env.npm_lifecycle_event === "balance:solo";
const seeds = series
  ? [
      36721, 1, 7, 33, 78, 246, 404, 720, 1023, 36722, 43, 91, 144, 256, 512,
      999, 4, 123, 7341, 39120,
    ]
  : [36721];
for (const risky of [false, true]) {
  console.log(
    risky ? "Danger élevé" : "Première route",
    "·",
    seeds.length,
    "graine(s)",
  );
  if (!series) {
    console.table(
      craftIds.flatMap((craft) =>
        [undefined, ...contacts].map((crew) =>
          sortie(craft, crew, seeds[0], risky),
        ),
      ),
    );
    continue;
  }
  console.table(
    craftIds.map((craft) => {
      const rows = seeds.map((seed) => sortie(craft, undefined, seed, risky));
      return {
        coque: fleet[craft].name,
        victoires: rows.filter((r) => r.secteurs === 5).length,
        secondes: +(
          rows.reduce((t, r) => t + r.secondes, 0) / rows.length
        ).toFixed(1),
        endommagés: rows.filter((r) => r.secteurs === 5 && r.structure < 100)
          .length,
        échecs: seeds.filter((_, i) => rows[i].secteurs < 5).join(", "),
      };
    }),
  );
}
