import { it, expect } from "vitest";
import { migrate, initial } from "../src/flight/storage";
import { newInput, type ShipState } from "../src/flight/model";
import {
  plot,
  jump,
  transact,
  sites,
  surveyIndex,
  secretIndex,
  network,
  type System,
} from "../src/flight/atlas";
import {
  enterSector,
  enterCombat,
  finishSector,
  snapshot,
  sectorSave,
  switchAtPort,
} from "../src/flight/checkpoint";
import {
  freshLegacy,
  createRun,
  settle,
  type Legacy,
} from "../src/flight/expedition";
import { hangar, buyHull, grant, prices } from "../src/flight/fleet";
import {
  install,
  workshopOf,
  validWorkshop,
  remember,
} from "../src/flight/equipment";
import {
  jobs,
  goal,
  docks,
  hunt,
  route,
  station,
  updateJob,
  pinned,
  waypoint,
} from "../src/flight/missions";
const base = freshLegacy();
function target(s: ShipState, b: Legacy, i: number) {
  expect(plot(s, b, i)).toBe(true);
  s.pos.copyFrom(s.target.pos);
  s.vel.setAll(0);
}
function visit(s: ShipState, b: Legacy, star: System, index: number) {
  let here = s.nav?.system ?? "khepri";
  for (const dest of route(here, star).slice(1)) {
    target(
      s,
      b,
      sites[here].findIndex((x) => x.to === dest),
    );
    expect(jump(s)).toBe(true);
    here = dest;
  }
  target(s, b, index);
}
it("Vanguard seul, tarifs et achat définitif sans double débit", () => {
  expect(hangar(base)).toEqual(["vanguard"]);
  for (const id of ["alcyon", "spectre", "astre", "sillage"] as const)
    expect(buyHull(base, id)).toBe(base);
  expect(install(base, "sillage", "prism")).toBe(base);
  expect(remember(base, "sillage", "B")).toBe(base);
  const s = enterSector(base);
  expect(switchAtPort(s, base, "sillage")).toBe(s);
  const b = buyHull({ ...base, credits: 140 }, "sillage");
  expect(b.credits).toBe(0);
  expect(switchAtPort(s, b, "sillage").craft).toBe("sillage");
  const rich = { ...b, credits: 1000 };
  expect(buyHull(rich, "sillage")).toBe(rich);
  expect(buyHull(rich, "alcyon")).toBe(rich);
  expect(Object.keys(prices)).toHaveLength(4);
});
it("migration 0.5 conserve la coque active, les deux vols, les montages et le prototype", () => {
  const equipped = install(grant(base, "orage"), "orage", "prism");
  const saved = remember(grant(equipped, "rempart"), "rempart", "B");
  const p = {
    ...initial,
    legacy: {
      ...saved,
      ships: undefined,
      craft: "alcyon" as const,
      credits: 184,
      network: { ...network(saved), prototype: true },
    },
    sector: sectorSave(enterSector({ ...saved, craft: "cormoran" })),
    run: createRun(771, "sillage"),
  };
  const next = migrate(p);
  expect(hangar(next.legacy!)).toEqual([
    "vanguard",
    "sillage",
    "cormoran",
    "orage",
    "rempart",
    "alcyon",
    "spectre",
  ]);
  expect(next.legacy?.credits).toBe(184);
  expect(next.legacy?.workshop).toEqual(saved.workshop);
  expect(migrate(next)).toBe(next);
});
it("un contrat est local au départ et au retour, abandon sans perte de relevé", () => {
  const s = enterSector(base);
  expect(station(s)).toBe("outpost");
  expect(updateJob(s, base, 1, "accept")).toBe(base);
  let b = updateJob(s, base, 0, "accept");
  expect(updateJob(s, b, 0, "accept")).toBe(b);
  expect(updateJob(s, b, 0, "claim")).toBe(b);
  b = updateJob(s, b, 6, "accept");
  b = updateJob(s, b, 0, "pin");
  expect(pinned(b)?.index).toBe(surveyIndex);
  target(s, b, surveyIndex);
  b = transact(s, b, "analyze");
  expect(b.credits).toBe(60);
  expect(transact(s, b, "analyze")).toBe(b);
  expect(updateJob(s, b, 0, "claim")).toBe(b);
  b = updateJob(s, b, 0, "drop");
  expect(pinned(b)?.id).toBe(6);
  target(s, b, 2);
  b = updateJob(s, b, 0, "accept");
  b = updateJob(s, b, 0, "claim");
  expect(b.credits).toBe(140);
  expect(updateJob(s, b, 0, "claim")).toBe(b);
});
it("les 12 missions sont accessibles, y compris si les relevés précèdent le contrat", () => {
  let b: Legacy = base;
  const s = enterSector(b);
  for (const star of Object.keys(sites) as System[]) {
    visit(s, b, star, surveyIndex);
    b = transact(s, b, "analyze");
  }
  expect(b.archives).toHaveLength(5);
  expect(b.credits).toBe(60);
  visit(s, b, "lyr", secretIndex);
  b = transact(s, b, "salvage");
  expect(hangar(b)).toContain("astre");
  expect(transact(s, b, "salvage")).toBe(b);
  b = { ...b, sentinel: true };
  for (const [id, m] of jobs.entries()) {
    const [star, i] = docks[m.port];
    visit(s, b, star, i);
    b = updateJob(s, b, id, "accept");
    expect(goal(b, m).returning).toBe(true);
    const before = b.credits;
    b = updateJob(s, b, id, "claim");
    expect(b.credits).toBe(before + m.fee);
    expect(updateJob(s, b, id, "claim")).toBe(b);
  }
  expect(b.missions?.done).toHaveLength(12);
  expect(hangar(b)).toContain("alcyon");
  const w = workshopOf(b);
  expect(validWorkshop(w)).toBe(true);
  expect(w.kits.astre).toBeDefined();
});
it("deux fréquences pour la crypte, compensation d’une compétence déjà connue et sauvegarde", () => {
  let b: Legacy = { ...base, archives: ["salvage"] };
  const s = enterSector(b);
  visit(s, b, "lyr", surveyIndex);
  b = transact(s, b, "analyze");
  expect(b.credits).toBe(60);
  expect(plot(s, b, secretIndex)).toBe(false);
  visit(s, b, "khepri", surveyIndex);
  b = transact(s, b, "analyze");
  visit(s, b, "lyr", secretIndex);
  const t = enterSector(b, structuredClone(sectorSave(s)));
  expect(t.distance).toBeLessThan(1);
  expect(hangar(transact(t, b, "salvage"))).toContain("astre");
});
it("toutes les routes sont réciproques, avec un prochain saut accessible", () => {
  for (const a of Object.keys(sites) as System[])
    for (const b of Object.keys(sites) as System[]) {
      const path = route(a, b);
      expect(path.at(-1)).toBe(b);
      const i = waypoint(a, { star: b, index: surveyIndex, label: "" });
      if (a === b) expect(i).toBe(surveyIndex);
      else expect(sites[a][i].to).toBe(path[1]);
    }
});
it("guidage de Khepri à la crypte de Lyr puis à la Couronne de Solis", () => {
  const b: Legacy = { ...base, scans: ["lyr", "oris"] };
  const s = enterSector(b);
  for (const i of [4, secretIndex, 1, 3]) {
    expect(plot(s, b, i)).toBe(true);
    const input = newInput();
    input.cruise = true;
    for (let f = 0; f < 2500 && input.cruise; f++) s.tick(input);
    expect(s.dockable, s.target.name).toBe(true);
    expect(s.hull).toBe(100);
    expect(s.shield).toBe(100);
    if (i === 4 || i === 1) expect(jump(s)).toBe(true);
  }
});
it("le Zénith ne remplace jamais un vol, reprend en combat et paie une seule fois", () => {
  const s = enterSector(base);
  visit(s, base, "solis", 3);
  expect(hunt(s, base, createRun(121))).toBeUndefined();
  s.haul = { kind: "ore", fee: 60 };
  expect(hunt(s, base)).toBeUndefined();
  s.haul = undefined;
  const run = hunt(s, base)!;
  let t = enterCombat(run, base);
  expect(t.fight!.bossName).toBe("Le Zénith");
  const input = newInput();
  input.fire = true;
  input.keys.add("assist");
  let result = "flight",
    reloaded = false;
  for (let i = 0; i < 6000 && result === "flight"; i++) {
    if (!reloaded && t.fight!.focus?.boss) {
      t = enterCombat(run, base, structuredClone(snapshot(t)));
      reloaded = true;
    }
    result = t.tick(input);
  }
  expect(reloaded).toBe(true);
  expect(result).toBe("success");
  const next = settle(finishSector(run, t, false), base, false).bank;
  expect(next.credits).toBe(240);
  expect(next.sentinel).toBe(true);
  expect(hunt(s, next)).toBeUndefined();
  expect(
    settle(finishSector(run, t, true), base, true).bank.sentinel,
  ).toBeUndefined();
});
import { nextTarget, nearbySignal } from "../src/flight/atlas";
it("chaque anomalie modifie le vol à proximité et reste accessible par la touche de ciblage", () => {
  const s = enterSector(base);
  for (const star of Object.keys(sites) as System[]) {
    visit(s, base, star, sites[star].length - 1);
    expect(nextTarget(s.nav!, base)).toBe(surveyIndex);
    target(s, base, surveyIndex);
    expect(nearbySignal(s)).toBe(star);
    s.hit = 0;
    s.hull = 60;
    s.shield = 0;
    s.drive.restore({ charge: 0, cooling: 3, exhausted: true });
    for (let i = 0; i < 60; i++) s.tick(newInput());
    expect(s.shield).toBeCloseTo(
      { khepri: 10, oris: 4, voile: 4, umbra: 12, lyr: 14, solis: 4 }[star],
    );
    expect(s.hull).toBeCloseTo(star === "oris" ? 62 : 60);
    expect(s.drive.cooling).toBeCloseTo(star === "solis" ? 1 : 2);
  }
});
it("changement de coque aux six stations, refus en charge et en pleine exploration", () => {
  const b = grant(base, "astre");
  let s = enterSector(b);
  for (const [star, i] of Object.values(docks)) {
    visit(s, b, star, i);
    s.haul = { kind: "ore", fee: 110 };
    expect(switchAtPort(s, b, "astre")).toBe(s);
    s.haul = undefined;
    s = switchAtPort(s, b, "astre");
    expect(s.craft).toBe("astre");
    s = switchAtPort(s, b, "vanguard");
    expect(s.craft).toBe("vanguard");
    target(s, b, surveyIndex);
    expect(switchAtPort(s, b, "astre")).toBe(s);
  }
});
