import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { newInput } from "../src/flight/model";
import { escort, collect, command, routePosition } from "../src/flight/convoy";
import { interact, market, ports, divert } from "../src/flight/freight";
import { craftIds } from "../src/flight/fleet";
import { blockedShot, canShoot } from "../src/flight/escort";
const pilot = { ...freshLegacy(), deliveries: 1 };
it("réserve la mission au quai de Mira après une première livraison", () => {
  const s = enterSector(pilot);
  const fresh = freshLegacy();
  expect(escort(s, fresh)).toBe(fresh);
  expect(escort(s, { ...pilot, mira: "nacre" }).credits).toBe(0);
  expect(s.courier).toBeUndefined();
  interact(s, pilot);
  expect(escort(s, pilot)).toBe(pilot);
  expect(s.courier).toBeUndefined();
});
for (const craft of craftIds)
  for (const from of ["khepri", "nacre"] as const) {
    it(
      craft + " escorte depuis " + from + " et protège les deux alliés",
      () => {
        const s = enterSector({ ...pilot, craft });
        s.freight = { from, phase: "offer" };
        s.pos.copyFrom(ports[from].pos);
        const b = escort(s, pilot),
          input = newInput();
        input.cruise = input.fire = true;
        const job = s.courier!,
          r = job.escort!;
        expect(command(s, b)).toBe(b);
        expect(escort(s, b)).toBe(b);
        let closest = Infinity;
        for (let i = 0; i < 1700 && job.elapsed < 28; i++) {
          s.tick(input);
          const ally = V.FromArray(r.wing),
            cargo = routePosition(job);
          closest = Math.min(
            closest,
            V.Distance(ally, s.pos),
            V.Distance(ally, cargo),
            V.Distance(s.pos, cargo),
          );
          if (i === 340) {
            const saved = sectorSave(s);
            const t = enterSector(b, structuredClone(saved));
            t.tick({ ...input });
            expect(saved.flight.courier!.escort).toEqual(r);
            expect(t.courier!.escort!.wing).not.toEqual(r.wing);
          }
        }
        expect(closest).toBeGreaterThan(15.99);
        expect(r.kills).toBe(3);
        expect(r.integrity).toBeGreaterThanOrEqual(70);
        expect(s.hull).toBe(100);
        expect(divert(s)).toBe(false);
        const paid = collect(s, b)!;
        expect(paid.credits).toBe(from === "khepri" ? 130 : 135);
        expect(paid.escorts).toBe(1);
        expect(market(paid, ports[from].to).trust).toBe(1);
        expect(collect(s, paid)).toBeUndefined();
      },
    );
  }
it("coupe le tir à travers Mira et ne récompense pas une escorte perdue", () => {
  const s = enterSector(pilot),
    b = escort(s, pilot),
    job = s.courier!;
  expect(canShoot(s, new V(0, 0, 40), new V(0, 0, 110))).toBe(false);
  expect(blockedShot(s, new V(0, 0, 40), new V(0, 0, 110))).toContain("Mira");
  expect(blockedShot(s, new V(0, 0, 40), new V(0, 0, -10))).toContain("Vire");
  job.escort!.order = "Regrouper";
  const input = newInput();
  for (let i = 0; i < 1650; i++) s.tick(input);
  expect(job.escort!.integrity).toBe(0);
  expect(collect(s, b)).toBe(b);
  expect(s.courier).toBeUndefined();
});

it("attaque sur ordre et se replie sans s’éloigner dans la ceinture", () => {
  const s = enterSector(pilot),
    b = escort(s, pilot),
    r = s.courier!.escort!;
  r.order = "Attaquer";
  const input = newInput();
  input.cruise = true;
  for (let i = 0; i < 630; i++) s.tick(input);
  expect(r.kills).toBe(1);
  r.order = "Regrouper";
  s.pos.x = -580;
  s.tick(newInput());
  expect(r.avoiding).toBe(true);
  expect(V.FromArray(r.wing).x).toBeGreaterThan(-200);
  s.courier!.escort = undefined;
  s.courier!.elapsed = 28;
  expect(collect(s, b)?.credits).toBe(35);
});
