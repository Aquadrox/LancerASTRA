import { createContext, useContext } from "react";
import english from "./en.json";

export type Language = "fr" | "en";
export const LanguageContext = createContext<Language>("fr");
const original = (text: string) => text;
const dictionary: Readonly<Record<string, string>> = english;

// Keep simulation data, save files, and control values in their original form.
// Translate complete labels at render time. Unknown proper names pass through.
export function translate(text: string): string {
  return Object.hasOwn(dictionary, text) ? dictionary[text] : text;
}
export const translator = (language?: Language) =>
  language === "en" ? translate : original;
export const useText = () => translator(useContext(LanguageContext));

export function combatText(text: string, t: typeof translate): string {
  if (t === original) return text;
  if (text.startsWith("Renfort hostile · "))
    return "Enemy inbound · " + t(text.slice("Renfort hostile · ".length));
  if (text.endsWith(" détruit"))
    return combatText(text.slice(0, -" détruit".length), t) + " destroyed";
  if (text.endsWith(" · Élite")) {
    const name = text.slice(0, -" · Élite".length);
    return (name === "Spectre" ? "Specter" : name) + " · Elite";
  }
  if (text.startsWith("Épervier ")) return text.replace("Épervier ", "Hawk ");
  if (text.endsWith(" · Activée"))
    return t(text.slice(0, -" · Activée".length)) + " · Active";
  if (text.startsWith("Signal détecté · "))
    return "Signal detected · " + t(text.slice("Signal détecté · ".length));
  return t(text)
    .replace(/^Balise de (.+) · Ton épave$/, "$1 beacon · Your wreck")
    .replace(/^Épave · /, "Wreck · ");
}

export function workshopText(text: string, t: typeof translate): string {
  if (t === original) return text;
  return t(text)
    .replace(
      /^Connecteur (.+) requis sur le (.+)\.$/,
      "$2 requires connector $1.",
    )
    .replace(/^Puissance manquante · /, "Power shortfall · ")
    .replace(/^Charge dépassée de /, "Overweight by ")
    .replace(/^Refroidissement manquant · /, "Cooling shortfall · ")
    .replace(/^Il manque /, "Short by ")
    .replace(/^(.+) indisponible\.$/, (_, item) => t(item) + " unavailable.")
    .replace(
      /^(.+) sur (.+)\. Libère la pièce dans l’atelier\.$/,
      (_, item, ship) =>
        t(item) + " fitted to " + ship + ". Remove it in the workshop.",
    );
}

// Simulation notices can outlive a language change in the pause menu.
export function sectorText(text: string, t: typeof translate): string {
  if (t === original || Object.hasOwn(dictionary, text)) return t(text);
  return text
    .replace(
      /^(Trou de ver|Portail|Vitesse liée|Archive|Lio|Analyser|Rapporter|Capsules) · (.+)$/,
      (_, kind, value) => t(kind) + " · " + t(value),
    )
    .replace(/^Intercepter /, "Intercept ")
    .replace(/^À quai · /, "Docked · ")
    .replace(/^(.+) · (\+?\d+ CR)$/, (_, label, pay) => t(label) + " · " + pay)
    .replace(/^Archives vendues · /, "Archives sold · ")
    .replace(/^Mira · Livraison /, "Mira · Delivery ")
    .replace(
      /^Escorte réussie · (\+\d+ CR)(?: dont (\d+) de Sol)?$/,
      (_, sum, extra) =>
        "Escort complete · " +
        sum +
        (extra ? " including " + extra + " from Sol" : ""),
    )
    .replace(/^Échec · /, "Failed · ")
    .replace(" · Gain ", " · Profit ");
}

// Saved reports use the original house names, signed changes and final totals.
export function reputationText(text: string, t: typeof translate) {
  return text.replace(
    /(Ligue|Forges|Veilleurs|Déliés)(?= [+-]?\d+ → )/g,
    (name) => t(name),
  );
}
export function requirementText(text: string, t: typeof translate) {
  if (t === original) return text;
  return t(text)
    .replace(
      /^(.+) · (\d+) requis\. (.+)$/,
      (_, name, value, tip) => t(name) + " · " + value + " required. " + t(tip),
    )
    .replace(/^Rejoins (.+)\.$/, (_, port) => "Go to " + t(port) + ".");
}
