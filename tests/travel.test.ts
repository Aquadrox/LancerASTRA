import {
  type TravelPhase,
  travelCue,
  travelPhase,
  travelCountdown,
  travelVoice,
} from "../src/flight/travel";
import { routeSound } from "../src/flight/mix";
import { it, expect } from "vitest";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import {
  newInput,
  ShipState,
  step,
  travelFrames,
  travelSpeed,
} from "../src/flight/model";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import {
  crossing,
  route,
  sites,
  stars,
  gateAxis,
  objective,
  network,
  plot,
  jump,
  discoverPassage,
  hiddenGate,
  targets,
  type System,
} from "../src/flight/atlas";
import { station, docks, stock, jobs } from "../src/flight/missions";
import {
  requestBerth,
  berthPose,
  berthSeconds,
  lockBerth,
} from "../src/flight/berth";

it("charge dix secondes, bloque le cap et coupe au freinage ou à la reprise", () => {
  const b = freshLegacy(),
    s = enterSector(b),
    i = newInput();
  s.pos.set(8500, 9000, 0);
  i.travel = { manual: true, frames: 0 };
  for (let f = 1; f < travelFrames; f++) s.tick(i);
  expect(s.speed).toBe(0);
  expect(travelFrames * step).toBe(10);
  s.tick(i);
  expect(s.speed).toBe(travelSpeed);
  const heading = s.forward,
    position = s.pos.clone();
  i.x = 1;
  i.y = -1;
  i.keys.add("left");
  i.keys.add("rollR");
  for (let f = 0; f < 60; f++) s.tick(i);
  expect(s.forward.equalsWithEpsilon(heading)).toBe(true);
  expect(s.pos.subtract(position).z).toBeCloseTo(travelSpeed);
  expect(s.pos.x).toBe(position.x);
  expect(s.fov).toBeLessThan(1.5);
  const restored = enterSector(b, structuredClone(sectorSave(s)));
  expect(restored.speed).toBeCloseTo(s.specs.speed);
  i.keys.add("brake");
  s.tick(i);
  expect(i.travel).toBeUndefined();
  expect(s.speed).toBeLessThan(200);
});
it("un rocher bloque la mise à feu depuis l’arrêt", () => {
  const s = enterSector(freshLegacy()),
    i = newInput();
  Object.defineProperty(s, "bodies", {
    value: [{ pos: new V(0, 0, 24), radius: 8 }],
  });
  i.travel = { manual: true, frames: travelFrames - 1 };
  s.tick(i);
  expect(i.travel).toBeUndefined();
  expect(s.speed).toBe(0);
  expect(s.hit).toBe(0);
});
it("traverse un portail sans visée, dans les deux sens, sans téléporter une trajectoire tangente", () => {
  for (const sign of [-1, 1]) {
    const s = enterSector(freshLegacy()),
      gate = sites.khepri[0],
      axis = gateAxis(gate).scale(sign);
    s.vel.copyFrom(axis.scale(travelSpeed));
    const offset = V.Cross(axis, V.Up()).normalize().scale(82);
    s.pos.copyFrom(gate.pos.add(axis.scale(18)).add(offset));
    expect(crossing(s, gate.pos.subtract(axis.scale(18)).add(offset))).toBe(
      false,
    );
    expect(s.nav).toBeUndefined();
    s.pos.subtractInPlace(offset);
    expect(crossing(s, gate.pos.subtract(axis.scale(18)), 175)).toBe(true);
    expect(jump(s)).toBe(true);
    expect(s.nav?.system).toBe("oris");
    expect(s.nav?.seed).toBe(175);
    expect(s.speed).toBeLessThan(200);
    expect(jump(s)).toBe(false);
  }
});
it.each(["voile", "solis"] as const)(
  "passage secret depuis %s, découverte durable et accès réciproque",
  (system) => {
    const b = freshLegacy(),
      s = enterSector(b);
    b.network = network(b);
    const gate = hiddenGate(system)!,
      dest = gate.to!,
      index = sites[system].indexOf(gate);
    s.nav = { system, index: 2, seed: 1 };
    expect(route(system, dest)).toHaveLength(5);
    expect(plot(s, b, index)).toBe(false);
    expect(targets(s.nav, false).some((x) => x.site.worm)).toBe(false);
    s.pos.copyFrom(gate.pos).z += 901;
    expect(discoverPassage(s, b)).toBe(b);
    s.pos.z -= 2;
    const found = structuredClone(discoverPassage(s, b));
    expect(found.network?.passage).toBe(true);
    expect(route(system, dest, found.network?.passage)).toEqual([system, dest]);
    expect(plot(s, found, index, dest)).toBe(true);
    const saved = sectorSave(s);
    expect(objective(enterSector(b, saved).nav!).worm).toBe(false);
    const restored = enterSector(found, saved);
    restored.pos.copyFrom(gate.pos);
    expect(jump(restored)).toBe(true);
    expect(restored.nav?.system).toBe(dest);
    expect(
      targets(restored.nav!, false, found.network?.passage).some(
        (x) => x.site.to === system && x.site.worm,
      ),
    ).toBe(true);
  },
);
it("au moins deux stations par système, treize quais utilisables, ancrage et reprise", () => {
  expect(Object.keys(docks)).toHaveLength(13);
  for (const star of Object.keys(stars) as System[]) {
    const ports = Object.entries(docks).filter(
      ([, [system]]) => system === star,
    );
    expect(ports.length).toBeGreaterThanOrEqual(2);
    const points = sites[star].map((site) => site.pos);
    expect(
      Math.max(...points.flatMap((p) => points.map((q) => V.Distance(p, q)))),
    ).toBeGreaterThan(15000);
    for (const [port, [system, index]] of ports) {
      const b = freshLegacy(),
        s = enterSector(b);
      s.nav = { system, index, seed: 1 };
      s.pos.copyFrom(s.target.pos).x += 78;
      expect(requestBerth(s)).toBe(true);
      expect(jobs.filter((j) => j.port === port)).toHaveLength(2);
      expect(stock[station(s)!].length).toBeGreaterThan(0);
      const pose = berthPose(s, berthSeconds);
      if (pose.axis) expect(pose.axis.equals(V.Right())).toBe(true);
      expect(sectorSave(s).flight.moored).toBeFalsy();
      lockBerth(s);
      const resumed = enterSector(b, structuredClone(sectorSave(s)));
      expect(resumed.moored).toBe(true);
      expect(station(resumed)).toBe(port);
      if (pose.axis) {
        expect(resumed.distance).toBeCloseTo(72);
        expect(V.Dot(resumed.forward, pose.axis)).toBeCloseTo(1);
      }
    }
  }
});
it("les chasseurs se rapprochent, rompent leur passe et reprennent le feu", () => {
  const s = new ShipState(true),
    i = newInput(),
    e = s.fight!.enemies[0];
  s.fight!.enemies = [e];
  let closest = Infinity,
    after = 0,
    shots = 0;
  for (let f = 0; f < 455; f++) {
    const clock = e.shot;
    s.tick(i);
    if (e.shot > clock) shots++;
    const distance = V.Distance(e.pos, s.pos);
    closest = Math.min(closest, distance);
    if (f > 320) after = Math.max(after, distance);
  }
  expect(closest).toBeLessThan(125);
  expect(after).toBeGreaterThan(200);
  expect(shots).toBeGreaterThanOrEqual(3);
});

