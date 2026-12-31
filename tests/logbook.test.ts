import { expect, it } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy, type Legacy } from "../src/flight/expedition";
import {
  jump,
  objective,
  plot,
  route,
  signals,
  stars,
  surveyIndex,
  transact,
  type System,
} from "../src/flight/atlas";
import {
  advanceSurvey,
  cargoGoal,
  goal,
  jobs,
  pinned,
  plotGoal,
  updateJob,
} from "../src/flight/missions";
import {
  briefs,
  chapters,
  houses,
  accept,
  abandon,
  book,
} from "../src/flight/pacts";
import {
  translate,
  translator,
  reputationText,
  requirementText,
  sectorText,
} from "../src/ui/language";
import english from "../src/ui/en.json";

const systems = Object.keys(stars) as System[];
it("les 30 parcours de découverte reprennent jusqu’au signal, avec la bonne orientation et sans détour par le quai", () => {
  const b = freshLegacy();
  for (const from of systems)
    for (const star of systems) {
      if (star === from) continue;
      let s = enterSector(b);
      s.nav = { system: from, index: 0, seed: 7 };
      s.haul = { kind: "ore", fee: 127 };
      expect(plotGoal(s, b, { star, index: surveyIndex, label: "" })).toBe(
        true,
      );
      for (const step of route(from, star).slice(1)) {
        s = enterSector(b, structuredClone(sectorSave(s)));
        expect(objective(s.nav!).to).toBe(step);
        s.pos.copyFrom(s.target.pos);
        expect(jump(s)).toBe(true);
        expect(
          s.forward.subtract(s.target.pos.subtract(s.pos).normalize()).length(),
        ).toBeLessThan(1e-5);
      }
      expect(s.target).toBe(signals[star]);
      expect(s.nav?.destination).toBeUndefined();
      expect(s.nav?.endpoint).toBeUndefined();
      expect(s.haul?.fee).toBe(127);
    }
});
it("enchaîne les six relevés et le retour à Khepri avec une seule prime", () => {
  let b = freshLegacy(),
    s = enterSector(b);
  const id = 6;
  b = updateJob(s, b, id, "accept");
  expect(plotGoal(s, b, pinned(b)!, id)).toBe(true);
  for (const star of [...jobs[id].readings, "khepri"]) {
    const target = pinned(b)!;
    expect(target.star).toBe(star);
    for (const step of route(s.nav!.system, target.star).slice(1)) {
      expect(objective(s.nav!).to).toBe(step);
      s.pos.copyFrom(s.target.pos);
      expect(jump(s, target)).toBe(true);
    }
    s = enterSector(b, structuredClone(sectorSave(s)));
    s.pos.copyFrom(s.target.pos);
    if (target.returning) break;
    expect(s.target).toBe(signals[target.star]);
    b = transact(s, b, "analyze");
    expect(advanceSurvey(s, b)).toBe(true);
  }
  expect(b.scans).toEqual(jobs[id].readings);
  expect(s.target.name).toBe("Station Khepri");
  const paid = updateJob(s, b, id, "claim");
  expect(paid.credits - b.credits).toBe(420);
  expect(updateJob(s, paid, id, "claim")).toBe(paid);
});
it("un détour remplace le trajet, une analyse libre ne détourne pas le pilote", () => {
  const s = enterSector(freshLegacy());
  let b = updateJob(s, freshLegacy(), 6, "accept");
  b = { ...b, scans: ["khepri"] };
  expect(plotGoal(s, b, pinned(b)!, 6)).toBe(true);
  expect(plot(s, b, surveyIndex)).toBe(true);
  expect(s.nav?.endpoint).toBeUndefined();
  expect(s.nav?.tracking).toBeUndefined();
  expect(advanceSurvey(s, b)).toBe(false);
  expect(pinned(b)?.star).toBe("lyr");
});
it("le fret local et le retour de mission ciblent chacun le bon quai à Khepri", () => {
  const b = freshLegacy();
  const s = enterSector(b);
  s.freight = { phase: "loaded", from: "khepri" };
  for (const g of [cargoGoal(s)!, goal({ ...b, scans: ["khepri"] }, jobs[0])]) {
    s.nav = { system: "solis", index: 0, seed: 7 };
    expect(plotGoal(s, b, g)).toBe(true);
    for (const step of ["lyr", "khepri"]) {
      s.pos.copyFrom(s.target.pos);
      expect(jump(s)).toBe(true);
      expect(s.nav!.system).toBe(step);
    }
    expect(s.target.name).toBe(
      g.returning ? "Station Khepri" : "Raffinerie de Nacre",
    );
  }
});
it("conserve le cap des anciens contrats n’enregistrant que le premier passage", () => {
  const s = enterSector(freshLegacy());
  s.nav = { system: "khepri", index: 4, seed: 7, mandate: 3 };
  const target = { star: "solis" as const, index: surveyIndex };
  for (const step of ["lyr", "solis"]) {
    s.pos.copyFrom(s.target.pos);
    expect(jump(s, target)).toBe(true);
    expect(s.nav!.system).toBe(step);
    expect(s.nav!.mandate).toBe(3);
  }
  expect(s.target).toBe(signals.solis);
});
it("traduit tous les embranchements, les missions, les décisions et les technologies", () => {
  const texts = new Set([
    ...jobs.flatMap((m) => [m.title, m.brief]),
    ...Object.values(houses).flat(),
  ]);
  for (let branch = 0; branch < 16; branch++) {
    const b: Legacy = {
      ...freshLegacy(),
      pacts: {
        serial: 4,
        history: [],
        story: chapters.slice(0, 4).map((id, i) => ({
          id,
          choice: ((branch >> i) & 1) as 0 | 1,
          decision: "",
          title: "",
          after: "",
          delta: "",
          pay: 0,
        })),
      },
    };
    for (const m of Object.values(briefs(b))) {
      for (const text of [
        m.title,
        m.story,
        m.kind,
        ...m.choices.flatMap((v) => [v.text, v.after]),
      ])
        texts.add(text);
    }
  }
  expect([...texts].filter((k) => !Object.hasOwn(english, k))).toEqual([]);
  for (const text of texts) expect(translator("fr")(text)).toBe(text);
});
it("relit les décisions et les conditions de réputation sans modifier la sauvegarde", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  const lost = abandon(s, accept(s, b, "masks"));
  const entry = book(lost).history[0],
    original = structuredClone(entry);
  expect(translate(entry.decision)).toBe("Contract cancelled");
  expect(reputationText(entry.delta, translate)).toBe("Unbound -1 → -1");
  expect(reputationText("Ligue +2 → 3 · Déliés 0 → -2", translate)).toBe(
    "League +2 → 3 · Unbound 0 → -2",
  );
  expect(
    requirementText(
      "Déliés · 2 requis. Livre les secours du Voile à Umbra.",
      translate,
    ),
  ).toBe(
    "Unbound · 2 required. Deliver relief supplies from the Veil to Umbra.",
  );
  expect(sectorText("Raffinerie de Nacre · 70 CR", translate)).toBe(
    "Nacre Refinery · 70 CR",
  );
  expect(entry).toEqual(original);
});

