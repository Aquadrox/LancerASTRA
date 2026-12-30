import { it, expect } from "vitest";
import { ShipState, newInput, step, rocks, route } from "../src/flight/model";
it("suit toutes les balises puis attend la commande à quai", () => {
  const s = new ShipState(),
    i = newInput();
  i.keys.add("assist");
  for (let n = 0; n < 85 / step && !s.dockable; n++)
    expect(s.tick(i)).toBe("flight");
  expect(s.stage).toBe(route.length - 1);
  expect(s.shield).toBe(100);
  expect(s.dockable).toBe(true);
  i.keys.add("dock");
  expect(s.tick(i)).toBe("success");
});
it("conserve la vitesse en dérive et consomme de l’énergie en postcombustion", () => {
  const s = new ShipState(),
    i = newInput();
  i.keys.add("boost");
  for (let n = 0; n < 60; n++) s.tick(i);
  expect(s.energy).toBeLessThan(80);
  const vel = s.vel.clone();
  i.keys.clear();
  i.keys.add("drift");
  i.x = 1;
  for (let n = 0; n < 60; n++) s.tick(i);
  expect(s.vel.equals(vel)).toBe(true);
  expect(s.forward.x).toBeGreaterThan(0.95);
});
it("repousse le chasseur à l’impact et transfère les dégâts excédentaires à la coque", () => {
  const s = new ShipState(),
    r = rocks[0];
  s.shield = 1;
  s.pos.copyFrom(r.pos);
  s.pos.z -= r.radius + 4.1;
  s.vel.z = 120;
  s.tick(newInput());
  expect(s.vel.z).toBeLessThan(0);
  expect(s.shield).toBe(0);
  expect(s.hull).toBeLessThan(100);
});

it("change de trajectoire en tangage, roulis et translation", () => {
  const s = new ShipState(),
    i = newInput();
  i.y = -0.5;
  i.keys.add("forward");
  i.keys.add("right");
  i.keys.add("rollR");
  for (let n = 0; n < 40; n++) s.tick(i);
  expect(s.pos.x).toBeGreaterThan(1);
  expect(s.pos.z).toBeGreaterThan(1);
  expect(s.forward.y).toBeGreaterThan(0.1);
  expect(Math.abs(s.q.z)).toBeGreaterThan(0.2);
  expect(s.q.length()).toBeCloseTo(1);
});

it("refuse l'amarrage trop rapide et empêche un raccourci vers le quai", () => {
  const s = new ShipState(),
    i = newInput();
  i.keys.add("dock");
  s.pos.copyFrom(route.at(-1)!.pos);
  expect(s.tick(i)).toBe("flight");
  s.stage = route.length - 1;
  s.vel.z = 100;
  expect(s.tick(i)).toBe("flight");
  for (let n = 0; n < 60 && !s.dockable; n++) s.tick(i);
  expect(s.tick(i)).toBe("success");
});
