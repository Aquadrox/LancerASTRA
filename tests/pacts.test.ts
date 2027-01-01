import { inspection } from "../src/flight/inspection";
import { heading } from "../src/scene/heading";
import { it, expect } from "vitest";
import {
  accept,
  abandon,
  resolve,
  result,
  current,
  book,
  briefs,
  encounter,
  afterBattle,
  arriveEscort,
  offersAt,
  standing,
  bonus,
  objectiveFor,
  decisionAt,
} from "../src/flight/pacts";
import {
  enterSector,
  sectorSave,
  enterCombat,
  finishSector,
  switchAtPort,
  snapshot,
} from "../src/flight/checkpoint";
import { freshLegacy, createRun, type Legacy } from "../src/flight/expedition";
import { collect, duration } from "../src/flight/convoy";
import { newInput, type ShipState } from "../src/flight/model";
import {
  cargo,
  technology,
  network,
  surveyIndex,
  plot,
  jump,
  options,
  type System,
} from "../src/flight/atlas";
import { rates, deliver, market, interact } from "../src/flight/freight";
import { updateJob } from "../src/flight/missions";

const base = freshLegacy();
function visit(s: ShipState, star: System, index = 2) {
  s.nav = { system: star, index, seed: 77 };
  s.pos.copyFrom(s.target.pos);
  s.vel.setAll(0);
}
function defend(s: ShipState, b: Legacy) {
  const input = newInput();
  input.cruise = input.fire = true;
  for (let i = 0; i < 60 * duration + 2; i++) s.tick(input);
  expect(s.courier?.escort?.kills).toBe(3);
  expect(collect(s, b)).toBeUndefined();
  return arriveEscort(s, b);
}
it("Mira défendue en conditions de vol, conséquence sur les prix et les contrats, restitution par commerce", () => {
  const s = enterSector(base);
  const old = updateJob(s, base, 0, "accept");
  const active = accept(s, old, "ferry");
  expect(accept(s, active, "outbound")).toBe(active);
  const b = defend(s, active);
  expect(b.credits).toBe(0);
  expect(b.pacts?.active?.ready).toBe(true);
  visit(s, "khepri", 3);
  const v = resolve(s, b, 0);
  expect(v.credits).toBe(165);
  expect(v.missions).toEqual(old.missions);
  expect(technology(v).coolant).toBe(true);
  expect(rates(v, "khepri").buy).toBe(33);
  expect(resolve(s, v, 1)).toBe(v);
  expect(offersAt(v, "forge")).toContain("doses");
  expect(offersAt(v, "outpost")).not.toContain("ferry");
  visit(s, "khepri");
  expect(accept(s, v, "veil")).toBe(v);
  const fixed = deliver(v, "nacre", 5, 2);
  expect(accept(s, fixed, "veil")).not.toBe(fixed);
  expect(standing(v, "league")).toBe(-2);
});
it("perte de Mira, annulation et refus de prime sans retour", () => {
  const s = enterSector(base);
  let b = accept(s, base, "ferry");
  expect(resolve(s, b, 0)).toBe(b);
  s.courier!.escort!.integrity = 0;
  b = arriveEscort(s, b);
  expect(s.courier).toBeUndefined();
  expect(b.pacts?.active).toBeUndefined();
  expect(standing(b, "league")).toBe(-1);
  expect(offersAt(b, "outpost")).toContain("ferry");
  visit(s, "khepri");
  b = accept(s, b, "ferry");
  expect(s.courier?.mandate).toBe(2);
  b = abandon(s, b);
  expect(standing(b, "league")).toBe(-2);
  expect(s.courier).toBeUndefined();
  expect(abandon(s, b)).toBe(b);
});
it("escorte dans le sens Nacre → Khepri, suspension et abandon du secteur sans livraison fantôme", () => {
  const s = enterSector(base);
  visit(s, "khepri", 3);
  let b = accept(s, base, "inbound");
  const saved = sectorSave(s);
  const resumed = enterSector(b, saved);
  b = defend(resumed, b);
  expect(saved.flight.courier?.elapsed).toBe(0);
  visit(resumed, "khepri");
  expect(resolve(resumed, b, 0).credits).toBe(175);
  expect(b.deliveries).toBeUndefined();
});
it("contrôle de sortie, détection et mode furtif après rechargement", () => {
  for (const quiet of [true, false]) {
    const s = enterSector(base);
    const b = accept(s, base, "masks");
    expect(cargo(s)).toBe(6);
    expect(s.haul?.kind).toBe("sealed");
    if (s.haul?.kind !== "sealed") throw Error();
    s.haul.quiet = quiet;
    const input = newInput();
    input.cruise = true;
    for (let i = 0; i < 3200 && !s.dockable; i++) s.tick(input);
    expect(s.dockable).toBe(true);
    expect(s.haul.trace).toBe(quiet ? 0 : 1);
    expect(jump(s)).toBe(true);
    const resumed = enterSector(b, sectorSave(s));
    expect(resumed.haul).toEqual(s.haul);
    visit(resumed, "umbra");
    expect(switchAtPort(resumed, { ...b, ships: ["sillage"] }, "sillage")).toBe(
      resumed,
    );
    expect(options(resumed, b).some((o) => o.job === "deliver")).toBe(false);
    expect(decisionAt(resumed, b)).toBe("Choisir une issue");
    const preview = result(resumed, b, 1);
    const end = resolve(resumed, b, 1);
    expect(end.credits).toBe(quiet ? 125 : 62);
    expect(standing(end, "league")).toBe(quiet ? 2 : 1);
    expect(book(end).history[0].delta).toBe(preview?.delta);
    expect(cargo(resumed)).toBe(0);
    expect(resolve(resumed, end, 0)).toBe(end);
  }
});
it("pas de cumul de cargaisons, refus hors quai et retour au commerce après rupture", () => {
  const s = enterSector(base);
  expect(accept(s, base, "ice")).toBe(base);
  expect(interact(s, base)).toBeTruthy();
  visit(s, "khepri");
  expect(accept(s, base, "masks")).toBe(base);
  const empty = enterSector(base);
  const b = accept(empty, base, "masks");
  expect(plot(empty, b, -1)).toBe(false);
  expect(resolve(empty, b, 0)).toBe(b);
  const lost = abandon(empty, b);
  expect(cargo(empty)).toBe(0);
  expect(standing(lost, "rebels")).toBe(-1);
  expect(plot(empty, lost, -1)).toBe(true);
});
it("chasse réservée aux partenaires, prime d’allié, ancien combat et ancienne expédition isolés", () => {
  const s = enterSector(base);
  visit(s, "solis");
  expect(accept(s, base, "flare")).toBe(base);
  let b: Legacy = { ...base, network: { ...network(base), watch: 5 } };
  const run = createRun(846);
  expect(accept(s, b, "flare", run)).toBe(b);
  b = accept(s, b, "flare");
  expect(b.pacts?.active?.fee).toBe(35);
  expect(encounter(s, b, run)).toBeUndefined();
  expect(encounter(s, b)).toBeUndefined();
  visit(s, "solis", surveyIndex);
  const target = encounter(s, b)!;
  expect(target.path[0].count).toBe(3);
  expect(abandon(s, b, target)).toBe(b);
  const lost = afterBattle(b, target, true);
  expect(standing(lost, "watch")).toBe(4);
  visit(s, "solis");
  const next = accept(s, lost, "flare");
  expect(afterBattle(next, target, false)).toBe(next);
  expect(afterBattle(next, run, false)).toBe(next);
});
it.each([0, 1] as const)(
  "la campagne va au bout de la branche %i",
  (choice) => {
    const s = enterSector(base);
    let b = accept(s, base, "ferry");
    s.courier!.elapsed = duration;
    b = arriveEscort(s, b);
    visit(s, "khepri", 3);
    b = resolve(s, b, choice);
    b = accept(s, b, "doses");
    expect(b.pacts?.active?.id).toBe("doses");
    visit(s, "umbra");
    b = resolve(s, b, choice);
    b = accept(s, b, "truth");
    const m = current(b)!;
    expect(objectiveFor(m, false).star).toBe(choice ? "oris" : "voile");
    visit(s, choice ? "oris" : "voile", surveyIndex);
    expect(decisionAt(s, b)).toBe("Lancer l’interception");
    const run = encounter(s, b)!;
    expect(run.path[0].ace).toBe(choice ? "Le Notaire" : "Vesper");
    const fighter = enterCombat(run, b);
    const ship = enterCombat(run, b, snapshot(fighter));
    expect(ship.fight!.enemies[0].name).toContain(run.path[0].ace);
    const input = newInput();
    input.keys.add("assist");
    input.fire = true;
    let status = "flight";
    for (let i = 0; i < 60 * 85 && status === "flight"; i++)
      status = ship.tick(input);
    expect(status).toBe("success");
    const next = afterBattle(b, finishSector(run, ship, false), false);
    expect(next.credits).toBe(b.credits);
    expect(encounter(s, next)).toBeUndefined();
    expect(resolve(s, next, choice)).toBe(next);
    visit(s, "umbra");
    b = resolve(s, next, choice);
    expect(book(b).story).toHaveLength(3);
    expect(offersAt(b, "refuge")).not.toContain("truth");
    expect(
      bonus(b, briefs(b)[choice ? "veil" : "masks"]),
    ).toBeGreaterThanOrEqual(40);
    expect(bonus(b, briefs(b)[choice ? "masks" : "veil"])).toBeLessThan(40);
  },
);
it("contrats rejouables, historique borné et économie intacte", () => {
  const s = enterSector(base);
  let b = base;
  for (let i = 0; i < 10; i++) {
    visit(s, "khepri");
    b = accept(s, b, "masks");
    visit(s, "umbra");
    b = resolve(s, b, 0);
  }
  expect(book(b).history.length).toBe(8);
  expect(book(b).serial).toBe(10);
  expect(standing(b, "rebels")).toBe(10);
  expect(standing(b, "league")).toBe(-2);
  expect(market(b, "khepri").stock).toBe(24);
  expect(technology(b).stealth).toBe(true);
});
it("une ancienne mission prête à réclamer coexiste avec le nouveau journal sans démarrer la campagne", () => {
  const s = enterSector(base);
  const prior = updateJob(s, { ...base, scans: ["khepri"] }, 0, "accept");
  const b = updateJob(s, prior, 0, "claim");
  expect(b.credits).toBe(80);
  expect(book(b).story).toHaveLength(0);
  expect(offersAt(b, "outpost")).toContain("ferry");
});
it("un détour ne masque pas la signature douanière et le brouillage ralentit la détection", () => {
  const scan = (rebels: number) => {
    const s = enterSector(base);
    const b = accept(
      s,
      { ...base, network: { ...network(base), rebels } },
      "masks",
    );
    s.perks = technology(b);
    const { end, axis } = inspection(s)!.route;
    s.pos.copyFrom(end.subtract(axis.scale(345)));
    s.q.copyFrom(heading(axis));
    expect(plot(s, b, 2)).toBe(true);
    s.throttle = 102;
    s.vel.copyFrom(axis.scale(102));
    for (let i = 0; i < 60; i++) s.tick(newInput());
    expect(s.customs).toBe(true);
    if (s.haul?.kind !== "sealed") throw Error();
    return s.haul.trace;
  };
  expect(scan(0)).toBeGreaterThan(0.35);
  expect(scan(2)).toBeCloseTo(scan(0) * 0.35);
});