it.each([
  ["khepri", "oris", "anvil"],
  ["oris", "khepri", "forge"],
] as const)("changement de cap après %s → %s vers %s", (system, dest, port) => {
  const b = freshLegacy();
  b.network = { ...network(b), seed: 81 };
  const s = enterSector(b);
  s.nav = {
    system,
    index: sites[system].findIndex((site) => site.to === dest),
    seed: b.network.seed,
  };
  s.pos.copyFrom(s.target.pos);
  expect(jump(s)).toBe(true);
  expect(
    plot(
      s,
      b,
      sites[dest].findIndex((site) => site.action === port),
    ),
  ).toBe(true);
  const input = newInput();
  input.cruise = true;
  for (let frame = 0; frame < 2400 && input.cruise; frame++) s.tick(input);
  expect(s.guidanceStop).toBeUndefined();
  expect(s.collisionAt).toBeUndefined();
  expect(requestBerth(s)).toBe(true);
});

it("ne signale le verrouillage qu’au départ réel et la sortie une seule fois", () => {
  const s = enterSector(freshLegacy()),
    i = newInput();
  s.pos.set(8500, 9000, 0);
  i.travel = { manual: true, frames: 0 };
  let phase: TravelPhase = travelPhase(i.travel),
    last = travelVoice(i.travel);
  const cues = [];
  for (let n = 0; n < travelFrames + 18; n++) {
    s.tick(i);
    const next = travelPhase(i.travel);
    const cue = travelCue(phase, next);
    if (cue) cues.push(cue);
    const voice = travelVoice(i.travel!);
    if (n < travelFrames - 1) {
      expect(cues).toHaveLength(0);
      expect(voice.pitch).toBeGreaterThan(last.pitch);
      expect(voice.cutoff).toBeGreaterThan(last.cutoff);
      expect(voice.gain).toBeGreaterThan(last.gain);
      expect(+travelCountdown(i.travel!.frames)).toBeGreaterThan(0);
    } else if (cue) {
      expect(s.speed).toBe(travelSpeed);
      expect(voice.pitch).toBeLessThan(last.pitch);
    }
    last = voice;
    phase = next;
  }
  expect(cues).toEqual(["ignition"]);
  s.cancelTravel(i);
  expect(travelCue(phase, travelPhase(i.travel))).toBe("decelerate");
  expect(s.speed).toBeCloseTo(s.specs.speed);
  s.tick(i);
  expect(travelCue("idle", travelPhase(i.travel))).toBeUndefined();
});

