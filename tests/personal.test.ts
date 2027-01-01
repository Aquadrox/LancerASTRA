import { expect, it } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { personal, resumeLocal, stories } from "../src/flight/personal";
import { freshLegacy, createRun } from "../src/flight/expedition";
import { contacts } from "../src/flight/crew";
import { escort, command } from "../src/flight/convoy";
import { dispatch } from "../src/flight/rescue";
import { interact, ports, units } from "../src/flight/freight";
import { echoes } from "../src/flight/echo";
import { plot, jump, transact } from "../src/flight/atlas";
import { plotGoal } from "../src/flight/missions";
import { translate } from "../src/ui/language";

it("distingue un premier vol, le recrutement et les cinq missions terminées sans modifier une ancienne sauvegarde", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  const before = structuredClone([sectorSave(s), b]);
  expect(Object.keys(stories).sort()).toEqual([...contacts].sort());
  for (const id of contacts) {
    const t = personal(s, b, id);
    expect(translate(t.hint)).not.toBe(t.hint);
    expect(translate(t.title)).toContain(" · ");
  }
  expect(personal(s, b, "yuna")).toMatchObject({
    state: "Prérequis",
    shortcut: "market",
  });
  expect(personal(s, b, "sol").hint).toContain("Mira");
  expect(personal(s, b, "lio").shortcut).toBeUndefined();
  expect(resumeLocal(s, b, true)).toBe(false);
  expect([sectorSave(s), b]).toEqual(before);
  const done = {
    ...b,
    paxPaid: 1,
    relayDelivered: true,
    survey: "crédits",
    pilotRescued: true,
    laneMapped: true,
  } as const;
  for (const id of contacts) {
    const t = personal(s, done, id);
    expect(t.state).toBe("Mission terminée");
    expect(t.shortcut ?? t.prize).toBeUndefined();
  }
  expect(personal(s, done, "lio").hint).toContain("vendu");
});

it("reprend les mesures de Yuna et le lot acheté après un détour sans engager la voie ni payer deux fois", () => {
  const b = { ...freshLegacy(), deliveries: 1 },
    s = enterSector(b);
  s.freight = {
    from: "khepri",
    phase: "trade",
    order: { units: 3, price: 20, paid: 30 },
    scans: 1,
    synced: 1,
    discovered: true,
  };
  s.pos.z = 455;
  expect(resumeLocal(s, b, true)).toBe(true);
  plot(s, b, 2);
  const r = enterSector(b, structuredClone(sectorSave(s)));
  expect(personal(r, b, "yuna")).toMatchObject({
    state: "En cours",
    progress: [1, 3],
    prize: "+100 CR",
    shortcut: "lane",
  });
  expect(resumeLocal(r, b, false)).toBe(true);
  expect(r.nav).toBeUndefined();
  expect(r.freight).toMatchObject({
    scans: 1,
    synced: 1,
    detour: false,
    order: { units: 3, price: 20, paid: 30 },
  });
  expect(r.freight?.lane).toBeFalsy();
  expect(personal(r, b, "yuna").commands?.[0][0]).toBe("wing");
  r.pos.z = 1000;
  expect(personal(r, b, "yuna").hint).toContain("manqué");
  r.freight!.scans = 3;
  r.pos.copyFrom(ports.nacre.pos);
  expect(personal(r, b, "yuna").commands?.[0]).toEqual([
    "dock",
    "Vendre le lot",
  ]);
  const settled = interact(r, b)!;
  expect(settled.calibrated).toBe(100);
  expect(personal(r, settled.bank, "yuna").state).toBe("Mission terminée");
  expect(b.credits).toBe(0);
});

