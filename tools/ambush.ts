import { ambushWarning, threat } from "../src/flight/ambush";
import { enterSector } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { allCraft } from "../src/flight/fleet";
import { ports } from "../src/flight/freight";
import { newInput } from "../src/flight/model";
import { orders } from "../src/flight/escort";
import { accept } from "../src/flight/pacts";

import { escortRoutes } from "../src/flight/escortRoutes";
const results = [];
for (const route of ["aurore", "direct"] as const)
  for (const mode of [...orders, "Conseils", "Sans tir"] as const) {
    const hulls: number[] = [];
    let victories = 0;
    for (const id of ["ferry", "outbound", "inbound"] as const)
      for (const craft of allCraft)
        for (let serial = 0; serial < 6; serial++) {
          const bank = {
            ...freshLegacy(),
            craft,
            pacts: { serial, history: [], story: [] },
          };
          const ship = enterSector(bank);
          if (id === "inbound") {
            ship.pos.copyFrom(ports.nacre.pos);
            ship.freight = { from: "nacre", phase: "offer" };
          }
          accept(ship, bank, id, undefined, route);
          const job = ship.courier!,
            raid = job.escort!,
            input = newInput();
          input.cruise = true;
          input.fire = mode !== "Sans tir";
          for (
            let i = 0;
            i <= escortRoutes[route].duration * 60 && raid.integrity > 0;
            i++
          ) {
            if (mode === "Conseils") {
              const contact =
                ambushWarning(job) ?? (raid.hp > 0 ? threat(raid) : undefined);
              if (contact) raid.order = contact.order;
            } else if (mode !== "Sans tir") raid.order = mode;
            ship.tick(input);
          }
          if (
            raid.kills === escortRoutes[route].waves.length &&
            raid.integrity > 0
          )
            victories++;
          hulls.push(raid.integrity);
        }
    results.push({
      route,
      mode,
      vols: hulls.length,
      victoires: victories,
      min: Math.min(...hulls),
      max: Math.max(...hulls),
      moyenne: hulls.reduce((a, b) => a + b, 0) / hulls.length,
    });
  }
console.table(results);
