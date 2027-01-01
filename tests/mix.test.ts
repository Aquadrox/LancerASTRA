import { it, expect } from "vitest";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { ShipState, newInput } from "../src/flight/model";
import { snapshot, enterCombat } from "../src/flight/checkpoint";
import {
  depart,
  choose,
  createRun,
  freshLegacy,
} from "../src/flight/expedition";
import { allCraft } from "../src/flight/fleet";
import {
  beamPan,
  engineVoice,
  level,
  presets,
  routeSound,
} from "../src/flight/mix";

it("conserve une voie pour les alertes sans moteur ni armes et borne les niveaux", () => {
  expect(routeSound.boost).toBe("engine");
  expect(routeSound.hit).toBe("combat");
  expect(routeSound.button).toBe("ui");
  for (const effect of [
    "convoy",
    "shield",
    "damage",
    "discharge",
    "hot",
    "warning",
    "empty",
    "lock",
    "siphon",
  ] as const)
    expect(routeSound[effect]).toBe("alerts");
  expect([-1, 0, 45, 100, 219, NaN].map(level)).toEqual([0, 0, 0.45, 1, 1, 0]);
  expect(presets.Priorité.alerts).toBeGreaterThan(presets.Équilibré.alerts);
  expect(presets.Priorité.combat).toBeLessThan(presets.Équilibré.combat);
});
it("différencie les huit réacteurs, les gaz, la poussée et les voies rapides", () => {
  const pitches = new Set<number>();
  for (const craft of allCraft) {
    const idle = engineVoice(craft, 0, 0, false);
    const launch = engineVoice(craft, 0, 1, false);
    const boost = engineVoice(craft, 1, 0, true);
    expect(launch.cutoff).toBeGreaterThan(idle.cutoff);
    expect(boost.pitch).toBeGreaterThan(launch.pitch);
    expect(boost.gain).toBeLessThan(0.25);
    expect(engineVoice(craft, 4, 2, true)).toEqual(boost);
    pitches.add(launch.pitch);
  }
  expect(pitches.size).toBe(allCraft.length);
});
it("situe le tir dans le repère du pilote, indépendamment de la cible sélectionnée", () => {
  const s = new ShipState(true),
    f = s.fight!;
  s.q = Q.RotationYawPitchRoll(Math.PI / 2, 0.3, 0.4);
  f.lastPan = -1;
  for (const [x, y, z, angle] of [
    [1, 0, 0, 90],
    [-1, 0, 0, -90],
    [0, 0, 1, 0],
    [1, 0, -1, 135],
  ]) {
    const direction = new V(x, y, z).applyRotationQuaternion(s.q);
    f.incoming(s, 1, direction);
    expect(f.recentImpact?.angle).toBeCloseTo(angle);
    expect(f.recentImpact?.pan).toBeCloseTo(x / Math.hypot(x, y, z));
    expect(f.recentImpact?.hull).toBe(false);
    expect(f.lastPan).toBe(-1);
  }
  for (const y of [-1, 1]) {
    f.incoming(s, 1, new V(0, y, 0).applyRotationQuaternion(s.q));
    expect(f.recentImpact?.vertical).toBe(y);
  }
});
it("distingue le bouclier de la coque et n’invente pas de direction après une collision", () => {
  const s = new ShipState(true),
    f = s.fight!;
  s.damage(2);
  expect(f.recentImpact).toBeUndefined();
  s.shield = 10;
  f.incoming(s, 10, V.Right());
  expect(f.recentImpact?.hull).toBe(false);
  f.incoming(s, 8, V.Left());
  expect(f.recentImpact).toMatchObject({ pan: -1, hull: true });
  expect(s.hull).toBe(92);
});
it("restaure brièvement le dernier impact sans le rejouer et accepte une ancienne sauvegarde", () => {
  const bank = freshLegacy(),
    run = depart(choose(createRun(36721), 0), 1);
  const s = enterCombat(run, bank),
    f = s.fight!;
  f.shots.push({
    kind: "hostile",
    pos: s.pos.add(new V(6, 0, 0)),
    vel: new V(-200, 0, 0),
    damage: 8,
    life: 1,
  });
  s.tick(newInput());
  const data = structuredClone(snapshot(s));
  const t = enterCombat(run, bank, data);
  expect(t.fight?.recentImpact?.pan).toBe(1);
  t.tick(newInput());
  expect(t.fight?.impact?.at).not.toBe(t.fight?.time);
  for (let i = 0; i < 44; i++) t.tick(newInput());
  expect(t.fight?.recentImpact).toBeUndefined();
  delete data.combat.impact;
  expect(enterCombat(run, bank, data).fight?.recentImpact).toBeUndefined();
});

it("place le laser du côté de l’émetteur même si la cible change ou si la coque roule", () => {
  const ship = new ShipState(true),
    f = ship.fight!;
  f.beam = { source: 1, charge: 1.35, burn: 0.68, aim: ship.pos.asArray() };
  f.selected = 0;
  for (const [yaw, pitch, roll] of [
    [0, 0, 0],
    [0.5, 1, -1],
    [Math.PI, 0, Math.PI / 2],
  ]) {
    ship.q = Q.RotationYawPitchRoll(yaw, pitch, roll);
    for (const v of [
      V.Zero(),
      V.Left(),
      V.Right(),
      new V(3, 0, 4),
      new V(-3, 4, 0),
    ]) {
      f.enemies[1].pos = ship.pos.add(v.applyRotationQuaternion(ship.q));
      expect(beamPan(ship)).toBeCloseTo(
        Math.max(-0.75, Math.min(0.75, v.normalizeToNew().x)),
      );
    }
  }
  f.enemies.splice(1, 1);
  expect(beamPan(ship)).toBe(0);
});
