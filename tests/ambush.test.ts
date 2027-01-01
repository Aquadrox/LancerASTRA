import { it, expect } from "vitest";
import { ambushWarning, threat, waves } from "../src/flight/ambush";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { escort, routePosition } from "../src/flight/convoy";
import { defend, pirate, sign, xyz } from "../src/flight/escort";
import { freshLegacy } from "../src/flight/expedition";
import { ports } from "../src/flight/freight";
import { newInput } from "../src/flight/model";
import { accept } from "../src/flight/pacts";

function start(serial = 0, id: "ferry" | "outbound" | "inbound" = "ferry") {
  const b = { ...freshLegacy(), pacts: { serial, story: [], history: [] } };
  const s = enterSector(b);
  if (id === "inbound") {
    s.pos.copyFrom(ports.nacre.pos);
    s.freight = { from: "nacre", phase: "offer" };
  }
  const next = accept(s, b, id),
    job = s.courier!,
    r = job.escort!;
  const step = () => defend(s, job, routePosition(job), 1 / 60);
  return { next, s, job, r, step };
}
for (const id of ["ferry", "outbound", "inbound"] as const) {
  it(id + " · six séquences, trois avertissements relatifs au cargo", () => {
    const variants = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const { r, job, step } = start(i, id);
      const profile = [];
      for (const t of waves) {
        job.elapsed = t - 3.01;
        expect(ambushWarning(job)).toBeUndefined();
        job.elapsed = t - 3;
        const upcoming = ambushWarning(job)!;
        profile.push(upcoming);
        job.elapsed = t;
        step();
        expect(threat(r)).toEqual(upcoming);
        expect(r.hp).toBe(upcoming.hp);
        const pos = pirate(job, routePosition(job));
        if (upcoming.bearing === "Haut") expect(pos.y).toBeGreaterThan(160);
        else
          expect(Math.sign(pos.x) * sign(job)).toBe(
            upcoming.bearing === "Droite" ? 1 : -1,
          );
        r.hp = 0;
      }
      expect(profile.map((a) => a.kind).sort()).toEqual([
        "dive",
        "jam",
        "sweep",
      ]);
      variants.add(profile.map((a) => a.kind + a.bearing).join());
    }
    expect(variants.size).toBe(6);
  });
  it(
    id + " · les conseils permettent de finir chaque trajet en guidage",
    () => {
      for (let i = 0; i < 6; i++) {
        const { s, r, job } = start(i, id),
          input = newInput();
        input.cruise = input.fire = true;
        for (let frame = 0; frame < 1681; frame++) {
          const contact = ambushWarning(job);
          if (contact) r.order = contact.order;
          s.tick(input);
        }
        expect(r.kills).toBe(3);
        expect(r.integrity).toBeGreaterThanOrEqual(80);
      }
    },
  );
}
it("reprend entre les deux tirs puis respecte le délai de la rafale suivante", () => {
  const { s, next, r, job, step } = start();
  job.elapsed = 4;
  step();
  r.salvo = 0;
  r.order = "Attaquer";
  step();
  expect(r.secondShot).toBe(true);
  expect(r.integrity).toBe(86);
  const copy = enterSector(next, structuredClone(sectorSave(s)));
  const input = newInput();
  for (let i = 0; i < 21; i++) {
    s.tick(input);
    copy.tick(input);
  }
  expect(copy.courier!.escort).toEqual(r);
  expect(r.integrity).toBe(72);
  expect(r.secondShot).toBe(false);
  expect(r.salvo).toBe(1.75);
});
it("le canon de siège exige une garde à proximité de Mira", () => {
  for (const close of [true, false]) {
    const { r, job, step } = start(1);
    job.elapsed = 4;
    step();
    r.salvo = 0;
    const cargo = routePosition(job);
    cargo.x += close ? 50 : 230;
    r.wing = xyz(cargo);
    step();
    expect(r.integrity).toBe(close ? 94 : 64);
  }
});
it("Iris doit être regroupée à portée pour détourner une surcharge", () => {
  for (const close of [true, false]) {
    const { r, job, s, step } = start(2);
    job.elapsed = 4;
    step();
    r.salvo = 0;
    r.heat = 74;
    r.order = "Regrouper";
    r.wing = xyz(s.pos);
    r.wing[0] += close ? 45 : 200;
    step();
    expect(r.integrity).toBe(close ? 100 : 82);
    expect(r.hot).toBe(!close);
    expect(!!r.deflect).toBe(close);
  }
});
it("les anciens contrats et le SOS de Sol gardent les vagues d’origine", () => {
  const { s, next, r } = start();
  delete r.plan;
  const old = enterSector(next, structuredClone(sectorSave(s)));
  const bank = { ...freshLegacy(), deliveries: 1 },
    market = enterSector(bank);
  escort(market, bank);
  expect(market.courier!.escort!.rescue?.phase).toBe("veille");
  for (const ship of [old, market]) {
    const job = ship.courier!;
    job.elapsed = 2;
    expect(ambushWarning(job)).toBeUndefined();
    job.elapsed = 4;
    defend(ship, job, routePosition(job), 1 / 60);
    expect(job.escort).toMatchObject({ hp: 115, salvo: 1.65 });
  }
});
