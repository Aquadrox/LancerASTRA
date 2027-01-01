import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import {
  enterSector,
  sectorSave,
  switchAtPort,
} from "../src/flight/checkpoint";
import { newInput, type ShipState } from "../src/flight/model";
import {
  network,
  options,
  plot,
  jump,
  transact,
  targets,
  field,
  simulate,
  cache,
  restricted,
  price,
} from "../src/flight/atlas";
import { type Legacy, freshLegacy } from "../src/flight/expedition";
import { interact, purchase, market } from "../src/flight/freight";
import { hangar, craftIds, allCraft } from "../src/flight/fleet";
import { install, validWorkshop, workshopOf } from "../src/flight/equipment";
import { organize, layouts } from "../src/flight/formation";
import { command, escort, advance } from "../src/flight/convoy";
import { canJoin } from "../src/flight/lane";
const bank: Legacy = {
  ...freshLegacy(),
  ships: craftIds,
  credits: 500,
  network: { ...network(freshLegacy()), seed: 414 },
};
function guide(s: ShipState) {
  const i = newInput();
  i.cruise = true;
  for (let frame = 0; frame < 2800 && i.cruise; frame++) s.tick(i);
  expect(s.dockable, s.target.name + " " + s.distance).toBe(true);
  expect(s.hull).toBe(100);
  expect(s.shield).toBe(s.specs.shield);
}
for (const craft of allCraft)
  it(
    craft +
      " · boucle complète, fret assuré au tarif initial, retour par Umbra",
    () => {
      const s = enterSector({ ...bank, craft });
      const b = purchase(s, bank, 5)!.bank;
      expect(plot(s, b, 0)).toBe(true);
      expect(canJoin(s)).toBe(false);
      expect(jump(s)).toBe(false);
      for (const id of ["oris", "voile", "umbra", "khepri"]) {
        guide(s);
        expect(interact(s, b)).toBeUndefined();
        expect(jump(s)).toBe(true);
        expect(s.nav?.system).toBe(id);
        expect(jump(s)).toBe(false);
        const t = enterSector(b, structuredClone(sectorSave(s)));
        expect(t.nav).toEqual(s.nav);
        expect(t.target.name).toBe(s.target.name);
        expect(t.freight).toEqual(s.freight);
      }
      expect(plot(s, b, -1)).toBe(true);
      guide(s);
      expect(interact(s, b)!.bank.credits).toBe(585);
    },
  );
