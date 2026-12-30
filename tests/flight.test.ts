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

it("amortit la rotation et revient au neutre sans dérive angulaire", () => {
  const s = new ShipState(),
    i = newInput();
  i.x = 1;
  s.tick(i);
  expect(s.spin.x).toBeGreaterThan(0);
  expect(s.spin.x).toBeLessThan(0.4);
  for (let n = 0; n < 40; n++) s.tick(i);
  expect(s.bank).toBeLessThan(-0.25);
  i.x = 0;
  for (let n = 0; n < 65; n++) s.tick(i);
  expect(Math.abs(s.spin.x)).toBeLessThan(0.001);
  expect(Math.abs(s.bank)).toBeLessThan(0.005);
});
it("guide le chasseur au noyau après destruction des trois éclaireurs et du Briseur", () => {
  const s = new ShipState(true),
    i = newInput(),
    fight = s.fight!;
  i.keys.add("assist");
  i.fire = true;
  let result = "flight";
  for (let n = 0; n < 100 * 60 && result === "flight"; n++) {
    if (fight.lock === 1 && !fight.reload) i.missile = true;
    result = s.tick(i);
  }
  expect(fight.kills).toBe(4);
  expect(fight.enemies).toHaveLength(0);
  expect(result).toBe("success");
});
it("subit des dégâts sans riposte et bloque les missiles non verrouillés", () => {
  const s = new ShipState(true),
    i = newInput();
  i.missile = true;
  s.tick(i);
  expect(s.fight!.missiles).toBe(6);
  let result = "flight";
  for (let n = 0; n < 60 * 60 && result === "flight"; n++) result = s.tick(i);
  expect(result).toBe("lost");
});
import { Thruster, vanguardDrive } from "../src/flight/thruster";
it("bloque la postcombustion à zéro pendant trois secondes même si Maj reste enfoncée", () => {
  const d = new Thruster(vanguardDrive);
  for (let n = 0; n < 200 && !d.exhausted; n++) d.tick(true, true, step);
  expect(d.percent).toBe(0);
  expect(d.cooling).toBe(3);
  for (let n = 0; n < 180; n++) d.tick(true, true, step);
  expect(d.percent).toBe(0);
  expect(d.cooling).toBe(0);
  d.tick(false, true, step);
  d.tick(true, true, step);
  expect(d.active).toBe(false);
  for (let n = 0; n < 520; n++) {
    d.tick(true, true, step);
    expect(d.active).toBe(false);
  }
  expect(d.percent).toBe(100);
  d.tick(false, true, step);
  d.tick(true, true, step);
  expect(d.active).toBe(true);
});
it("applique les caractéristiques d’un autre réacteur sans changer celles du Vanguard", () => {
  const d = new Thruster({
    ...vanguardDrive,
    capacity: 50,
    cooldownSeconds: 1,
    rechargePerSecond: 25,
    costPerSecond: 50,
    restartFraction: 0.5,
  });
  for (let n = 0; n < 60; n++) d.tick(true, true, step);
  expect(d.cooling).toBe(1);
  for (let n = 0; n < 91; n++) d.tick(false, true, step);
  expect(d.ready).toBe(false);
  for (let n = 0; n < 30; n++) d.tick(false, true, step);
  d.tick(true, true, step);
  expect(d.active).toBe(true);
  expect(vanguardDrive.cooldownSeconds).toBe(3);
});

it("une coupure volontaire avant zéro ne verrouille pas le réacteur", () => {
  const d = new Thruster(vanguardDrive);
  for (let n = 0; n < 150; n++) d.tick(true, true, step);
  const left = d.percent;
  d.tick(false, true, step);
  expect(d.percent).toBeGreaterThan(left);
  expect(d.cooling).toBe(0);
  d.tick(true, true, step);
  expect(d.active).toBe(true);
});
it("respecte la vitesse maximale du propulseur monté et la perte de poussée une fois vidé", () => {
  const s = new ShipState(false, { ...vanguardDrive, boostSpeed: 140 }),
    i = newInput();
  i.keys.add("boost");
  for (let n = 0; n < 120; n++) s.tick(i);
  expect(s.speed).toBeCloseTo(140, 0);
  for (let n = 0; n < 180; n++) s.tick(i);
  expect(s.boosting).toBe(false);
  expect(s.speed).toBeLessThan(1);
});