it("retour de fret local après un détour · règlement au bon quai, sans double paiement", () => {
  const b = freshLegacy();
  for (const from of ["khepri", "nacre"] as const) {
    const s = enterSector(b);
    s.freight = { phase: "loaded", from, detour: true };
    s.nav = { system: "umbra", index: 2, seed: 9 };
    const cargo = cargoGoal(s)!;
    expect(plotGoal(s, b, cargo)).toBe(true);
    s.pos.copyFrom(s.target.pos);
    expect(jump(s)).toBe(true);
    const dock = s.nav!.index;
    s.nav!.index = dock === 2 ? 3 : 2;
    s.pos.copyFrom(s.target.pos);
    expect(transact(s, b, "deliver")).toBe(b);
    s.nav!.index = dock;
    s.pos.copyFrom(s.target.pos);
    const delivered = transact(s, b, "deliver");
    expect(delivered.credits - b.credits).toBe(from === "khepri" ? 70 : 85);
    expect(s.freight?.phase).toBe("offer");
    expect(s.nav).toBeUndefined();
    expect(transact(s, delivered, "deliver")).toBe(delivered);
  }
});
it("la reprise du fret depuis le journal quitte une épave sans perdre le prix négocié", () => {
  const b = freshLegacy(),
    s = enterSector(b);
  s.freight = {
    phase: "trade",
    from: "khepri",
    detour: true,
    echo: "ambre",
    order: { paid: 75, units: 3, price: 41 },
  };
  expect(plotGoal(s, b, cargoGoal(s)!)).toBe(true);
  expect(s.target.name).toBe("Raffinerie de Nacre");
  expect(s.freight.order?.price).toBe(41);
});
