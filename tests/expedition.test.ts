import { it, expect } from "vitest";
import {
  createRun,
  offers,
  choose,
  destinations,
  depart,
  build,
  freshLegacy,
  buy,
  settle,
  tiers,
  type Run,
} from "../src/flight/expedition";
import { snapshot, finishSector, enterCombat } from "../src/flight/checkpoint";
import { newInput } from "../src/flight/model";

it("reproduit les routes et propose trois modules compatibles parmi six raretés", () => {
  const seen = new Set<number>();
  for (let seed = 1; seed <= 120; seed++) {
    let run = createRun(seed);
    for (let n = 0; n < 5; n++) {
      const choices = offers(run);
      expect(offers(structuredClone(run))).toEqual(choices);
      expect(new Set(choices.map((c) => c.id)).size).toBe(3);
      for (const c of choices) {
        expect(run.cards.some((card) => card.id === c.id)).toBe(false);
        seen.add(c.tier);
      }
      const map = choose(run, 0);
      expect(destinations(map)).toEqual(destinations(choose(run, 1)));
      expect(destinations(map)).toHaveLength(n === 4 ? 1 : 2);
      run = { ...depart(map, n === 4 ? 0 : 1), phase: "choice" };
    }
  }
  expect(seen).toEqual(new Set(tiers.map((_, i) => i)));
  expect(destinations(createRun(1))).not.toEqual(destinations(createRun(2)));
});
it("cumule les quatre synergies avec les rangs achetés sans modifier le moteur standard", () => {
  const empty = freshLegacy();
  expect(buy(empty, 1)).toBe(empty);
  const bank = buy({ ...empty, credits: 150 }, 2);
  expect(bank.credits).toBe(50);
  const mods = build(
    Array.from({ length: 8 }, (_, id) => ({ id, tier: 0 })),
    bank,
  );
  expect(mods.drive.cooldownSeconds).toBeCloseTo(1.3);
  expect(mods.drive.capacity).toBeGreaterThan(100);
  expect(mods.chain).toBe(true);
  expect(mods.extra).toBe(2);
  expect(mods.leech).toBe(6);
  expect(build([], empty).drive.cooldownSeconds).toBe(3);
});
it("reprend le vol, le verrouillage, les missiles et le moteur au même instant", () => {
  const run = depart(choose(createRun(123), 0), 1),
    bank = freshLegacy();
  const s = enterCombat(run, bank);
  const input = newInput();
  input.keys.add("assist");
  for (let i = 0; i < 80; i++) s.tick(input);
  input.missile = true;
  s.tick(input);
  expect(s.fight!.shots.some((p) => !!p.seek)).toBe(true);
  s.drive.tick(true, true, 6);
  const saved = structuredClone(snapshot(s));
  const restored = enterCombat(run, bank, saved);
  expect(snapshot(restored)).toEqual(saved);
  for (let i = 0; i < 190; i++) {
    s.tick(input);
    restored.tick(input);
  }
  expect(snapshot(restored)).toEqual(snapshot(s));
});
it("perd le secteur en cours et conserve l’héritage et 20 % du butin précédent", () => {
  const bank = buy({ ...freshLegacy(), credits: 345 }, 0);
  const run = { ...depart(choose(createRun(246), 0), 1), cargo: 165 };
  const s = enterCombat(run, bank);
  for (let n = 0; n < 6000 && s.hull; n++) s.tick(newInput());
  expect(s.hull).toBe(0);
  const result = settle(finishSector(run, s, true), bank, true);
  expect(result.bank).toEqual({ ...bank, credits: 278 });
  expect(result.report.income).toBe(33);
  expect(createRun(246).cards).toEqual([]);
});
it("permet d’atteindre le Gardien et de rentrer avec tout le butin", () => {
  let run: Run = createRun(36721);
  const bank = freshLegacy();
  for (let level = 0; level < 5; level++) {
    const priorities = [0, 1, 7, 4, 3, 6, 2, 5];
    const options = offers(run);
    const best = priorities.find((id) => options.some((c) => c.id === id));
    run = depart(
      choose(
        run,
        options.findIndex((c) => c.id === best),
      ),
      0,
    );
    const s = enterCombat(run, bank);
    const input = newInput();
    input.keys.add("assist");
    input.fire = true;
    let status = "flight";
    for (let i = 0; i < 5400 && status === "flight"; i++) {
      input.missile = s.fight!.lock === 1 && s.fight!.reload === 0;
      status = s.tick(input);
    }
    expect(status, "secteur " + level).toBe("success");
    run = finishSector(run, s, false);
  }
  expect(run.cargo).toBe(1250);
  expect(settle(run, bank, false).bank).toEqual({
    ...bank,
    archives: run.recoveredSkills,
    credits: 1250,
    extracts: 1,
    wins: 1,
  });
});
