import { expect, it } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { newInput } from "../src/flight/model";
import { escort, collect, routePosition } from "../src/flight/convoy";
import { craftIds, type Craft } from "../src/flight/fleet";
import { ports, type Port } from "../src/flight/freight";
import {
  dispatch,
  busy,
  rescuePay,
  transferSeconds,
} from "../src/flight/rescue";
const pilot = { ...freshLegacy(), deliveries: 1 };
function launch(craft: Craft = "vanguard", from: Port = "nacre", done = false) {
  const s = enterSector({ ...pilot, craft });
  s.freight = { from, phase: "offer" };
  s.pos.copyFrom(ports[from].pos);
  const bank = escort(s, { ...pilot, pilotRescued: done });
  const input = newInput();
  input.cruise = input.fire = true;
  const job = s.courier!,
    r = job.escort!;
  const fly = (until: number) => {
    while (job.elapsed < until && r.integrity > 0) {
      if (s.tick(input) !== "flight") throw Error("Vaisseau détruit");
    }
  };
  return { s, bank, job, r, input, fly };
}
for (const craft of craftIds)
  for (const from of ["nacre", "khepri"] as const)
    it(craft + " récupère la pilote et couvre Mira depuis " + from, () => {
      const { s, bank, job, r, input, fly } = launch(craft, from);
      expect(dispatch(job)).toBe(false);
      fly(13.1);
      expect(dispatch(job)).toBe(true);
      let gap = Infinity;
      while (busy(r) && job.elapsed < 28) {
        s.tick(input);
        const wing = V.FromArray(r.wing);
        gap = Math.min(
          gap,
          V.Distance(wing, s.pos),
          V.Distance(wing, routePosition(job)),
        );
        if (busy(r)) expect(r.allyFlash).toBe(0);
      }
      expect(gap).toBeGreaterThan(17.99);
      expect(r.rescue?.phase).toBe("à bord");
      expect(r.rescue?.transfer).toBe(transferSeconds);
      expect(dispatch(job)).toBe(false);
      fly(28);
      const paid = collect(s, bank)!;
      expect(paid.credits).toBe((from === "khepri" ? 130 : 135) + rescuePay);
      expect(paid.pilotRescued).toBe(true);
      expect(paid.escorts).toBe(1);
      expect(collect(s, paid)).toBeUndefined();
    });
it("reprend un transfert sans le recommencer et restitue l’ordre d’Iris", () => {
  const { s, bank, job, r, input, fly } = launch();
  r.order = "Attaquer";
  fly(14);
  dispatch(job);
  fly(17.5);
  expect(r.rescue?.transfer).toBeGreaterThan(0);
  expect(busy(r)).toBe(true);
  const t = enterSector(bank, structuredClone(sectorSave(s)));
  const held = t.courier!.escort!;
  const old = held.rescue!.transfer;
  fly(28);
  expect(held.rescue!.transfer).toBe(old);
  while (t.courier!.elapsed < 28) t.tick(input);
  expect(held.order).toBe("Attaquer");
  expect(held).toEqual(r);
  expect(collect(t, bank)).toEqual(collect(s, bank));
});
it("rappelle Iris sans perdre l’escorte et permet de réessayer sur un autre trajet", () => {
  const { s, bank, job, r, fly } = launch();
  fly(13.4);
  dispatch(job);
  fly(15);
  expect(dispatch(job)).toBe(true);
  expect(dispatch(job)).toBe(false);
  fly(28);
  expect(r.rescue?.phase).toBe("clos");
  const paid = collect(s, bank)!;
  expect(paid.credits).toBe(135);
  expect(paid.pilotRescued).toBe(false);
});
it("ignore le signal après réussite, expiration ou reprise d’une escorte antérieure", () => {
  for (const type of ["terminé", "expiré", "ancien"]) {
    const { s, bank, job, r, fly } = launch(
      "vanguard",
      "khepri",
      type === "terminé",
    );
    if (type === "ancien") delete r.rescue;
    fly(type === "expiré" ? 20.1 : 14);
    expect(dispatch(job)).toBe(false);
    fly(28);
    expect(collect(s, bank)!.credits).toBe(130);
  }
});
it("ne paie pas le secours après la perte de Mira ou l’abandon de sa protection", () => {
  for (const lost of [true, false]) {
    const { s, bank, job, r, fly } = launch();
    fly(14);
    dispatch(job);
    fly(23);
    expect(r.rescue?.phase).toBe("à bord");
    if (lost) r.integrity = 0;
    else job.escort = undefined;
    fly(28);
    const paid = collect(s, bank)!;
    expect(paid.credits).toBe(lost ? 0 : job.fee);
    expect(paid.pilotRescued).toBe(false);
  }
});
it("peut répondre juste avant la fin de l’appel dans les deux sens", () => {
  for (const port of ["nacre", "khepri"] as const) {
    const { job, r, fly } = launch("vanguard", port);
    fly(19.95);
    expect(dispatch(job)).toBe(true);
    fly(28);
    expect(r.rescue?.phase).toBe("à bord");
  }
});
it("expose Mira à une salve entière tant qu’Iris est en mission", () => {
  for (const send of [true, false]) {
    const { job, r, fly, input } = launch();
    fly(17);
    if (send) dispatch(job);
    input.fire = false;
    const before = r.integrity;
    fly(19.8);
    expect(before - r.integrity).toBe(send ? 24 : 10);
  }
});
