import { expect, it } from "vitest";
import {
  network,
  sites,
  transact,
  simulate,
  hostilePatrol,
  coverTessa,
} from "../src/flight/atlas";
import {
  enterCombat,
  enterSector,
  snapshot,
  sectorSave,
  finishSector,
} from "../src/flight/checkpoint";
import {
  interceptPatrol,
  canIntercept,
  patrolImpact,
  resolvePatrol,
} from "../src/flight/blockade";
import { interceptSeconds } from "../src/flight/combat";
import { createRun, freshLegacy } from "../src/flight/expedition";
import { newInput } from "../src/flight/model";
import { finishFlight } from "../src/flight/return";

function launch(elapsed = 100, rebels = 0) {
  const bank = freshLegacy();
  bank.network = { ...network(bank), watch: 2, seed: 414, elapsed, rebels };
  const s = enterSector(bank);
  s.nav = { system: "oris", index: 2, seed: 414 };
  s.pos.copyFrom(sites.oris[2].pos);
  s.pos.z -= 64;
  const b = transact(s, bank, "delegate");
  return { s, b, job: network(b).convoy! };
}
it("propose le combat uniquement au contact pendant un blocus hostile", () => {
  for (const [elapsed, rep] of [
    [0, 0],
    [91, 2],
    [180, 0],
  ]) {
    const { s, b } = launch(elapsed, rep);
    expect(interceptPatrol(s, b)).toBeUndefined();
    expect(coverTessa(s, b)).not.toBe(b);
  }
  const { s, b, job } = launch();
  expect(canIntercept(s, b)).toBe(true);
  expect(canIntercept(s, b, createRun(42))).toBe(false);
  expect(canIntercept(s, coverTessa(s, b))).toBe(false);
  job.paused = true;
  expect(canIntercept(s, b)).toBe(false);
  job.paused = false;
  job.remaining = 25;
  expect(canIntercept(s, b)).toBe(false);
  job.remaining = 48;
  s.pos.x += 400;
  expect(canIntercept(s, b)).toBe(false);
});
it("préserve le secteur, le chrono et le groupe ennemi après suspension", () => {
  const { s, b } = launch();
  const saved = sectorSave(s),
    run = interceptPatrol(s, b)!;
  expect(run.kit).toEqual(s.kit);
  let ship = enterCombat(run, b);
  const input = newInput();
  input.keys.add("assist");
  input.fire = true;
  let result = "flight";
  for (let i = 0; i < 60 * interceptSeconds && result === "flight"; i++) {
    result = ship.tick(input);
    if (i === 240) {
      const time = ship.fight!.seizureIn,
        kills = ship.fight!.kills;
      ship = enterCombat(
        structuredClone(run),
        structuredClone(b),
        structuredClone(snapshot(ship)),
      );
      expect(ship.fight!.seizureIn).toBe(time);
      expect(ship.fight!.kills).toBe(kills);
    }
  }
  expect(result).toBe("success");
  expect(ship.fight!.kills).toBe(3);
  const end = finishFlight(finishSector(run, ship, false), b, saved, false);
  expect(end.sector).toEqual(saved);
  expect(end.flightReturn?.systems[0]).toBe("oris");
  expect(end.report.patrolDelta).toBe(patrolImpact(b, false).delta);
  expect(end.report.run.path[0].log).toBeUndefined();
  expect(end.legacy.wins).toBe(b.wins);
  expect(end.legacy.network).toMatchObject({
    elapsed: 100,
    watch: 3,
    rebels: -1,
    convoy: { secured: true, remaining: 48, fee: 120 },
  });
});
it("bloque le cumul et ne paie qu’à la livraison", () => {
  const { s, b } = launch();
  const run = interceptPatrol(s, b)!;
  let after = resolvePatrol(run, b, false).legacy;
  expect(coverTessa(s, after)).toBe(after);
  expect(hostilePatrol(network(after))).toBe(false);
  expect(resolvePatrol(run, after, true).legacy).toBe(after);
  for (let i = 1; i <= 60; i++) {
    after = simulate(after);
    expect(after.credits).toBe(b.credits + (i >= 48 ? 120 : 0));
  }
  expect(network(after).front).toBe(1);
  expect(hostilePatrol(network(after))).toBe(true);
});
it("prévient à huit secondes puis saisit le fret même avec la coque intacte", () => {
  const { s, b } = launch(),
    run = interceptPatrol(s, b)!,
    ship = enterCombat(run, b);
  const f = ship.fight!;
  f.time = interceptSeconds - 8 - 0.01;
  expect(ship.tick(newInput())).toBe("flight");
  expect(f.events).toContain("warning");
  f.time = interceptSeconds - 0.01;
  expect(ship.tick(newInput())).toBe("lost");
  const end = finishFlight(
    finishSector(run, ship, true),
    b,
    sectorSave(s),
    true,
    "destruction",
  );
  expect(end.legacy.network).toMatchObject({ rebels: -1, watch: 2, front: -1 });
  expect(end.legacy.network?.convoy).toBeUndefined();
  expect(end.report.patrolDelta).toBe(patrolImpact(b, true).delta);
  expect(end.legacy.credits).toBe(b.credits);
  expect(end.sector?.flight.hull).toBe(s.hull);
  expect(resolvePatrol(run, end.legacy, true).legacy).toBe(end.legacy);
});
it("respecte les limites de réputation et ignore un combat périmé", () => {
  const { s, b } = launch(179, -2);
  network(b).watch = 10;
  const run = interceptPatrol(s, b)!;
  const next = simulate(b);
  expect(resolvePatrol(run, next, true).legacy).toBe(next);
  expect(resolvePatrol(run, b, false).legacy.network).toMatchObject({
    watch: 10,
    rebels: -2,
  });
});
