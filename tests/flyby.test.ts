import { expect, it } from "vitest";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { ShipState, newInput } from "../src/flight/model";
import { passVoice, audiblePasses } from "../src/flight/mix";
import {
  freshLegacy,
  depart,
  createRun,
  choose,
} from "../src/flight/expedition";
import { snapshot, enterCombat } from "../src/flight/checkpoint";
import { allCraft, craftOf } from "../src/flight/fleet";

it("situe un croisement même en roulis, sans suivre la cible ni la caméra", () => {
  const s = new ShipState(true),
    f = s.fight!,
    e = f.enemies[1];
  s.q = Q.RotationYawPitchRoll(0.7, -0.4, 1.5);
  for (const x of [-1, 1]) {
    const dir = new V(x, 0, 0).applyRotationQuaternion(s.q);
    e.pos = s.pos.add(dir.scale(60));
    e.vel = dir.scale(-200);
    const near = passVoice(s, e)!;
    expect(near.pan).toBeCloseTo(x * 0.75);
    f.selected = 1;
    expect(passVoice(s, e)).toEqual(near);
    e.vel.scaleInPlace(-1);
    const away = passVoice(s, e)!;
    expect(away.pan).toBeCloseTo(near.pan);
    expect(away.pitch).toBeLessThan(near.pitch);
    expect(away.cutoff).toBeLessThan(near.cutoff);
    expect(near.gain).toBe(away.gain);
    f.selected = 0;
  }
});

it("atténue la distance, ignore le vol parallèle et borne les passages rapides", () => {
  const s = new ShipState(true),
    e = s.fight!.enemies[0];
  s.vel.set(0, 0, 110);
  e.pos = s.pos.add(new V(0, 0, 65));
  e.vel.copyFrom(s.vel);
  expect(passVoice(s, e)).toBeUndefined();
  e.vel.z = 80;
  expect(passVoice(s, e)).toBeUndefined();
  e.vel.z = -1000;
  const close = passVoice(s, e)!;
  expect(close.pitch).toBeCloseTo(1.67);
  expect(close.gain).toBeLessThan(0.4);
  e.pos.z = s.pos.z + 150;
  expect(passVoice(s, e)!.gain).toBeLessThan(close.gain);
  e.pos.z = s.pos.z + 180;
  expect(passVoice(s, e)).toBeUndefined();
  e.pos.copyFrom(s.pos);
  expect(passVoice(s, e)).toMatchObject({ pan: 0, pitch: 1.28 });
});

it("limite les voix à deux, stabilise les égalités et exclut les combattants spéciaux", () => {
  const s = new ShipState(true),
    f = s.fight!,
    [a, b, c] = f.enemies;
  for (const e of f.enemies) {
    e.pos = s.pos.add(new V(80 + e.id, 0, 0));
    e.vel.set(-120, 0, 0);
  }
  const active = new Map([[c, true]]);
  const heard = () => audiblePasses(s, active).map((v) => v.enemy.id);
  expect(heard()).toEqual([2, 0]);
  c.pos.x += 42;
  expect(heard()).toEqual([0, 1]);
  b.elite = true;
  a.boss = true;
  expect(heard()).toEqual([2]);
  c.hp = 0;
  expect(heard()).toEqual([]);
});

it("recalcule les voix à la reprise sans enregistrer d’état audio", () => {
  const bank = freshLegacy(),
    run = depart(choose(createRun(36721), 0), 1);
  const s = enterCombat(run, bank);
  const e = s.fight!.enemies[1];
  e.pos = s.pos.add(new V(-65, 0, 20));
  e.vel.set(95, 0, 0);
  const before = structuredClone(snapshot(s));
  const voices = audiblePasses(s, new Map());
  expect(voices).toHaveLength(1);
  expect(snapshot(s)).toEqual(before);
  const next = enterCombat(run, bank, before);
  expect(audiblePasses(next, new Map())).toEqual(voices);
});

it("à Khepri, les huit coques croisent des chasseurs des deux côtés", () => {
  for (const craft of allCraft) {
    const s = new ShipState(true, craftOf(craft).drive, craft),
      input = newInput();
    s.throttle = s.specs.speed;
    const sides = new Set<number>();
    for (let i = 0; i < 240; i++) {
      s.tick(input);
      const voices = audiblePasses(s, new Map());
      for (const v of voices)
        if (v.gain > 0.045 && Math.abs(v.pan) > 0.45)
          sides.add(Math.sign(v.pan));
    }
    expect(sides, craft).toEqual(new Set([-1, 1]));
  }
});
