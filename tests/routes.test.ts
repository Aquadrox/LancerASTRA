import { it, expect } from "vitest";
import {
  courseIndex,
  jump,
  plot,
  route,
  sites,
  stars,
  signals,
  discoveries,
  resonanceEffects,
  surveyIndex,
  objective,
  type System,
} from "../src/flight/atlas";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { newInput } from "../src/flight/model";
import { layouts, organize } from "../src/flight/formation";
import { allCraft } from "../src/flight/fleet";
import { orders } from "../src/flight/escort";
import { escort } from "../src/flight/convoy";
import { sectorText, translate, translator } from "../src/ui/language";
const systems = Object.keys(stars) as System[];
const bank = { ...freshLegacy(), deliveries: 1 };
it("relie les 30 couples de systèmes, sans perdre le fret ou les ailiers à la reprise", () => {
  for (const from of systems)
    for (const to of systems) {
      if (from === to) continue;
      let s = enterSector(bank);
      s.nav = { system: from, index: 0, seed: 5 };
      s.haul = { kind: "ore", fee: 127 };
      organize(s, 3, "File");
      expect(plot(s, bank, courseIndex(from, to), to)).toBe(true);
      const path = route(from, to);
      for (const step of path.slice(1)) {
        const snap = structuredClone(sectorSave(s));
        s = enterSector(bank, snap);
        expect(s.nav?.destination).toBe(to);
        expect(objective(s.nav!).to).toBe(step);
        expect(jump(s)).toBe(false);
        s.pos.copyFrom(s.target.pos);
        expect(jump(s)).toBe(true);
        expect(s.nav?.system).toBe(step);
        expect(s.group?.members).toHaveLength(3);
        expect(s.haul).toEqual({ kind: "ore", fee: 127 });
      }
      expect(s.nav?.destination).toBeUndefined();
      expect(objective(s.nav!).action).toBeDefined();
      if (to === "khepri") expect(objective(s.nav!).action).toBe("forge");
      expect(s.nav?.system).toBe(to);
    }
});
it.each(allCraft)(
  "%s · guidage depuis les six points d’accueil vers chaque autre système",
  (craft) => {
    const failures: string[] = [];
    for (const origin of systems)
      for (const destination of systems) {
        if (origin === destination) continue;
        const s = enterSector({ ...bank, craft });
        s.nav = { system: origin, index: courseIndex(origin, origin), seed: 5 };
        s.pos.copyFrom(s.target.pos);
        s.pos.z += origin === "khepri" ? 68 : -68;
        plot(s, bank, courseIndex(origin, destination), destination);
        for (const id of route(origin, destination)) {
          expect(s.nav?.system).toBe(id);
          const input = newInput();
          input.cruise = true;
          let hit = false;
          for (let frame = 0; frame < 3600 && input.cruise; frame++) {
            s.tick(input);
            if (s.hit > 0) hit = true;
          }
          if (hit || !s.dockable || s.hull < 100 || s.shield < s.specs.shield) {
            failures.push(
              [
                origin,
                destination,
                id,
                s.target.name,
                Math.round(s.distance),
                s.hull,
                s.shield,
              ].join(" "),
            );
            break;
          }
          if (id !== destination) expect(jump(s)).toBe(true);
        }
      }
    expect(failures).toEqual([]);
  },
);
it("le pilotage manuel garde le contrôle à proximité de la mine", () => {
  const s = enterSector(bank);
  s.nav = { system: "oris", seed: 5, index: 1 };
  s.pos.copyFrom(sites.oris[2].pos);
  s.pos.z -= 68;
  const input = newInput();
  input.keys.add("forward");
  for (let i = 0; i < 15; i++) s.tick(input);
  expect(s.spin.length()).toBe(0);
  expect(s.vel.z).toBeGreaterThan(0);
  expect(s.vel.x).toBe(0);
});
it("un détour remplace le cap et une escorte interdit le changement de système", () => {
  const s = enterSector(bank);
  const index = courseIndex("khepri", "solis");
  expect(plot(s, bank, index, "solis")).toBe(true);
  expect(plot(s, bank, index, "oris")).toBe(false);
  expect(s.nav?.destination).toBe("solis");
  expect(plot(s, bank, surveyIndex)).toBe(true);
  expect(s.nav?.destination).toBeUndefined();
  expect(s.target.name).toBe(signals.khepri.name);
  expect(plot(s, bank, -1)).toBe(true);
  escort(s, bank);
  expect(s.courier?.escort).toBeDefined();
  expect(plot(s, bank, index, "solis")).toBe(false);
  expect(s.nav).toBeUndefined();
});
it("traduit les systèmes, alertes, ordres, primes et anomalies sans modifier les données", () => {
  const texts = [
    ...orders,
    ...layouts.filter((l) => l !== "Auto" && l !== "V"),
    ...systems.flatMap((id) => [
      stars[id].info,
      stars[id].landscape,
      signals[id].name,
      resonanceEffects[id],
      discoveries[id].story,
      ...sites[id].map((s) => s.name),
    ]),
  ];
  for (const text of texts) {
    expect(sectorText(text, translate), text).not.toBe(text);
    expect(sectorText(text, translator("fr"))).toBe(text);
  }
  expect(sectorText("Portail · Le Voile", translate)).toBe("Gate · The Veil");
  expect(sectorText("Vitesse liée · File", translate)).toBe(
    "Speed linked · Column",
  );
  expect(sectorText("Minerai pour Nacre · +127 CR", translate)).toBe(
    "Ore for Nacre · +127 CR",
  );
  expect(sectorText("Archive · Déphasage", translate)).toBe(
    "Archive · Phase shift",
  );
  expect(
    sectorText("Escorte réussie · +112 CR dont 30 de Sol", translate),
  ).toBe("Escort complete · +112 CR including 30 from Sol");
});
