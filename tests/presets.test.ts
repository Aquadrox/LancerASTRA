import { it, expect } from "vitest";
import { freshLegacy, createRun } from "../src/flight/expedition";
import {
  applyConfiguration,
  configuration,
  remember,
  install,
  workshopOf,
  standard,
} from "../src/flight/equipment";
import { craftIds } from "../src/flight/fleet";

for (const c of craftIds)
  it(
    c + " · rappelle ses montages sans racheter ni modifier un vol suspendu",
    () => {
      const bank = equippedPilot();
      const initial = remember(install(bank, c, "prism"), c, "A");
      const inFlight = createRun(123, c, initial);
      const swapped = remember(applyConfiguration(initial, c, "Série"), c, "B");
      expect(workshopOf(swapped).kits[c]).toEqual(standard(c));
      expect(inFlight.kit?.laser).toBe("prism");
      const restored = applyConfiguration(structuredClone(swapped), c, "A");
      expect(workshopOf(restored)).toEqual(workshopOf(initial));
      expect(restored.credits).toBe(0);
      expect(applyConfiguration(restored, c, "B")).toEqual(swapped);
      expect(
        configuration(restored, c === "sillage" ? "orage" : "sillage", "A"),
      ).toBeUndefined();
    },
  );
it("n’applique aucune pièce si un autre appareil utilise le Prisme", () => {
  let b = install({ ...equippedPilot(), credits: 600 }, "orage", "forge");
  b = remember(install(b, "orage", "prism"), "orage", "A");
  b = install(applyConfiguration(b, "orage", "Série"), "vanguard", "prism");
  expect(configuration(b, "orage", "A")?.reason).toContain(
    "Prisme sur Vanguard",
  );
  expect(applyConfiguration(b, "orage", "A")).toBe(b);
  expect(workshopOf(b).kits.orage.reactor).toBe("coreM");
  expect(workshopOf(b).kits.vanguard.laser).toBe("prism");
});
it("ignore les montages corrompus ou incompatibles", () => {
  const b = remember(equippedPilot(), "sillage", "A");
  b.presets!.sillage!.A!.cannon = "siege";
  expect(applyConfiguration(b, "sillage", "A")).toBe(b);
  b.presets!.sillage!.A!.cannon = "twin";
  expect(configuration(b, "sillage", "A")).toBeUndefined();
});

function equippedPilot() {
  return { ...freshLegacy(), ships: craftIds };
}
