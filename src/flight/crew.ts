import type { Legacy } from "./expedition";

// One seat per expedition. Contacts stay available once their milestone is met.
export const roster = {
  noor: {
    name: "Noor",
    role: "Ingénieure",
    effect: "+8 de coque à la fin de chaque combat gagné.",
    goal: "Chantier de Khepri",
    available: (_: Legacy) => true,
  },
  yuna: {
    name: "Yuna",
    role: "Navigatrice",
    effect: "Réduit le refroidissement de la postcombustion de 0,5 s maximum.",
    goal: "Livre une cargaison en personne.",
    available: (b: Legacy) => !!b.deliveries,
  },
  sol: {
    name: "Sol",
    role: "Mercenaire",
    effect: "+35 % de vitesse de verrouillage des missiles.",
    goal: "Accompagne Mira jusqu’au quai en escorte.",
    available: (b: Legacy) => !!b.escorts,
  },
  lio: {
    name: "Lio",
    role: "Scientifique",
    effect: "+25 % de dissipation de chaleur des armes.",
    goal: "Fouille l’épave de l’Aurore.",
    available: (b: Legacy) => !!b.aurore,
  },
  pax: {
    name: "Pax",
    role: "Contrebandier",
    effect: "+25 CR en soute par secteur à danger élevé.",
    goal: "Reviens de la Fracture avec une extraction.",
    available: (b: Legacy) => b.extracts > 0,
  },
} as const;
export type Specialist = keyof typeof roster;
export const contacts = Object.keys(roster) as Specialist[];
export function aboard(b: Legacy) {
  return b.crew && contacts.includes(b.crew) && roster[b.crew].available(b)
    ? b.crew
    : undefined;
}
export function assign(b: Legacy, crew?: Specialist): Legacy {
  if (crew && (!contacts.includes(crew) || !roster[crew].available(b)))
    return b;
  return { ...b, crew };
}
