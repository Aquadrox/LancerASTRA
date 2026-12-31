// Eight hulls, four anomalies and both preparations. Keep the basic laser
// and fly straight for the control group. No purchases, missiles or talents.
import { allCraft } from "../src/flight/fleet";
import { freshLegacy } from "../src/flight/expedition";
import { enterSector, enterCombat } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";
import { surveyIndex, network } from "../src/flight/atlas";
import { chapters, encounter } from "../src/flight/pacts";

for (const dodge of [false, true]) {
  for (const choice of [0, 1] as const) {
    let total = 0,
      wins = 0,
      hull = 0,
      time = 0;
    const losses: string[] = [];
    for (const craft of allCraft) {
      const b = freshLegacy();
      b.craft = craft;
      b.pacts = {
        serial: 5,
        active: { id: "janus", fee: 0, serial: 5 },
        story: chapters
          .slice(0, 4)
          .map((id) => ({
            id,
            choice,
            title: id,
            pay: 0,
            decision: "",
            delta: "",
            after: "",
          })),
        history: [],
      };
      const s = enterSector(b);
      for (let seed = 1; seed <= 4; seed++) {
        s.nav = { system: "umbra", index: surveyIndex, seed };
        b.network = { ...network(b), seed };
        s.pos.copyFrom(s.target.pos);
        const ship = enterCombat(encounter(s, b)!, b);
        const i = newInput();
        i.keys.add("assist");
        i.fire = true;
        let result = "flight";
        for (let k = 0; k < 60 * 100 && result === "flight"; k++) {
          const f = ship.fight!;
          if (dodge && (f.warning || f.beam)) i.keys.add("right");
          else i.keys.delete("right");
          result = ship.tick(i);
        }
        total++;
        if (result === "success") {
          wins++;
          hull += ship.hull;
          time += ship.time;
        } else losses.push(craft + "-" + seed);
      }
    }
    console.log({
      dodge,
      preparation: choice ? "breach" : "jam",
      wins,
      total,
      hull: (hull / wins).toFixed(1),
      seconds: (time / wins).toFixed(1),
      losses,
    });
  }
}
