import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { catalogue, workshopOf } from "./equipment";
import type { Legacy } from "./expedition";
import type { Freight, Result } from "./freight";
import type { ShipState } from "./model";

export const echoes = {
  ambre: {
    name: "Balise Ambre",
    pos: new V(-160, 80, 510),
    radius: 95,
    color: "#ffb55a",
  },
  azur: {
    name: "Balise Azur",
    pos: new V(-160, 80, 1266),
    radius: 95,
    color: "#66e7ff",
  },
  cache: {
    name: "Cache de l’Aurore",
    pos: new V(-246, 205, 888),
    radius: 95,
    color: "#cf98ff",
  },
};
export type Echo = keyof typeof echoes;
export type Reading = Exclude<Echo, "cache">;
export type Survey = Reading | "localisée" | "rubis" | "crédits";
export const otherEcho = (id: Reading) => (id === "ambre" ? "azur" : "ambre");
export const finished = (b: Legacy) =>
  b.survey === "rubis" || b.survey === "crédits";
export function nextEcho(s: ShipState, b: Legacy): Echo | undefined {
  if (!b.aurore || finished(b)) return;
  if (b.survey === "localisée") return "cache";
  if (b.survey === "ambre" || b.survey === "azur") return otherEcho(b.survey);
  return s.pos.z <= (echoes.ambre.pos.z + echoes.azur.pos.z) / 2
    ? "ambre"
    : "azur";
}
export const scanRange = 135;
export function canRead(s: ShipState) {
  const id = s.freight?.echo;
  return !!(
    id &&
    id !== "cache" &&
    s.freight?.detour &&
    !s.courier?.escort &&
    s.hull > 0 &&
    s.distance <= scanRange
  );
}
export const archivePay = 90;
export function archiveReward(b: Legacy) {
  return b.workshop?.owned.ruby
    ? "+" + catalogue.ruby.price + " CR"
    : "Laser Rubis";
}

// The profile owns the bearings. Only the current navigation target belongs to the flight.
export function readEcho(
  f: Freight,
  bank: Legacy,
  sell: boolean,
): { flight: Freight; result: Result } | undefined {
  const id = f.echo;
  if (!id || !bank.aurore || finished(bank)) return;
  if (id !== "cache") {
    if (sell || bank.survey === id || bank.survey === "localisée") return;
    const both = bank.survey === otherEcho(id);
    return {
      flight: { ...f, echo: both ? "cache" : otherEcho(id) },
      result: {
        bank: { ...bank, survey: both ? "localisée" : id },
        payout: 0,
        found: both
          ? "Lio · Cache localisée"
          : "Lio · Premier relevé enregistré",
      },
    };
  }
  if (bank.survey !== "localisée") return;
  const w = workshopOf(bank);
  const credits = sell ? archivePay : w.owned.ruby ? catalogue.ruby.price : 0;
  return {
    flight: { ...f, detour: false, echo: undefined },
    result: {
      bank: {
        ...bank,
        survey: sell ? "crédits" : "rubis",
        credits: bank.credits + credits,
        ...(!credits
          ? { workshop: { ...w, owned: { ...w.owned, ruby: 1 } } }
          : {}),
      },
      payout: 0,
      found: sell
        ? "Archives vendues · +" + archivePay + " CR"
        : "Lio · " + archiveReward(bank),
    },
  };
}