function visit(s: ShipState, b: Legacy, i: number) {
  expect(plot(s, b, i)).toBe(true);
  s.pos.copyFrom(s.target.pos);
  s.vel.setAll(0);
}
it("échange cellules, minerai et réputation sans doubler une livraison ni le stock", () => {
  const s = enterSector(bank);
  visit(s, bank, 2);
  let b = transact(s, bank, "take");
  expect(market(b, "khepri").stock).toBe(18);
  expect(plot(s, b, -1)).toBe(false);
  expect(transact(s, b, "take")).toBe(b);
  visit(s, b, 0);
  jump(s);
  visit(s, b, 2);
  b = transact(s, b, "deliver");
  expect(transact(s, b, "deliver")).toBe(b);
  expect(b.network).toMatchObject({ ore: 12, supply: 2, watch: 2 });
  b = transact(s, b, "upgrade");
  expect(b.credits).toBe(440);
  expect(transact(s, b, "upgrade")).toBe(b);
  b = transact(s, b, "take");
  expect(s.haul?.fee).toBe(120);
  expect(b.network!.ore).toBe(6);
  visit(s, b, 0);
  jump(s);
  visit(s, b, 3);
  b = transact(s, b, "deliver");
  expect(b.credits).toBe(560);
  expect(market(b, "nacre")).toMatchObject({ imports: 6, trust: 1 });
});
it("relevé, site variable et reconstruction du Spectre avec migration et montage unique", () => {
  const s = enterSector(bank);
  expect(hangar(bank)).not.toContain("spectre");
  expect(switchAtPort(s, bank, "spectre")).toBe(s);
  visit(s, bank, 0);
  jump(s);
  expect(plot(s, bank, 3)).toBe(false);
  visit(s, bank, 1);
  jump(s);
  visit(s, bank, 2);
  let b = transact(s, bank, "scan");
  visit(s, b, 0);
  jump(s);
  expect(targets(s.nav!, true)).toHaveLength(5);
  expect(cache(7).pos.equals(cache(8).pos)).toBe(false);
  expect(plot(s, b, 3)).toBe(true);
  guide(s);
  b = transact(s, b, "recover");
  expect(b.network?.plans).toBe(true);
  visit(s, b, 0);
  jump(s);
  visit(s, b, 2);
  b = transact(s, b, "restore");
  expect(hangar(b)).toHaveLength(7);
  const workshop = workshopOf(b);
  expect(validWorkshop(workshop)).toBe(true);
  expect(workshop.owned.twin).toBe(7);
  expect(workshopOf({ ...b, workshop })).toEqual(workshop);
  expect(install(b, "spectre", "impulse").credits).toBe(395);
});
it("sépare la physique d’Oris, les chocs, la brume et le temps de Mira", () => {
  const s = enterSector(bank);
  const b = command(s, { ...bank, deliveries: 1 });
  visit(s, b, 0);
  jump(s);
  expect(field(s.nav!).length).toBeGreaterThan(500);
  const body = s.debris[0];
  s.pos.copyFrom(body.pos);
  s.pos.z -= body.radius + 4.1;
  s.vel.z = 100;
  s.tick(newInput());
  expect(s.shield).toBeLessThan(100);
  s.pos.set(34, 9, -94);
  advance(s, 0);
  expect(s.pos.x).toBe(34);
  visit(s, b, 1);
  jump(s);
  s.pos.set(0, 0, 860);
  s.shield = 0;
  s.hit = 0;
  for (let i = 0; i < 60; i++) s.tick(newInput());
  expect(s.shield).toBeCloseTo(0.8);
});
it("bloque les changements de système en escorte", () => {
  const s = enterSector(bank);
  escort(s, { ...bank, deliveries: 1 });
  expect(plot(s, bank, 0)).toBe(false);
});
for (const layout of layouts)
  it("trois ailiers · " + layout + " · freinage, reprise et transit", () => {
    const s = enterSector(bank);
    organize(s, 3, layout);
    plot(s, bank, 0);
    const input = newInput();
    input.cruise = true;
    for (let i = 0; i < 2200; i++) {
      if (i === 210) input.keys.add("brake");
      if (i === 255) {
        input.keys.clear();
        input.cruise = true;
      }
      s.tick(input);
      for (const member of s.group!.members) {
        const p = V.FromArray(member.p);
        if (V.Distance(p, s.pos) < 19) throw Error("collision pilote");
      }
    }
    expect(jump(s)).toBe(true);
    const saved = sectorSave(s),
      copy = enterSector(bank, saved);
    expect(copy.group).toEqual(s.group);
    copy.tick(newInput());
    expect(saved.flight.group).toEqual(s.group);
  });
