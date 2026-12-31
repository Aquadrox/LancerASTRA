import { it, expect } from "vitest";
import { AdaptiveResolution } from "../src/scene/quality";
it("respecte les bornes, ignore les pauses et exige une reprise stable", () => {
  const a = new AdaptiveResolution();
  for (let i = 0; i < 300; i++) a.sample(1);
  expect(a.scale).toBe(1);
  for (let i = 0; i < 500; i++) a.sample(1 / 24);
  expect(a.scale).toBe(0.6);
  for (let i = 0; i < 160; i++) a.sample(1 / 80);
  expect(a.scale).toBe(0.6);
  for (let i = 0; i < 2200; i++) a.sample(1 / 80);
  expect(a.scale).toBe(1);
});
