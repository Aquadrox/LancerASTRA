import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { enterSector } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { newInput } from "../src/flight/model";
import { localTraffic } from "../src/flight/traffic";
import {
  layouts,
  organize,
  changeSpacing,
  spacings,
} from "../src/flight/formation";

for (const slalom of [false, true])
  for (const count of [1, 3]) {
    let runs = 0,
      pilot = Infinity,
      wing = Infinity,
      traffic = Infinity,
      passed = 0,
      ready = 0,
      recovered = 0,
      motion = 0,
      steered = 0,
      playerTraffic = Infinity;
    for (const layout of layouts)
      for (const spacing of spacings)
        for (const phase of [0, 7, 18, 38])
          for (const dir of [-1, 1]) {
            const s = enterSector(freshLegacy());
            s.freight = { phase: "free", from: dir === 1 ? "khepri" : "nacre" };
            s.time = phase;
            s.pos.set(0, slalom ? 13 : 0, 888 - dir * 640);
            s.q.copyFrom(Q.RotationYawPitchRoll(dir === 1 ? 0 : Math.PI, 0, 0));
            s.throttle = 88;
            s.vel.z = dir * 88;
            organize(s, count, layout);
            changeSpacing(s, spacing);
            const input = newInput();
            const seen = new Set<number>();
            for (let tick = 0; tick < 14 * 60; tick++) {
              if (slalom) {
                input.x = 0.6 * Math.cos((tick * Math.PI) / 84);
                if (tick === 210 || tick === 490) changeSpacing(s);
              }
              const before = s.group!.members.map((w) => V.FromArray(w.p));
              s.tick(input);
              const cars = localTraffic(s);
              for (const [i, { pos }] of cars.entries()) {
                playerTraffic = Math.min(playerTraffic, V.Distance(s.pos, pos));
                if (Math.abs(pos.z - s.pos.z) < 3) seen.add(i);
              }
              const allies: V[] = [];
              for (const [i, w] of s.group!.members.entries()) {
                const p = V.FromArray(w.p);
                if (w.avoiding) steered++;
                motion = Math.max(motion, V.Distance(p, before[i]));
                pilot = Math.min(pilot, V.Distance(p, s.pos));
                for (const a of allies) wing = Math.min(wing, V.Distance(p, a));
                for (const { pos } of cars)
                  traffic = Math.min(traffic, V.Distance(p, pos));
                allies.push(p);
              }
            }
            passed += seen.size;
            input.x = 0;
            input.keys.add("brake");
            for (let tick = 0; tick < 300; tick++) s.tick(input);
            const settled = () => s.group!.members.every((w) => w.ready);
            if (settled()) ready++;
            for (let tick = 0; tick < 420 && !settled(); tick++) s.tick(input);
            if (settled()) recovered++;
            runs++;
          }
    console.log({
      slalom,
      count,
      runs,
      passed,
      steered,
      ready,
      recovered,
      pilot,
      wing: count > 1 ? wing : null,
      traffic,
      playerTraffic,
      motion,
    });
  }