it("à pleine charge le guidage attend encore l’axe et peut être interrompu", () => {
  const s = enterSector(freshLegacy()),
    i = newInput();
  s.pos.set(8500, 9000, 0);
  s.nav = { seed: 81, system: "khepri", index: 0 };
  i.cruise = true;
  i.travel = {
    manual: false,
    frames: travelFrames - 1,
    target: s.target.pos.clone(),
  };
  s.tick(i);
  expect(travelPhase(i.travel)).toBe("aligning");
  expect(travelCue("charging", travelPhase(i.travel))).toBeUndefined();
  expect(travelCue("aligning", "locked")).toBe("ignition");
  i.keys.add("brake");
  s.tick(i);
  expect(travelCue("aligning", travelPhase(i.travel))).toBe("cancelCharge");
  expect(s.speed).toBeLessThan(travelSpeed);
});

it("la coupure d’une charge ne ralentit pas le vol normal et ne survit pas à la reprise", () => {
  const s = enterSector(freshLegacy()),
    i = newInput();
  s.vel.set(0, 0, 52);
  i.travel = { manual: true, frames: 595 };
  s.cancelTravel(i);
  expect(i.travel).toBeUndefined();
  expect(s.speed).toBe(52);
  expect(travelCue("charging", "idle")).toBe("cancelCharge");
  expect(travelCountdown(0)).toBe("10.0");
  expect(travelCountdown(599)).toBe("0.1");
  const save = structuredClone(sectorSave(s));
  expect(save.flight).not.toHaveProperty("travel");
  expect(enterSector(freshLegacy(), save).speed).toBe(52);
});

it("le moteur, sa coupure et les deux sauts respectent le même curseur", () => {
  for (const cue of [
    "ignition",
    "decelerate",
    "cancelCharge",
    "portal",
    "wormhole",
  ] as const)
    expect(routeSound[cue]).toBe("engine");
  expect(routeSound.warning).toBe("alerts");
});
