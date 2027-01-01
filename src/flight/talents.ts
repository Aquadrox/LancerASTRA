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
export const phaseModes = {
  phase: {
    ...skills.phase,
    seconds: 3,
    shield: 0,
    disarmed: false,
    color: "#77d8ff",
  },
  refract: {
    name: "Réfraction",
    seconds: 1.5,
    shield: 30,
    disarmed: false,
    color: "#68ffd2",
    effect:
      "Traverse les tirs pendant 1,5 s et récupère 30 points de bouclier à l’activation. Attention aux collisions.",
  },
  veil: {
    name: "Évanescence",
    seconds: 5,
    shield: 0,
    disarmed: true,
    color: "#d4afff",
    effect:
      "Traverse les tirs pendant 5 s. Armes et drones suspendus pendant la protection. Attention aux collisions.",
  },
} as const;
export type PhaseMode = keyof typeof phaseModes;
export const repairModes = {
  repair: {
    ...skills.repair,
    hull: 30,
    shield: 25,
    seconds: 0,
    color: "#82d7ff",
  },
  patch: {
    name: "Soudure express",
    hull: 60,
    shield: 0,
    seconds: 0,
    color: "#ffb363",
    effect:
      "Restaure immédiatement 60 points de coque. Le bouclier reste inchangé.",
  },
  weave: {
    name: "Régénération",
    hull: 42,
    shield: 30,
    seconds: 6,
    color: "#68ffbd",
    effect:
      "Pendant 6 s, restaure 7 points de coque et 5 de bouclier par seconde, même sous le feu.",
  },
} as const;
export type RepairMode = keyof typeof repairModes;
export const jamModes = {
  jam: { ...skills.jam, seconds: 4, delay: 4, clear: true, color: "#85ddff" },
  purge: {
    name: "Onde de purge",
    effect:
      "Dissipe les projectiles hostiles pendant 6 s. Les lasers restent actifs.",
    seconds: 6,
    delay: 0,
    clear: true,
    color: "#ff9dce",
  },
  silence: {
    name: "Silence radio",
    effect:
      "Coupe les lasers et retarde les tirs de 8 s. Les projectiles en vol restent dangereux.",
    seconds: 8,
    delay: 8,
    clear: false,
    color: "#ffd077",
  },
} as const;
export type JamMode = keyof typeof jamModes;
export const siphonModes = {
  salvage: { ...skills.salvage, shield: 45, missiles: 2, color: "#68efce" },
  capacitor: {
    name: "Condensateur",
    effect: "Récupère 85 points de bouclier sans ajouter de missile.",
    shield: 85,
    missiles: 0,
    color: "#77cbff",
  },
  stock: {
    name: "Réarmement",
    effect: "Récupère 4 missiles sans recharger le bouclier.",
    shield: 0,
    missiles: 4,
    color: "#ffad64",
  },
} as const;
export type SiphonMode = keyof typeof siphonModes;
export type Variant =
  RuptureMode | PhaseMode | RepairMode | JamMode | SiphonMode;
export function isSiphon(mode: Variant): mode is SiphonMode {
  return Object.hasOwn(siphonModes, mode);
}
export function siphonMode(bank: Pick<Legacy, "siphon">): SiphonMode {
  return bank.siphon === "capacitor" || bank.siphon === "stock"
    ? bank.siphon
    : "salvage";
}
export function isJam(mode: Variant): mode is JamMode {
  return Object.hasOwn(jamModes, mode);
}
export function jamMode(bank: Pick<Legacy, "jammer">): JamMode {
  return bank.jammer === "purge" || bank.jammer === "silence"
    ? bank.jammer
    : "jam";
}
export function isRepair(mode: Variant): mode is RepairMode {
  return Object.hasOwn(repairModes, mode);
}
export function repairMode(bank: Pick<Legacy, "nano">): RepairMode {
  return bank.nano === "patch" || bank.nano === "weave" ? bank.nano : "repair";
}
export const masteries = {
  salvage: {
    key: "siphon",
    current: siphonMode,
    options: ["salvage", "capacitor", "stock"],
  },
  jam: {
    key: "jammer",
    current: jamMode,
    options: ["jam", "purge", "silence"],
  },
  rupture: {
    key: "rupture",
    current: ruptureMode,
    options: ["base", "burst", "sustain"],
  },
  phase: {
    key: "phaseShift",
    current: phaseMode,
    options: ["phase", "refract", "veil"],
  },
  repair: {
    key: "nano",
    current: repairMode,
    options: ["repair", "patch", "weave"],
  },
} as const;
export type MasterySkill = keyof typeof masteries;
export function hasVariants(skill: Skill): skill is MasterySkill {
  return Object.hasOwn(masteries, skill);
}
export function isPhase(mode: Variant): mode is PhaseMode {
  return Object.hasOwn(phaseModes, mode);
}
export function phaseMode(bank: Pick<Legacy, "phaseShift">): PhaseMode {
  return bank.phaseShift === "refract" || bank.phaseShift === "veil"
    ? bank.phaseShift
    : "phase";
}
// Each mastery has an independent point. Its classic mode keeps that point in reserve.
export function ownsMastery(bank: Legacy, skill: MasterySkill = "rupture") {
  const { key, current } = masteries[skill];
  return bank[key] === current(bank);
}
export function masteryOf(mode: Variant) {
  return isSiphon(mode)
    ? "salvage"
    : isJam(mode)
      ? "jam"
      : isRepair(mode)
        ? "repair"
        : isPhase(mode)
          ? "phase"
          : "rupture";
}
export function assignVariant(bank: Legacy, mode: Variant): Legacy {
  const skill = masteryOf(mode);
  const { key, current, options } = masteries[skill];
  if (!options.some((option) => option === mode) || !learned(bank, skill))
    return bank;
  if (mode === current(bank))
    return bank.equipped === skill ? bank : equip(bank, skill);
  const cost = ownsMastery(bank, skill) ? 0 : masteryCost;
  if (bank.credits < cost) return bank;
  return {
    ...bank,
    [key]: mode,
    equipped: skill,
    credits: bank.credits - cost,
  };
}
export function assignRupture(bank: Legacy, mode: RuptureMode) {
  return Object.hasOwn(ruptureModes, mode) ? assignVariant(bank, mode) : bank;
}
export function activeSkill(bank: Legacy) {
  return bank.equipped && learned(bank, bank.equipped)
    ? bank.equipped
    : undefined;
}
export function skillInfo(
  skill: Skill,
  bank: Pick<Legacy, "rupture" | "phaseShift" | "nano" | "jammer" | "siphon">,
) {
  if (skill === "salvage") return siphonModes[siphonMode(bank)];
  if (skill === "jam") return jamModes[jamMode(bank)];
  if (skill === "repair") return repairModes[repairMode(bank)];
  if (skill === "phase") return phaseModes[phaseMode(bank)];
  return ruptureModes[ruptureMode(bank)];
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
