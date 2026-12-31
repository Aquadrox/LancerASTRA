import { it, expect } from "vitest";
import { labels, route, defaults } from "../src/flight/model";
import { fleet } from "../src/flight/fleet";
import {
  modules,
  effects,
  anomalies,
  zones,
  forbidden,
  tiers,
} from "../src/flight/expedition";
import { skills, trees } from "../src/flight/talents";
import { roster } from "../src/flight/crew";
import { catalogue } from "../src/flight/equipment";
import {
  combatText,
  translate,
  translator,
  workshopText,
} from "../src/ui/language";
import dictionary from "../src/ui/en.json";

it("conserve le français pour les anciens profils et les noms propres inconnus", () => {
  expect(translator(defaults.language)("Premier vol")).toBe("Premier vol");
  expect(translator("fr")("Paramètres")).toBe("Paramètres");
  expect(translator("en")("Paramètres")).toBe("Settings");
  for (const key of ["Calypso 81", "Oris", "constructor", "__proto__", ""])
    expect(translate(key)).toBe(key);
});
it("couvre les données des entraînements, du hangar et des expéditions", () => {
  const entries = [
    ...Object.values(labels),
    ...route.map((r) => r.name),
    ...effects,
    ...anomalies,
    ...zones,
    ...tiers,
    ...Object.values(fleet).flatMap((c) => [c.role, c.detail]),
    ...Object.values(catalogue).flatMap((p) => [p.name, p.description]),
    ...Object.values(roster).flatMap((c) => [c.role, c.effect, c.goal]),
    ...Object.values(skills).flatMap((c) => [c.name, c.effect]),
    ...trees.flatMap((c) => [
      c.name,
      c.root,
      c.effect,
      ...c.paths.flatMap((p) => [p.name, p.effect]),
    ]),
    ...modules.flatMap((m) => [m.name, m.effect, m.combo]),
    ...Object.values(forbidden).flatMap((m) => [m.name, m.effect]),
  ];
  const invariant = [
    "",
    "Rare",
    "Atlas M",
    "Horizon M",
    "Forge M",
    "Pulse S",
    "Siphon",
    "Charges",
    "Flux",
    "Arsenal",
  ];
  expect(
    entries.filter(
      (k) => !invariant.includes(k) && !Object.hasOwn(dictionary, k),
    ),
  ).toEqual([]);
});
it("respecte les quantités, y compris les décimales et les valeurs de talents", () => {
  const quantities = (s: string) =>
    s.replace(/(\d),(\d)/g, "$1.$2").match(/\d+(?:\.\d+)?/g);
  for (const [source, target] of Object.entries(dictionary)) {
    expect(target.trim(), source).not.toBe("");
    expect(quantities(target), source).toEqual(quantities(source));
  }
});
it("traduit les indications dynamiques sans réécrire les messages sauvegardés", () => {
  const notice = "Épervier 02 détruit";
  expect(combatText(notice, translate)).toBe("Hawk 02 destroyed");
  expect(combatText("Spectre · Élite détruit", translate)).toBe(
    "Specter · Elite destroyed",
  );
  expect(combatText("Lynx · Élite", translate)).toBe("Lynx · Elite");
  expect(combatText(notice, translator("fr"))).toBe(notice);
  expect(combatText("Renfort hostile · Le Briseur", translate)).toBe(
    "Enemy inbound · The Breaker",
  );
  expect(combatText("Déphasage · Activée", translate)).toBe(
    "Phase shift · Active",
  );
  expect(combatText("Signal détecté · Brouillage", translate)).toBe(
    "Signal detected · Jamming",
  );
  expect(combatText("Balise de Calypso 81 · Ton épave", translate)).toBe(
    "Calypso 81 beacon · Your wreck",
  );
});
it("explique les incompatibilités et les pièces occupées en anglais", () => {
  expect(workshopText("Connecteur S requis sur le Sillage.", translate)).toBe(
    "Sillage requires connector S.",
  );
  expect(workshopText("Puissance manquante · 6 MW.", translate)).toBe(
    "Power shortfall · 6 MW.",
  );
  expect(
    workshopText(
      "Prisme sur Orage. Libère la pièce dans l’atelier.",
      translate,
    ),
  ).toBe("Prism fitted to Orage. Remove it in the workshop.");
});
