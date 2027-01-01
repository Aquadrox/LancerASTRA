import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { freshLegacy } from "../src/flight/expedition";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import {
  accept,
  abandon,
  arriveEscort,
  resolve,
  result,
  bonus,
  briefs,
} from "../src/flight/pacts";
import { ambushWarning } from "../src/flight/ambush";
import { routePosition, eta } from "../src/flight/convoy";
import {
  arcAt,
  alongArc,
  convoyVelocity,
  itinerary,
} from "../src/flight/escortRoutes";
import { sign, pirate } from "../src/flight/escort";
import { market, ports } from "../src/flight/freight";
import { newInput } from "../src/flight/model";

function start(
  id: "ferry" | "inbound" | "outbound",
  route: "direct" | "aurore" = "aurore",
) {
  const bank = freshLegacy(),
    s = enterSector(bank);
  if (id === "inbound") {
    s.pos.copyFrom(ports.nacre.pos);
    s.freight = { from: "nacre", phase: "offer" };
  }
  const active = accept(s, bank, id, undefined, route);
  return { s, active, job: s.courier!, raid: s.courier!.escort! };
}
for (const id of ["ferry", "inbound", "outbound"] as const) {
  it(
    id +
      " · quitter puis retrouver l’arc, reprendre avant la dernière vague et régler une seule fois",
    () => {
      const { s, active, job, raid } = start(id);
      const input = newInput();
      input.cruise = input.fire = true;
      expect(eta(job)).toBe(35);
      for (let i = 0; i < 1380; i++) {
        input.cruise = i < 490 || i > 720;
        input.x = i >= 490 && i < 518 ? 0.55 : 0;
        const contact = ambushWarning(job);
        if (contact) raid.order = contact.order;
        s.tick(input);
      }
      expect(V.Distance(arcAt(s.pos.z), s.pos)).toBeLessThan(25);
      expect(ambushWarning(job)?.kind).toBe("sweep");
      const copy = enterSector(active, structuredClone(sectorSave(s)));
      expect(copy.courier).toEqual(job);
      expect(ambushWarning(copy.courier!)).toEqual(ambushWarning(job));
      for (let i = 1380; i <= 2100; i++) {
        s.tick(input);
        copy.tick(input);
        if (i === 1681) expect(arriveEscort(copy, active)).toBe(active);
      }
      expect(copy.courier).toEqual(job);
      expect(raid.kills).toBe(4);
      expect(raid.integrity).toBeGreaterThan(0);
      expect(s.hull).toBe(100);
      const ready = arriveEscort(copy, active);
      expect(ready.credits).toBe(0);
      expect(copy.dockable).toBe(true);
      expect(ready.pacts?.active?.ready).toBe(true);
      const direct = start(id, "direct");
      for (const choice of [0, 1] as const) {
        const pay = result(direct.s, direct.active, choice)!.pay + 75;
        expect(result(copy, ready, choice)?.pay).toBe(pay);
        const paid = resolve(copy, ready, choice);
        expect(paid.credits).toBe(pay);
        expect(paid.pacts!.history[0].pay).toBe(pay);
        expect(resolve(copy, paid, choice)).toBe(paid);
      }
    },
  );
}
it("rétrocompatibilité · itinéraire absent, escorte directe de 28 s sans prime de détour", () => {
  const { s, job, active, raid } = start("ferry", "direct");
  delete raid.route;
  delete active.pacts!.active!.route;
  job.elapsed = 26;
  const copy = enterSector(active, structuredClone(sectorSave(s)));
  expect(eta(copy.courier!)).toBe(2);
  expect(routePosition(copy.courier!).x).toBe(34);
  expect(itinerary(copy.courier!.escort).waves).toHaveLength(3);
  expect(result(copy, active, 0)?.pay).toBe(165);
});
it("aucun gain en cas de perte, d’abandon ou de changement de contrat", () => {
  const { s, active, raid } = start("outbound");
  expect(abandon(s, active).credits).toBe(0);
  const second = start("ferry");
  second.raid.integrity = 0;
  const failed = arriveEscort(second.s, second.active);
  expect(failed.credits).toBe(0);
  expect(failed.pacts?.active).toBeUndefined();
  const base = freshLegacy(),
    ship = enterSector(base);
  expect(accept(ship, base, "masks", undefined, "aurore")).toBe(base);
  expect(ship.courier).toBeUndefined();
  expect(raid.route).toBe("aurore");
});
it("la prime de trajet se cumule avec la confiance de la Ligue", () => {
  const b = freshLegacy();
  b.economy = {
    khepri: { ...market(b, "khepri"), trust: 5 },
    nacre: market(b, "nacre"),
  };
  const s = enterSector(b);
  const active = accept(s, b, "outbound", undefined, "aurore");
  expect(bonus(b, briefs(b).outbound)).toBe(35);
  expect(active.pacts?.active?.fee).toBe(110);
  expect(result(s, active, 0)?.pay).toBe(260);
});
it("les approches suivent la tangente de Mira et restent dégagées dans les deux sens", () => {
  for (const id of ["ferry", "inbound"] as const) {
    const { s, job, raid } = start(id);
    const { waves, duration } = itinerary(raid);
    let margin = Infinity;
    for (let plan = 0; plan < 6; plan++) {
      raid.plan = plan;
      for (let i = 0; i < waves.length; i++) {
        raid.wave = i;
        job.elapsed = waves[i] - 3;
        const threat = ambushWarning(job)!;
        raid.wave++;
        for (let t = waves[i]; t < (waves[i + 1] ?? duration); t += 0.2) {
          job.elapsed = t;
          const cargo = routePosition(job),
            p = pirate(job, cargo);
          if (t === waves[i]) {
            const side = p.x - cargo.x - alongArc(cargo.z, p.z - cargo.z).x;
            if (threat.bearing === "Haut")
              expect(p.y - cargo.y).toBeGreaterThan(90);
            else expect(side * sign(job) * threat.side).toBeGreaterThan(40);
            expect(convoyVelocity(job).z * sign(job)).toBeGreaterThan(0);
          }
          for (const body of s.bodies)
            if (Math.abs(body.pos.z - p.z) < body.radius + 70)
              margin = Math.min(margin, V.Distance(p, body.pos) - body.radius);
        }
      }
    }
    expect(margin).toBeGreaterThan(30);
  }
});
