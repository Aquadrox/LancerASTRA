import { expect, it } from "vitest";
import { dockServices } from "../src/flight/services";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { docks, jobs, updateJob, goal, plotGoal } from "../src/flight/missions";
import { accept, resolve } from "../src/flight/pacts";
import { plot, transact, jump, network } from "../src/flight/atlas";
import { interact } from "../src/flight/freight";
import { arrival } from "./dockArrival";

it("suit le rapport, la prime ou le fret au même quai sans toucher au profil", () => {
  const { ship, legacy } = arrival();
  const before = structuredClone([sectorSave(ship), legacy]);
  const actions = dockServices(ship, legacy)!.actions;
  expect(actions.map((o) => o.focus)).toEqual([
    0,
    "freight",
    "pact",
    undefined,
    undefined,
  ]);
  expect(actions[0]).toMatchObject({ pay: 80, title: jobs[0].title });
  expect([sectorSave(ship), legacy]).toEqual(before);
  const restored = enterSector(legacy, structuredClone(sectorSave(ship)));
  expect(dockServices(restored, legacy)!.actions).toEqual(actions);
  restored.nav!.tracking = undefined;
  restored.nav!.mandate = legacy.pacts!.active!.serial;
  expect(dockServices(restored, legacy)!.actions[0].focus).toBe("pact");
  restored.nav!.mandate = undefined;
  expect(dockServices(restored, legacy)!.actions[0]).toMatchObject({
    job: "deliver",
    pay: 85,
  });
  const unloaded = transact(restored, legacy, "deliver");
  expect(unloaded.credits).toBe(85);
  expect(dockServices(restored, unloaded)!.actions.map((o) => o.job)).toEqual([
    "pact",
    "report",
    "local",
    "board",
    "hangar",
  ]);
  const paid = resolve(restored, unloaded, 0);
  expect(paid.credits).toBe(340);
  expect(dockServices(restored, paid)!.actions[0].focus).toBe(0);
  const done = updateJob(restored, paid, 0, "claim");
  expect(done.credits).toBe(420);
  expect(dockServices(restored, done)!.actions[0].label).toBe(
    "Accepter et charger",
  );
  expect(updateJob(restored, done, 0, "claim")).toBe(done);
});
it("conserve la file de rapports et sert chacun des six quais", () => {
  for (const [port, [system, index]] of Object.entries(docks)) {
    const b = freshLegacy(),
      s = enterSector(b);
    s.nav = { system, index, seed: 123 };
    s.pos.copyFrom(s.target.pos);
    const services = dockServices(s, b)!;
    expect(services.port).toBe(port);
    expect(services.actions.slice(-2).map((a) => a.job)).toEqual([
      "board",
      "hangar",
    ]);
    expect(services.actions.filter((a) => a.job === "board")).toHaveLength(1);
    const active = jobs.flatMap((job, i) => (job.port === port ? [i] : []));
    b.missions = { active, done: [], pin: active[1] };
    b.scans = ["khepri", "solis", "lyr", "umbra", "oris", "voile"];
    b.sentinel = true;
    b.ships = ["astre"];
    plotGoal(s, b, goal(b, jobs[active[1]]), active[1]);
    expect(
      dockServices(s, b)!
        .actions.slice(0, 2)
        .map((a) => a.focus),
    ).toEqual([...active].reverse());
    s.vel.y = 35;
    expect(dockServices(s, b)).toBeUndefined();
    s.vel.y = 0;
    s.pos.z += 96;
    expect(dockServices(s, b)).toBeUndefined();
  }
});
it("préserve le commerce, le fret scellé et les restrictions en vol", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  expect(dockServices(s, b)!.actions[0].label).toBe("Accepter et charger");
  interact(s, b);
  expect(dockServices(s, b)).toBeUndefined();
  s.pos.copyFrom(s.target.pos);
  s.vel.setAll(0);
  s.freight = {
    from: "khepri",
    phase: "trade",
    order: { units: 2, price: 41, paid: 64 },
  };
  expect(dockServices(s, b)!.actions[0]).toMatchObject({
    label: "Vendre le lot",
    pay: 82,
  });
  s.freight.detour = true;
  s.pos.copyFrom(s.target.pos);
  expect(dockServices(s, b)).toBeUndefined();
  const courier = enterSector(b);
  expect(dockServices(courier, accept(courier, b, "ferry"))).toBeUndefined();
  const smuggler = enterSector(b),
    sealed = accept(smuggler, b, "masks");
  smuggler.pos.copyFrom(smuggler.target.pos);
  expect(dockServices(smuggler, sealed)).toBeUndefined();
  expect(jump(smuggler)).toBe(true);
  smuggler.pos.copyFrom(smuggler.target.pos);
  expect(dockServices(smuggler, sealed)!.actions[0].job).toBe("pact");
  expect(
    dockServices(smuggler, sealed)!.actions.some((a) => a.focus === "freight"),
  ).toBe(false);
});
it("ne propose pas de livraison au mauvais quai et laisse les portails libres", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  plot(s, b, 2);
  expect(dockServices(s, b)!.actions[0].job).toBe("take");
  const next = transact(s, b, "take");
  expect(dockServices(s, next)!.actions[0].job).toBe("board");
  plot(s, next, 0);
  s.pos.copyFrom(s.target.pos);
  expect(dockServices(s, next)).toBeUndefined();
  s.nav = { system: "oris", index: 2, seed: 1 };
  s.pos.copyFrom(s.target.pos);
  expect(dockServices(s, next)!.actions[0]).toMatchObject({
    job: "deliver",
    focus: "freight",
  });
});

it("garde le rapport suivi après un déchargement secondaire et une reprise", () => {
  const { ship, legacy } = arrival();
  const settled = transact(ship, legacy, "deliver");
  const resumed = enterSector(settled, structuredClone(sectorSave(ship)));
  expect(dockServices(resumed, settled)!.actions.map((a) => a.job)).toEqual([
    "report",
    "pact",
    "take",
    "dock",
    "board",
    "hangar",
  ]);
  expect(transact(resumed, settled, "deliver")).toBe(settled);
});
it("la trêve et l’extracteur restent des choix explicites", () => {
  const b = freshLegacy();
  const s = enterSector(b);
  s.nav = { system: "oris", index: 2, seed: 1 };
  s.pos.copyFrom(s.target.pos);
  b.credits = 200;
  b.network = { ...network(b), watch: 2, ore: 0 };
  expect(dockServices(s, b)!.actions.map((a) => a.job)).toEqual([
    "board",
    "upgrade",
    "hangar",
  ]);
  s.nav.system = "umbra";
  s.pos.copyFrom(s.target.pos);
  b.network = { ...b.network, rebels: 1, elapsed: 100 };
  expect(dockServices(s, b)!.actions.map((a) => a.job)).toEqual([
    "board",
    "peace",
    "hangar",
  ]);
});
