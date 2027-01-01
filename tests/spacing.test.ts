import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { expect, it } from "vitest";
import { enterSector, sectorSave } from "../src/flight/checkpoint";
import { freshLegacy } from "../src/flight/expedition";
import { newInput } from "../src/flight/model";
import { localTraffic } from "../src/flight/traffic";
import {
  changeSpacing,
  fixedSpacing,
  layouts,
  organize,
  spacings,
  toggleRally,
  wingDistance,
  type Layout,
} from "../src/flight/formation";
import { jump } from "../src/flight/atlas";
import { escort } from "../src/flight/convoy";
import { data } from "./wingArrival";

const bank = freshLegacy();
function group(layout: Layout, z = 335) {
  const s = enterSector(bank);
  s.freight = { phase: "free", from: "khepri" };
  s.pos.z = z;
  organize(s, 3, layout);
  return s;
}
it.each(layouts)(
  "modifie progressivement la distance en %s sans changer d’ordre",
  (layout) => {
    const s = group(layout),
      g = s.group!,
      input = newInput();
    g.sync = true;
    const positions = structuredClone(g.members);
    const distance = () => wingDistance(s, g.members[0]);
    const original = distance();
    expect(changeSpacing(s)).toBe(true);
    expect(g.members).toEqual(positions);
    expect(g.spacing).toBe("Serré");
    for (let i = 0; i < 150; i++) s.tick(input);
    expect(distance()).toBeCloseTo(original * 0.78, 0);
    changeSpacing(s);
    expect(g.spacing).toBe("Large");
    for (let i = 0; i < 150; i++) s.tick(input);
    expect(distance()).toBeCloseTo(original * 1.55, 0);
    expect(g).toMatchObject({ layout, order: "Protéger", sync: true });
    expect(changeSpacing(s)).toBe(true);
    expect(g.spacing).toBe("Standard");
  },
);
it("conserve le choix au rappel, au saut, après changement d’effectif et à la reprise", () => {
  const s = enterSector(data.legacy, data.sector);
  expect(s.group?.spacing).toBeUndefined();
  expect(changeSpacing(s, "Large")).toBe(true);
  expect(fixedSpacing(s, false)).toBe(true);
  expect(jump(s)).toBe(true);
  expect(s.group?.spacing).toBe("Large");
  expect(fixedSpacing(s, false)).toBe(true);
  expect(s.group!.members.every((w) => wingDistance(s, w) < 55)).toBe(true);
  organize(s, 2, "File");
  const copy = enterSector(data.legacy, structuredClone(sectorSave(s)));
  expect(copy.group?.spacing).toBe("Large");
  copy.time += 4;
  expect(fixedSpacing(copy, false)).toBe(false);
  expect(fixedSpacing(copy, true)).toBe(true);
  expect(toggleRally(copy)).toBe(true);
  expect(fixedSpacing(copy, false)).toBe(true);
  expect(changeSpacing(copy, "Serré")).toBe(true);
  expect(copy.group!.rallyUntil).toBeDefined();
  expect(copy.group?.sync).toBe(true);
  expect(s.group?.spacing).toBe("Large");
});
it("respecte les places au quai, la voie rapide et les ordres de Mira", () => {
  const s = enterSector(bank);
  expect(changeSpacing(s)).toBe(false);
  organize(s, 3, "V");
  changeSpacing(s, "Large");
  for (let i = 0; i < 410; i++) s.tick(newInput());
  expect(s.group?.berth?.count).toBe(3);
  expect(fixedSpacing(s, false)).toBe(true);
  escort(s, { ...bank, deliveries: 1 });
  expect(changeSpacing(s, "Serré")).toBe(false);
  expect(s.group?.spacing).toBe("Large");
  expect(localTraffic(s)).toHaveLength(0);
  const lane = group("V");
  lane.freight!.lane = true;
  expect(fixedSpacing(lane, false)).toBe(true);
});
it("retrouve les quatre civils après sauvegarde, sans sauts de position", () => {
  const s = group("V");
  s.time = 17.22;
  const positions = localTraffic(s).map((c) => c.pos.clone());
  expect(positions).toHaveLength(4);
  const copy = enterSector(bank, structuredClone(sectorSave(s)));
  expect(localTraffic(copy).map((c) => c.pos)).toEqual(positions);
  copy.tick(newInput());
  for (const [i, c] of localTraffic(copy).entries())
    expect(V.Distance(c.pos, positions[i])).toBeLessThan(1.3);
  copy.nav = { system: "oris", index: 1, seed: 12 };
  expect(localTraffic(copy)).toHaveLength(0);
});
it("sépare le pilote et le cargo sans dégâts ni perte du fret", () => {
  const s = group("Auto");
  s.pos.copyFrom(localTraffic(s)[0].pos);
  s.tick(newInput());
  expect(V.Distance(s.pos, localTraffic(s)[0].pos)).toBeCloseTo(16);
  expect(s.hull).toBe(100);
  expect(s.freight?.phase).toBe("free");
});
it.each(spacings)(
  "traverse le trafic en slalom puis freine · %s",
  (spacing) => {
    // Line the left wing up with the inbound freighter, then start the slalom.
    const s = group("Escorte", 735);
    s.pos.set(-12, 17, 735);
    s.vel.z = 88;
    for (const w of s.group!.members) {
      w.p[0] -= 12;
      w.p[1] += 17;
      w.v[2] = 88;
    }
    s.throttle = 88;
    changeSpacing(s, spacing);
    let gap = Infinity,
      pilot = Infinity,
      separation = Infinity,
      avoided = false;
    const input = newInput();
    for (let i = 0; i < 720; i++) {
      input.x = i < 60 || i >= 515 ? 0 : 0.6 * Math.cos((i * Math.PI) / 84);
      if (i === 197) changeSpacing(s);
      if (i === 515) {
        input.keys.add("brake");
        input.x = 0;
      }
      s.tick(input);
      const allies: V[] = [];
      for (const w of s.group!.members) {
        const p = V.FromArray(w.p);
        if (w.avoiding) avoided = true;
        for (const c of localTraffic(s))
          gap = Math.min(gap, V.Distance(p, c.pos));
        pilot = Math.min(pilot, V.Distance(p, s.pos));
        for (const a of allies)
          separation = Math.min(separation, V.Distance(p, a));
        allies.push(p);
      }
    }
    expect(avoided).toBe(true);
    expect(gap).toBeGreaterThanOrEqual(19.99);
    expect(pilot).toBeGreaterThanOrEqual(19.99);
    expect(separation).toBeGreaterThanOrEqual(19.99);
  },
);
