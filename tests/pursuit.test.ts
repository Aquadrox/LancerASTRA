import { describe, expect, it } from "vitest";
import { bearing } from "../src/flight/aim";
import { newInput, step } from "../src/flight/model";
import { accuracy, passSeconds, PursuitSession } from "../src/flight/pursuit";

const frames = passSeconds / step;
describe("Exercice de poursuite", () => {
  it("attend le premier tir puis reproduit le même survol à chaque passage", () => {
    const s = new PursuitSession(),
      i = newInput();
    i.missile = true;
    for (let n = 0; n < 100; n++) s.tick(i);
    expect(s.trial.remaining).toBe(passSeconds);
    const first = s.ship.fight!.focus!.pos.clone();
    for (const pass of [0, 1, 2] as const) {
      s.restart(pass);
      const e = s.ship.fight!.focus!;
      expect(e.pos).toEqual(first);
      i.tap = true;
      for (let n = 0; n < 240; n++) s.tick(i);
      expect(bearing(s.ship, e).label).toBe("Arrière droite");
      expect(s.trial.score.manual).toBe(2);
      expect(s.ship.fight!.missiles).toBe(0);
      expect(e.hp).toBe(e.max);
      e.pos.copyFrom(s.ship.pos).subtractInPlace(s.ship.forward);
      expect(bearing(s.ship, e)).toMatchObject({
        degrees: 180,
        angle: Math.PI / 2,
        label: "Derrière",
      });
    }
  });
  it("classe les impacts au départ du tir et exclut les projectiles déjà en vol de la reprise", () => {
    const s = new PursuitSession(),
      i = newInput();
    i.tap = true;
    s.tick(i);
    expect(s.trial.score.manualHits).toBe(0);
    i.keys.add("assist");
    s.tick(i);
    i.keys.clear();
    for (let n = 0; n < 60; n++) s.tick(i);
    expect(s.trial.score).toMatchObject({
      manualHits: 2,
      pursuitHits: 0,
      handoff: true,
      recovered: false,
    });
    i.keys.add("assist");
    for (let n = 0; n < 60; n++) s.tick(i);
    i.tap = true;
    s.tick(i);
    i.keys.clear();
    for (let n = 0; n < 60; n++) s.tick(i);
    expect(s.trial.score).toMatchObject({ pursuitHits: 2, recovered: false });
  });
  it.each([false, true])(
    "permet de rattraper la cible derrière soi puis de toucher en manuel (direct %s)",
    (direct) => {
      const s = new PursuitSession(),
        i = newInput();
      i.direct = direct;
      i.tap = true;
      for (let n = 0; n < frames + 120; n++) {
        if (n === 240) i.keys.add("assist");
        if (n === 420) {
          i.keys.clear();
          i.fire = true;
        }
        s.tick(i);
      }
      expect(s.scores[0]).toMatchObject({
        recovered: true,
        followed: true,
        handoff: true,
        pursuit: 0,
      });
      expect(s.scores[0]!.manualHits).toBeGreaterThan(2);
    },
  );
  it("attend les derniers impacts sans créditer de reprise hors temps ni tirer davantage", () => {
    const s = new PursuitSession(),
      i = newInput();
    i.keys.add("assist");
    i.tap = true;
    for (let n = 0; n < frames; n++) {
      if (n === frames - 1) i.tap = true;
      s.tick(i);
    }
    expect(s.trial.closed).toBe(true);
    expect(s.finished).toBe(false);
    expect(s.trial.score.pursuitHits).toBe(2);
    i.keys.clear();
    i.fire = true;
    for (let n = 0; n < 120; n++) s.tick(i);
    expect(s.scores[0]).toMatchObject({
      pursuit: 4,
      pursuitHits: 4,
      manual: 0,
      handoff: false,
      recovered: false,
    });
    expect(accuracy(0, 0)).toBeUndefined();
    expect(accuracy(2, 3)).toBe(67);
  });
  it("conserve les passages précédents lors d’une reprise et les efface à la nouvelle série", () => {
    const s = new PursuitSession(),
      i = newInput();
    for (const pass of [0, 1, 2] as const) {
      s.restart(pass);
      i.tap = true;
      for (let n = 0; n < frames; n++) s.tick(i);
      expect(s.finished).toBe(true);
    }
    expect(Object.keys(s.scores)).toEqual(["0", "1", "2"]);
    s.restart(2);
    expect(Object.keys(s.scores)).toEqual(["0", "1"]);
    s.restart(0);
    expect(s.scores).toEqual({});
    expect(s.finished).toBe(false);
  });
});
