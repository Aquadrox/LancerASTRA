import { expect, it } from "vitest";
import {
  dailyRun,
  utcDay,
  createRun,
  choose,
  depart,
  offers,
  destinations,
  exposure,
  switchTech,
  settle,
  freshLegacy,
  type Legacy,
  type Run,
} from "../src/flight/expedition";
import { snapshot, enterCombat, finishSector } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";

const bank: Legacy = {
  ...freshLegacy(),
  credits: 91,
  ranks: [3, 3, 2, 2, 1],
  crew: "noor",
  craft: "sillage",
  archives: ["rupture"],
  equipped: "rupture",
  wreck: { credits: 33, craft: "vanguard", name: "Éos" },
};
const day = "2030-12-31";
function fly(run: Run, b: Legacy, skip = false) {
  let s = enterCombat(run, b);
  const input = newInput();
  input.keys.add("assist");
  input.fire = true;
  let status = "flight",
    recovered = false;
  for (let i = 0; i < 7200 && status === "flight"; i++) {
    const f = s.fight!;
    if (f.archive?.salvage && !recovered) {
      recovered = true;
      s = enterCombat(run, b, structuredClone(snapshot(s)));
      if (skip) s.fight!.selectNext();
    }
    input.missile = f.lock === 1 && f.reload === 0;
    status = s.tick(input);
  }
  expect(status).toBe("success");
  return finishSector(run, s, false);
}

it("fige la date UTC au lancement, les routes et le Vanguard indépendamment de l’héritage", () => {
  expect(utcDay(new Date("2031-01-01T01:18:00+02:00"))).toBe(day);
  const m = choose(dailyRun(day), 0);
  expect(offers(m)).not.toEqual(offers(choose(dailyRun("2031-01-01"), 0)));
  expect(destinations(m, bank)).toEqual(destinations(m));
  const combat = depart(m, 0, bank);
  expect(combat.path[0].archive).toBeUndefined();
  const s = enterCombat(combat, bank);
  expect(s.craft).toBe("vanguard");
  expect(s.fight!.mods!.ability).toBeUndefined();
  expect(s.fight!.mods).toEqual(enterCombat(combat, freshLegacy()).fight!.mods);
  expect(snapshot(s)).toEqual(snapshot(enterCombat(combat, freshLegacy())));
});
it("demande deux noyaux, conserve le meilleur score, verse une seule prime sans toucher aux expéditions", () => {
  const one = fly(depart(choose(dailyRun(day), 0), 0, bank), bank);
  expect(settle(one, bank, false).bank).toBe(bank);
  const second = depart(choose(one, 0), 0, bank);
  expect(settle(second, bank, false).bank).toBe(bank);
  const done = fly(second, bank);
  expect(destinations(done)).toEqual([]);
  expect(settle(done, bank, true).bank).toBe(bank);
  const win = settle({ ...done, time: 100, hull: 93 }, bank, false);
  expect(win.bank).toEqual({ ...bank, credits: 271, records: { [day]: 423 } });
  const replay = settle({ ...done, time: 50, hull: 93 }, win.bank, false);
  expect(replay.report.income).toBe(0);
  expect(replay.bank.records?.[day]).toBe(473);
  expect(settle({ ...done, time: 190 }, replay.bank, false).bank).toBe(
    replay.bank,
  );
});
it("prévisualise le Spectre sans consommer la charge et permet de couper la technologie", () => {
  const m = choose(createRun(36721), 0);
  const hot = switchTech(m, "ember");
  expect(exposure(hot)).toBe(2);
  const plain = enterCombat(depart(m, 0), bank).fight!.mods!;
  const boosted = enterCombat(depart(hot, 0), bank).fight!.mods!;
  expect(boosted.damage).toBeCloseTo(plain.damage * 1.5);
  const next = choose(fly(depart(hot, 0), bank), 0);
  const off = switchTech(next, "ember");
  expect(exposure(off)).toBe(1);
  expect(destinations(off)[0].shadow).toBeUndefined();
  const guard = switchTech(next, "aegis");
  const sector = destinations(guard)[0];
  expect(sector.shadow).toBe(true);
  expect(sector.credits).toBe(destinations(off)[0].credits + 75);
  const started = depart(guard, 0);
  expect(started.corruption).toBe(0);
  expect(switchTech(started, "ember")).toBe(started);
  const s = enterCombat(started, bank);
  expect(s.fight!.enemies[0].name).toContain("Spectre");
  expect(s.fight!.mods!.resistance).toBeCloseTo(
    enterCombat(depart(off, 0), bank).fight!.mods!.resistance * 0.65,
  );
  for (let i = 0; i < 180 && !s.fight!.beam; i++) s.tick(newInput());
  expect(s.fight!.beam).toBeDefined();
  expect(
    snapshot(enterCombat(started, bank, structuredClone(snapshot(s)))),
  ).toEqual(snapshot(s));
  expect(fly(started, bank).cargo).toBe(325);
});
it("ne balise que les destructions, après assurance, sans écraser un signal existant", () => {
  const lost = { ...depart(choose(createRun(123), 0), 0), cargo: 165, hull: 0 };
  const b = freshLegacy();
  expect(settle(lost, b, true).bank.wreck).toBeUndefined();
  const r = settle(lost, b, true, "destruction");
  expect(r.bank.credits).toBe(33);
  expect(r.bank.wreck).toEqual({
    name: lost.path[0].name,
    craft: "vanguard",
    credits: 66,
  });
  expect(settle(lost, bank, true, "destruction").bank.wreck).toBe(bank.wreck);
  const noor = choose(createRun(123, "vanguard", bank), 0);
  expect(destinations(noor, bank)[1].relay).toBe(true);
  expect(destinations(noor, bank)[1].wreck).toBeUndefined();
});
it("permet de passer l’épave ou de la récupérer après reprise, sans la revendre deux fois en vol", () => {
  const m = switchTech(choose(createRun(36721), 0), "ember");
  const combat = depart(m, 1, bank);
  expect(combat.path[0].wreck).toEqual(bank.wreck);
  const skip = fly(combat, bank, true);
  expect(skip.salvage).toBeUndefined();
  expect(settle(skip, bank, false).bank.wreck).toEqual(bank.wreck);
  const done = fly(combat, bank);
  expect(done.salvage).toBe(33);
  expect(destinations(done, bank).some((s) => s.wreck)).toBe(false);
  expect(settle(done, bank, true, "destruction").bank.wreck).toEqual(
    bank.wreck,
  );
  const paid = settle(done, bank, false);
  expect(paid.bank.wreck).toBeUndefined();
  expect(paid.bank.credits).toBe(bank.credits + done.cargo + 33);
});