it("suit les deux balises de Lio à travers une suspension et laisse le choix des archives", () => {
  const b = { ...freshLegacy(), aurore: true },
    s = enterSector(b);
  interact(s, b);
  expect(resumeLocal(s, b, true)).toBe(true);
  s.pos.copyFrom(echoes.ambre.pos);
  const first = interact(s, b)!.bank;
  plot(s, first, 0);
  const r = enterSector(first, structuredClone(sectorSave(s)));
  expect(personal(r, first, "lio")).toMatchObject({
    place: echoes.azur.name,
    state: "En cours",
    progress: [1, 2],
    shortcut: "signal",
  });
  expect(resumeLocal(r, first, true)).toBe(true);
  expect(r.target.name).toBe(echoes.azur.name);
  r.pos.copyFrom(echoes.azur.pos);
  const both = interact(r, first)!.bank;
  expect(personal(r, both, "lio")).toMatchObject({
    progress: [2, 2],
    commands: [
      ["dock", "Confier à Lio"],
      ["weapon", "Vendre", 90],
    ],
  });
  expect(both.survey).toBe("localisée");
  expect(units(r.freight!)).toBe(8);
  expect(both.credits).toBe(0);
});

it("trace le retour depuis Oris puis rend l’accès au marché de Mira sans lancer l’escorte", () => {
  const b = { ...freshLegacy(), mira: "nacre" as const, deliveries: 1 };
  const s = enterSector(b);
  s.nav = { system: "oris", seed: 1, index: 2 };
  const target = personal(s, b, "sol").goal!;
  expect(target.label).toBe(ports.nacre.name);
  expect(resumeLocal(s, b, false)).toBe(false);
  expect(plotGoal(s, b, target)).toBe(true);
  s.pos.copyFrom(s.target.pos);
  expect(jump(s)).toBe(true);
  s.pos.copyFrom(ports.nacre.pos);
  s.vel.setAll(0);
  expect(personal(s, b, "sol").shortcut).toBe("dock");
  const docked = transact(s, b, "dock");
  expect(personal(s, docked, "sol").shortcut).toBe("market");
  expect(s.courier).toBeUndefined();
  const sent = command(s, docked);
  expect(personal(s, sent, "sol").state).toBe("Prérequis");
});

it("suit un SOS de Sol sans envoyer Iris et respecte les escortes sans capsule", () => {
  const b = { ...freshLegacy(), deliveries: 1 },
    s = enterSector(b);
  const signed = escort(s, b);
  const c = s.courier!,
    r = c.escort!;
  expect(personal(s, signed, "sol").state).toBe("En cours");
  c.elapsed = 15.6;
  r.rescue!.phase = "appel";
  expect(personal(s, signed, "sol")).toMatchObject({
    seconds: 5,
    commands: [["ability", "Envoyer Iris"]],
  });
  expect(r.rescue?.phase).toBe("appel");
  expect(resumeLocal(s, signed, false)).toBe(false);
  dispatch(c);
  expect(personal(s, signed, "sol").hint).toContain("transfert");
  r.rescue!.phase = "à bord";
  expect(personal(s, signed, "sol").hint).toContain("à bord");
  r.rescue = undefined;
  expect(personal(s, signed, "sol").state).toBe("Prérequis");
});

it("préserve le fret interstellaire et les contrats scellés", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  plot(s, b, 2);
  const next = transact(s, b, "take");
  for (const haul of [
    s.haul!,
    { kind: "sealed", fee: 0, trace: 0, quiet: false } as const,
  ]) {
    s.haul = haul;
    for (const id of ["yuna", "sol", "lio"] as const)
      expect(personal(s, next, id).shortcut).toBeUndefined();
    expect(resumeLocal(s, next, false)).toBe(false);
    expect(s.haul).toBe(haul);
    expect(s.nav?.index).toBe(2);
  }
});

it("reflète le journal de Noor et le colis de Pax encore à extraire dans une expédition suspendue", () => {
  const b = { ...freshLegacy(), extracts: 1 },
    s = enterSector(b);
  const run = createRun(36721);
  expect(
    personal(s, b, "noor", { ...run, crew: "noor", relayLog: true }),
  ).toMatchObject({ state: "En cours", prize: "Horizon M" });
  expect(
    personal(s, b, "pax", { ...run, crew: "pax", parcel: 2 }),
  ).toMatchObject({ state: "En cours", prize: "180 CR" });
  expect(
    personal(s, b, "pax", { ...run, crew: "pax", parcel: "saisi" }).prize,
  ).toBeUndefined();
});
