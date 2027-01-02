import {
  sites,
  plot,
  courseIndex,
  stars,
  signals,
  surveyIndex,
  secretIndex,
  cargo,
  objective,
  type System,
} from "./atlas";
import { grant, hangar, type Craft } from "./fleet";
import type { ShipState } from "./model";
import { createRun, type Run, type Legacy } from "./expedition";
import { payment, ports } from "./freight";
export const docks = {
  outpost: ["khepri", 2],
  forge: ["khepri", 3],
  mine: ["oris", 2],
  refuge: ["umbra", 2],
  ice: ["lyr", 2],
  haven: ["khepri", 5],
  anvil: ["oris", 4],
  prism: ["voile", 4],
  echo: ["voile", 5],
  fjord: ["lyr", 3],
  dawn: ["solis", 4],
  night: ["umbra", 4],
  solar: ["solis", 2],
} as const;
export type Port = keyof typeof docks;
export const stock: Record<Port, Craft[]> = {
  outpost: ["sillage", "cormoran"],
  forge: ["cormoran", "orage"],
  mine: ["rempart", "cormoran"],
  refuge: ["orage"],
  ice: ["sillage"],
  haven: ["sillage"],
  anvil: ["rempart"],
  prism: ["orage"],
  echo: ["sillage"],
  fjord: ["cormoran"],
  dawn: ["rempart"],
  night: ["orage"],
  solar: ["rempart", "orage"],
};
type Dispatch = {
  port: Port;
  title: string;
  brief: string;
  fee: number;
  ship?: Craft;
  readings: System[];
  boss?: boolean;
  vault?: boolean;
};
export const jobs: Dispatch[] = [
  {
    port: "outpost",
    title: "La marée silencieuse",
    brief:
      "La Ligue cherche la source des perturbations de la voie. Analyse la fréquence de Khepri.",
    fee: 80,
    readings: ["khepri"],
  },
  {
    port: "forge",
    title: "Le métal qui chante",
    brief: "Les Forges veulent retrouver la signature du minerai d’Oris.",
    fee: 125,
    readings: ["oris"],
  },
  {
    port: "mine",
    title: "Phares dans le brouillard",
    brief:
      "Compare la magnétite locale au signal du Voile pour guider les futurs convois.",
    fee: 170,
    readings: ["oris", "voile"],
  },
  {
    port: "refuge",
    title: "L’escadrille fantôme",
    brief:
      "Déchiffre les deux signaux qui commandent les drones des Déliés. Leur porte-drones sera à toi.",
    fee: 75,
    readings: ["umbra", "voile"],
    ship: "alcyon",
  },
  {
    port: "ice",
    title: "Sous la banquise",
    brief:
      "Localise la crypte à Lyr avec deux fréquences, dont celle de Lyr. Extrais l’Astre avant de revenir.",
    fee: 150,
    readings: ["lyr"],
    vault: true,
  },
  {
    port: "solar",
    title: "Éclipse totale",
    brief:
      "Neutralise le Zénith dans la Couronne, puis rapporte le relevé solaire à Hélios. Soute vide et aucune expédition en cours pour le combat.",
    fee: 200,
    readings: ["solis"],
    boss: true,
  },
  {
    port: "outpost",
    title: "Les six voix",
    brief:
      "Réunis les six fréquences et rapporte la carte complète à la Ligue.",
    fee: 420,
    readings: ["khepri", "lyr", "solis", "voile", "oris", "umbra"],
  },
  {
    port: "forge",
    title: "Four solaire",
    brief: "Enregistre le spectre du jet de plasma de Solis pour les Forges.",
    fee: 145,
    readings: ["solis"],
  },
  {
    port: "mine",
    title: "Glace noire",
    brief:
      "Les mineurs recherchent une source de glace. Relève le chant de Lyr.",
    fee: 140,
    readings: ["lyr"],
  },
  {
    port: "refuge",
    title: "Lumière captive",
    brief: "Observe le mirage d’Umbra sans quitter le système.",
    fee: 90,
    readings: ["umbra"],
  },
  {
    port: "ice",
    title: "Courants polaires",
    brief: "Compare les courants de Lyr et de Solis.",
    fee: 150,
    readings: ["lyr", "solis"],
  },
  {
    port: "solar",
    title: "Ombre portée",
    brief: "Calibre l’observatoire avec les relevés d’Umbra et de Khepri.",
    fee: 175,
    readings: ["umbra", "khepri"],
  },
  {
    port: "haven",
    title: "Les feux du Levant",
    brief:
      "Repère les marées qui décalent les balises des Docks. Analyse Khepri.",
    fee: 95,
    readings: ["khepri"],
  },
  {
    port: "haven",
    title: "Tempête en approche",
    brief:
      "Vérifie si les parasites du Voile annoncent une tempête avant le prochain départ.",
    fee: 155,
    readings: ["voile"],
  },
  {
    port: "anvil",
    title: "Fer stellaire",
    brief:
      "Les fours vibrent à la fréquence de la magnétite. Relève le signal d’Oris.",
    fee: 95,
    readings: ["oris"],
  },
  {
    port: "anvil",
    title: "Glace industrielle",
    brief:
      "Nos condensateurs gèlent. Compare les relevés de Lyr à nos alliages.",
    fee: 155,
    readings: ["lyr"],
  },
  {
    port: "prism",
    title: "Diffraction",
    brief: "Cherche la seconde harmonique dans la brume du Voile.",
    fee: 95,
    readings: ["voile"],
  },
  {
    port: "prism",
    title: "Le spectre des glaces",
    brief: "Mesure la dispersion de la lumière dans les cristaux de Lyr.",
    fee: 155,
    readings: ["lyr"],
  },
  {
    port: "echo",
    title: "Le dernier relais",
    brief: "Nos pilotes perdent le contact au-dessus des mines. Écoute Oris.",
    fee: 155,
    readings: ["oris"],
  },
  {
    port: "echo",
    title: "Courants profonds",
    brief: "Mesure la dérive des ondes radio près du trou noir d’Umbra.",
    fee: 155,
    readings: ["umbra"],
  },
  {
    port: "fjord",
    title: "Dérive des anneaux",
    brief: "Cartographie la dérive de la glace autour du chantier de Lyr.",
    fee: 95,
    readings: ["lyr"],
  },
  {
    port: "fjord",
    title: "Blindage thermique",
    brief: "Expose les capteurs de coque au jet de plasma de Solis.",
    fee: 155,
    readings: ["solis"],
  },
  {
    port: "dawn",
    title: "Au lever des soleils",
    brief: "Étalonne le filtre solaire du port au passage du jet de Solis.",
    fee: 95,
    readings: ["solis"],
  },
  {
    port: "dawn",
    title: "Orbites lointaines",
    brief:
      "Nos éphémérides sont périmées. Rétablis la référence orbitale de Khepri.",
    fee: 155,
    readings: ["khepri"],
  },
  {
    port: "night",
    title: "Horizon sombre",
    brief: "Repère le mirage qui fait dévier les convois d’Umbra.",
    fee: 95,
    readings: ["umbra"],
  },
  {
    port: "night",
    title: "Sur les traces du minerai",
    brief:
      "Retrouve la signature des cargaisons perdues dans la ceinture d’Oris.",
    fee: 155,
    readings: ["oris"],
  },
];
// IDs are stable save keys. Append new entries without reordering this list.
export type Missions = { active: number[]; done: number[]; pin?: number };
export function station(s: ShipState): Port | undefined {
  if (!s.freight || !s.hull || !s.dockable) return;
  if (!s.nav)
    return s.freight.detour
      ? undefined
      : s.target.name === ports.khepri.name
        ? "outpost"
        : "forge";
  const a = objective(s.nav).action;
  if (a && a in docks) return a as Port;
}
export function portName(p: Port) {
  const [star, i] = docks[p];
  return sites[star][i].name;
}
export function journal(b: Legacy): Missions {
  return b.missions ?? { active: [], done: [] };
}
export type Goal = {
  star: System;
  index: number;
  label: string;
  returning?: boolean;
  freight?: boolean;
  shortcut?: boolean;
};
export function goal(b: Legacy, m: Dispatch): Goal {
  const missing = m.readings.find((k) => !b.scans?.includes(k));
  const next =
    missing ?? (m.vault && (b.scans?.length ?? 0) < 2 ? "khepri" : undefined);
  if (next)
    return {
      star: next,
      index: surveyIndex,
      label: "Analyser · " + signals[next].name,
    };
  if (m.boss && !b.sentinel)
    return { star: "solis", index: 3, label: "Vaincre le Zénith" };
  if (m.vault && !hangar(b).includes("astre"))
    return { star: "lyr", index: secretIndex, label: "Fouiller la crypte" };
  const [star, index] = docks[m.port];
  return {
    star,
    index,
    label: "Rapporter · " + portName(m.port),
    returning: true,
  };
}
export function updateJob(
  s: ShipState,
  b: Legacy,
  id: number,
  action: "accept" | "claim" | "pin" | "drop",
): Legacy {
  const j = journal(b),
    m = jobs[id],
    active = j.active.includes(id);
  if (!s.freight || !m || j.done.includes(id)) return b;
  if (action === "accept") {
    if (active || station(s) !== m.port) return b;
    return {
      ...b,
      missions: {
        ...j,
        active: [...j.active, id],
        pin:
          s.nav?.tracking !== undefined && j.active.includes(s.nav.tracking)
            ? s.nav.tracking
            : id,
      },
    };
  }
  if (!active) return b;
  if (action === "pin") return { ...b, missions: { ...j, pin: id } };
  const remaining = j.active.filter((n) => n !== id);
  const missions = {
    ...j,
    active: remaining,
    pin: j.pin === id ? remaining[0] : j.pin,
  };
  if (action === "drop") return { ...b, missions };
  if (action !== "claim" || station(s) !== m.port || !goal(b, m).returning)
    return b;
  const next = {
    ...b,
    missions: { ...missions, done: [...j.done, id] },
    credits: b.credits + m.fee,
  };
  return m.ship ? grant(next, m.ship) : next;
}
export { route } from "./atlas";
export function waypoint(here: System, g: Goal) {
  if (here === g.star) return g.index;
  return courseIndex(here, g.star, g.shortcut);
}
// A journal route ends at a specific site, unlike a system selected on the map.
export function plotGoal(s: ShipState, b: Legacy, g: Goal, track?: number) {
  const here = s.nav?.system ?? "khepri";
  if (g.shortcut && !b.network?.passage) return false;
  if (g.freight && here === "khepri" && s.freight && !s.haul) {
    if (!plot(s, b, -1)) return false;
    s.freight = { ...s.freight, detour: false, echo: undefined };
    return true;
  }
  const remote = here !== g.star;
  if (!plot(s, b, waypoint(here, g), remote ? g.star : undefined) || !s.nav)
    return false;
  if (remote) {
    s.nav.endpoint = g.index;
    // Two routes may share a first gate. Keep the pilot's explicit choice.
    s.nav.shortcut = g.shortcut || undefined;
  }
  s.nav.tracking = track;
  if (g.freight) s.nav.delivery = true;
  return true;
}
export function advanceSurvey(s: ShipState, b: Legacy) {
  const pin = pinned(b);
  if (
    pin &&
    s.nav?.tracking === pin.id &&
    (s.nav.index === surveyIndex || s.nav.index === secretIndex)
  )
    return plotGoal(s, b, pin, pin.id);
  return false;
}
export function pinned(b: Legacy) {
  const id = journal(b).pin;
  if (id === undefined || !jobs[id]) return;
  const m = jobs[id];
  return { ...goal(b, m), title: m.title, id };
}
export function cargoGoal(s: ShipState): Goal | undefined {
  if (!cargo(s) || s.haul?.kind === "sealed") return;
  const kind = s.haul?.kind;
  const dest =
    s.haul?.kind === "noria"
      ? s.haul.to
      : kind === "delegation"
        ? "ice"
        : kind === "ore"
          ? "forge"
          : kind === "aid"
            ? "refuge"
            : kind === "cells"
              ? "mine"
              : s.freight!.from === "khepri"
                ? "forge"
                : "outpost";
  const [star, index] = docks[dest];
  return {
    freight: true,
    star,
    index,
    label:
      kind === "delegation"
        ? portName(dest)
        : portName(dest) + " · " + (s.haul?.fee ?? payment(s.freight!)) + " CR",
  };
}
export function hunt(
  s: ShipState,
  b: Legacy,
  suspended?: Run,
): Run | undefined {
  if (
    !s.freight ||
    s.nav?.system !== "solis" ||
    objective(s.nav).action !== "hunt" ||
    !s.dockable ||
    cargo(s) ||
    suspended ||
    b.sentinel ||
    !s.hull
  )
    return;
  const seed = s.nav.seed;
  return {
    ...createRun(seed, s.craft, b),
    kit: s.kit,
    fromRift: true,
    phase: "combat",
    path: [
      {
        sentinel: true,
        level: 0,
        name: stars.solis.name,
        danger: true,
        anomaly: 2,
        credits: 240,
        count: 2,
        boss: true,
        formation: seed,
        angle: 1.75,
      },
    ],
  };
}