it("blocus, convoi suspendu, interception et sauf-conduit des Déliés", () => {
  for (const rebels of [0, 2]) {
    const s = enterSector(bank);
    const n = { ...bank.network!, watch: 2, elapsed: 90, rebels };
    expect(restricted(n)).toBe(true);
    expect(price(n)).toBeGreaterThan(price(bank.network!));
    visit(s, bank, 0);
    jump(s);
    visit(s, bank, 2);
    let b = transact(s, { ...bank, network: n }, "delegate");
    expect(options(s, b).some((o) => o.job === "delegate")).toBe(false);
    b.network!.convoy!.paused = true;
    b = simulate(b);
    expect(b.network!.convoy!.remaining).toBe(48);
    b.network!.convoy!.paused = false;
    for (let i = 0; i < 48; i++) b = simulate(b);
    expect(b.credits).toBe(rebels ? 560 : 500);
    expect(market(b, "nacre").imports).toBe(rebels ? 6 : 0);
    expect(b.network!.convoy).toBeUndefined();
  }
});
import {
  crossing,
  gateAxis,
  objective,
  technology,
  war,
} from "../src/flight/atlas";
it("ne saute en pilotage manuel qu’à la traversée du disque", () => {
  const s = enterSector(bank);
  visit(s, bank, 0);
  const p = objective(s.nav!),
    axis = gateAxis(p);
  s.vel.copyFrom(axis.scale(110));
  const before = s.pos.subtract(axis);
  s.pos.addInPlace(axis);
  expect(crossing(s, before)).toBe(true);
  expect(crossing(s, s.pos.add(axis))).toBe(false);
  s.pos.y += 83;
  before.y += 83;
  expect(crossing(s, before)).toBe(false);
});
it("sauve Tessa, négocie une trêve et rétablit l’accès après avoir aidé les Déliés", () => {
  const s = enterSector(bank);
  visit(s, bank, 1);
  jump(s);
  expect(s.nav?.reverse).toBe(true);
  visit(s, bank, 0);
  jump(s);
  visit(s, bank, 2);
  let b = transact(s, bank, "take");
  expect(s.haul?.kind).toBe("aid");
  visit(s, b, 1);
  jump(s);
  visit(s, b, 2);
  b = transact(
    s,
    {
      ...b,
      network: {
        ...b.network!,
        elapsed: 91,
        convoy: { remaining: 4, fee: 60, paused: false, intercepted: true },
      },
    },
    "deliver",
  );
  expect(b.network).toMatchObject({
    watch: -1,
    rebels: 2,
    convoy: { intercepted: false },
  });
  expect(technology(b).stealth).toBe(true);
  b = transact(s, b, "peace");
  expect(war(b.network!)).toBe("Trêve négociée");
  visit(s, b, 1);
  jump(s);
  visit(s, b, 2);
  b = transact(s, b, "take");
  visit(s, b, 0);
  jump(s);
  visit(s, b, 2);
  expect(options(s, b).some((o) => o.job === "take")).toBe(false);
  b = transact(s, b, "deliver");
  expect(b.network!.watch).toBe(1);
  expect(options(s, b).some((o) => o.job === "take")).toBe(true);
  expect(war({ ...b.network!, elapsed: 400, front: 3 })).toBe("Oris défendue");
});
it("accorde les technologies en navigation et laisse le trajet classique inchangé", () => {
  const b = {
    ...bank,
    network: { ...bank.network!, watch: 2 },
    economy: {
      khepri: { stock: 2, trust: 2, imports: 0 },
      nacre: { stock: 4, trust: 2, imports: 0 },
    },
  };
  const s = enterSector(b);
  s.shield = 0;
  s.tick(newInput());
  expect(s.shield).toBeCloseTo(4 / 60);
  visit(s, b, 0);
  jump(s);
  visit(s, b, 1);
  jump(s);
  plot(s, b, 2);
  expect(s.reach).toBe(180);
  s.pos.setAll(0);
  s.shield = 0;
  s.drive.cooling = 2;
  s.tick(newInput());
  expect(s.shield).toBeGreaterThan(4 / 60);
  expect(s.drive.cooling).toBeCloseTo(1.98, 5);
});
import {
  coverTessa,
  radioRange,
  tessaPosition,
  patrolPosition,
} from "../src/flight/atlas";
it("couverture en vol, sauvegarde et paiement unique pendant un blocus", () => {
  for (const craft of allCraft) {
    const base = {
      ...bank,
      craft,
      network: { ...bank.network!, watch: 2, elapsed: 90 },
    };
    let s = enterSector(base);
    plot(s, base, 0);
    guide(s);
    jump(s);
    plot(s, base, 2);
    guide(s);
    organize(s, 3, "Auto");
    let b = transact(s, base, "delegate");
    expect(b.network!.convoy?.intercepted).toBe(true);
    b = coverTessa(s, b);
    expect(b.network!.convoy?.cover).toBe(0);
    expect(coverTessa(s, b)).toBe(b);
    const input = newInput();
    input.cruise = true;
    for (let i = 0; i < 60 * 15; i++) {
      const before = Math.floor(s.time);
      s.tick(input, b.network);
      if (Math.floor(s.time) > before) b = simulate(b, s);
      if (i === 210) {
        s = enterSector(b, structuredClone(sectorSave(s)));
        b = structuredClone(b);
      }
    }
    expect(b.network!.convoy?.cover, craft).toBe(8);
    expect(b.network!.convoy?.intercepted).toBe(false);
    expect(b.network!.convoy?.fee).toBe(90);
    for (let i = 0; i < 55; i++) b = simulate(b, s);
    expect(b.credits).toBe(590);
    expect(market(b, "nacre").imports).toBe(6);
  }
});
it("une couverture interrompue, suspendue ou hors secteur ne valide pas le bonus", () => {
  const base = {
    ...bank,
    network: { ...bank.network!, watch: 2, elapsed: 90 },
  };
  const s = enterSector(base);
  visit(s, base, 0);
  jump(s);
  visit(s, base, 2);
  let b = transact(s, base, "delegate");
  s.pos.setAll(0);
  expect(coverTessa(s, b)).toBe(b);
  s.pos.copyFrom(tessaPosition(b.network!));
  b = coverTessa(s, b);
  b.network!.convoy!.paused = true;
  b = simulate(b, s);
  expect(b.network!.convoy!.cover).toBe(0);
  b.network!.convoy!.paused = false;
  b = simulate(b, s);
  expect(b.network!.convoy!.cover).toBe(1);
  visit(s, b, 0);
  jump(s);
  s.pos.copyFrom(tessaPosition(b.network!));
  expect(radioRange(s, b.network!)).toBe(Infinity);
  for (let i = 0; i < 48; i++) b = simulate(b, s);
  expect(b.credits).toBe(500);
});
it("les ailiers dégagent la trajectoire de Tessa et de la patrouille", () => {
  const s = enterSector(bank);
  visit(s, bank, 0);
  jump(s);
  const n = {
    ...bank.network!,
    elapsed: 91,
    convoy: { remaining: 37, fee: 60, paused: false, intercepted: true },
  };
  organize(s, 2, "V");
  const ships = [tessaPosition(n), patrolPosition(s.time)];
  for (const [i, w] of s.group!.members.entries()) w.p = ships[i].asArray();
  s.tick(newInput(), n);
  for (const [i, w] of s.group!.members.entries()) {
    expect(w.avoiding).toBe(true);
    expect(V.Distance(V.FromArray(w.p), ships[i])).toBeGreaterThan(18);
  }
});
import { wingTypes, cruiseLimit } from "../src/flight/formation";
it("réserve le quai à un ailier à la fois, reprend la file et décolle sans ordre supplémentaire", () => {
  let s = enterSector(bank);
  organize(s, 3, "File");
  s.group!.sync = true;
  const input = newInput();
  for (let i = 0; i < 660; i++) {
    const prev = s.group!.berth?.count ?? 0;
    s.tick(input);
    if (s.group!.berth!.count > prev + 1) throw Error("arrivée simultanée");
    if (i === 90) s = enterSector(bank, structuredClone(sectorSave(s)));
  }
  expect(s.group!.berth?.count).toBe(3);
  plot(s, bank, 0);
  input.cruise = true;
  s.tick(input);
  expect(s.group!.berth).toBeUndefined();
  guide(s);
  jump(s);
  plot(s, bank, 2);
  guide(s);
  expect(s.group!.sync).toBe(true);
  for (let i = 0; i < 720; i++) s.tick(newInput());
  expect(s.group!.berth?.count).toBe(3);
});
it("trois coques de vitesses différentes, demi-tour en poussée, freinage et vitesse liée", () => {
  const s = enterSector({ ...bank, craft: "sillage" });
  organize(s, 3, "V");
  expect(new Set(wingTypes.map((w) => w.speed)).size).toBe(3);
  expect(cruiseLimit(s.group!)).toBe(94);
  s.group!.sync = true;
  plot(s, bank, 1);
  const input = newInput();
  input.keys.add("forward");
  for (let i = 0; i < 2200; i++) {
    if (i === 150) {
      expect(s.speed).toBeCloseTo(94, 0);
      input.keys.add("boost");
      input.x = 1;
    }
    if (i === 230) {
      input.x = 0;
      input.keys.clear();
      input.keys.add("brake");
    }
    s.tick(input);
    const around = [s.pos];
    for (const w of s.group!.members) {
      const p = V.FromArray(w.p);
      if (around.some((q) => V.DistanceSquared(p, q) < 16 ** 2))
        throw Error("contact");
      around.push(p);
    }
  }
  expect(
    s.group!.members.every((w) => V.Distance(V.FromArray(w.p), s.pos) < 110),
  ).toBe(true);
});
