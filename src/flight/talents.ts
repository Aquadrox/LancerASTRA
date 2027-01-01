import type { Legacy } from "./expedition";
export const skills = {
  rupture: {
    name: "Rupture",
    effect:
      "Les armes principales infligent 60 % de dégâts en plus pendant 4 s.",
  },
  phase: {
    name: "Déphasage",
    effect:
      "Les tirs ennemis traversent le vaisseau pendant 3 s. Les collisions restent dangereuses.",
  },
  repair: {
    name: "Nanoréparation",
    effect: "Restaure 30 points de coque et 25 de bouclier.",
  },
  jam: {
    name: "Brouillage",
    effect: "Dissipe les tirs ennemis et retarde leur prochain tir de 4 s.",
  },
  salvage: {
    name: "Siphon",
    effect: "Récupère 45 points de bouclier et deux missiles.",
  },
};
export type Skill = keyof typeof skills;

export const ruptureModes = {
  base: { ...skills.rupture, seconds: 4, bonus: 60, heat: 0, color: "#cfadff" },
  burst: {
    name: "Percée",
    seconds: 2.5,
    bonus: 120,
    heat: 30,
    color: "#ff9771",
    effect:
      "Armes principales pendant 2,5 s. Dégâts +120 %, chauffe par tir +30 %.",
  },
  sustain: {
    name: "Tir soutenu",
    seconds: 6,
    bonus: 40,
    heat: -40,
    color: "#6dffda",
    effect:
      "Armes principales pendant 6 s. Dégâts +40 %, chauffe par tir −40 %.",
  },
} as const;
export type RuptureMode = keyof typeof ruptureModes;
export const masteryCost = 150;
export function ruptureMode(bank: Pick<Legacy, "rupture">): RuptureMode {
  return bank.rupture === "burst" || bank.rupture === "sustain"
    ? bank.rupture
    : "base";
}
// A stored "base" means the pilot owns the point but has put it in reserve.
export function ownsMastery(bank: Legacy) {
  return bank.rupture === "base" || ruptureMode(bank) !== "base";
}
export function assignRupture(bank: Legacy, mode: RuptureMode): Legacy {
  if (!learned(bank, "rupture") || !Object.hasOwn(ruptureModes, mode))
    return bank;
  if (mode === ruptureMode(bank))
    return bank.equipped === "rupture" ? bank : equip(bank, "rupture");
  const cost = ownsMastery(bank) ? 0 : masteryCost;
  if (bank.credits < cost) return bank;
  return {
    ...bank,
    rupture: mode,
    equipped: "rupture",
    credits: bank.credits - cost,
  };
}
export function activeSkill(bank: Legacy) {
  return bank.equipped && learned(bank, bank.equipped)
    ? bank.equipped
    : undefined;
}
export function skillInfo(skill: Skill, mode: RuptureMode = "base") {
  return skill === "rupture" ? ruptureModes[mode] : skills[skill];
}

// The first three slots are the original pilot's Optique, Plaques and Radiateur.
export const trees = [
  {
    name: "Artilleur",
    root: "Optique",
    effect: "+5 % de dégâts des armes principales par rang.",
    skill: "rupture",
    paths: [
      { id: "breech", name: "Culasse", effect: "+10 % de cadence de tir." },
      {
        id: "payload",
        name: "Charges",
        effect: "+20 % de dégâts des missiles.",
      },
    ],
  },
  {
    name: "Ingénieur",
    root: "Plaques",
    effect: "−4 % de dégâts subis par rang.",
    skill: "repair",
    paths: [
      {
        id: "flux",
        name: "Flux",
        effect: "+25 % de régénération du bouclier.",
      },
      {
        id: "weld",
        name: "Soudure",
        effect: "Restaure 8 points de coque à la fin de chaque combat.",
      },
    ],
  },
  {
    name: "As du pilotage",
    root: "Radiateur",
    effect: "−0,4 s de refroidissement de la postcombustion par rang.",
    skill: "phase",
    paths: [
      {
        id: "tank",
        name: "Réservoir",
        effect: "+20 % de réserve de postcombustion.",
      },
      {
        id: "strafe",
        name: "Esquive",
        effect: "+25 % de vitesse de translation latérale.",
      },
    ],
  },
  {
    name: "Stratège",
    root: "Ciblage",
    effect: "+10 % de vitesse de verrouillage des missiles par rang.",
    skill: "jam",
    paths: [
      {
        id: "salvo",
        name: "Arsenal",
        effect: "Emporte un missile supplémentaire à chaque saut.",
      },
      {
        id: "screen",
        name: "Diversion",
        effect: "Retarde de 1,5 s le premier tir de chaque intercepteur.",
      },
    ],
  },
  {
    name: "Explorateur",
    root: "Prospection",
    effect: "+5 % de crédits par secteur sécurisé et par rang.",
    skill: "salvage",
    paths: [
      {
        id: "magnet",
        name: "Aimant",
        effect:
          "Les cellules de réparation sont attirées à 255 m au lieu de 155 m.",
      },
      {
        id: "policy",
        name: "Assurance",
        effect:
          "En cas de perte, conserve 35 % des crédits en soute au lieu de 20 %.",
      },
    ],
  },
] as const;
export type Path = (typeof trees)[number]["paths"][number]["id"];
export const pathCost = 150;
export const price = (rank: number) => 100 * (rank + 1);
export const rankOf = (bank: Legacy, id: number) => bank.ranks[id] ?? 0;
export const has = (bank: Legacy, path: Path) =>
  bank.paths?.includes(path) ?? false;
export function buy(bank: Legacy, id: number): Legacy {
  const rank = rankOf(bank, id);
  if (
    !Number.isInteger(id) ||
    !trees[id] ||
    rank >= 4 ||
    bank.credits < price(rank)
  )
    return bank;
  const ranks = trees.map((_, i) => rankOf(bank, i) + Number(i === id));
  return { ...bank, ranks, credits: bank.credits - price(rank) };
}
export function specialize(bank: Legacy, path: Path): Legacy {
  const id = trees.findIndex((t) => t.paths.some((p) => p.id === path));
  if (
    id < 0 ||
    rankOf(bank, id) < 1 ||
    has(bank, path) ||
    bank.credits < pathCost
  )
    return bank;
  return {
    ...bank,
    credits: bank.credits - pathCost,
    paths: [...(bank.paths ?? []), path],
  };
}
export function learned(bank: Legacy, skill: Skill) {
  const id = trees.findIndex((t) => t.skill === skill);
  return (
    id >= 0 &&
    (!!bank.archives?.includes(skill) ||
      (rankOf(bank, id) >= 2 && trees[id].paths.some((p) => has(bank, p.id))))
  );
}
export function equip(bank: Legacy, skill: Skill): Legacy {
  return learned(bank, skill) ? { ...bank, equipped: skill } : bank;
}
export function insurance(bank: Legacy) {
  return has(bank, "policy") ? 35 : 20;
}
export function bounty(base: number, bank: Legacy) {
  return Math.round(base * (1 + rankOf(bank, 4) * 0.05));
}
