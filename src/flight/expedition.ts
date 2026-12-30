import { vanguardDrive } from "./thruster";
import { random } from "./random";

export const zones = [
  "Périphérie",
  "Frontière",
  "Zone contestée",
  "Espace interdit",
  "Cœur de la Fracture",
];
const systems = [
  "Oris",
  "Nacre",
  "Silex",
  "Altaïr",
  "Éridan",
  "Véga",
  "Talos",
  "Umbra",
  "Rhô",
  "Hélix",
  "Éos",
  "Ombelle",
  "Nysa",
  "Calypso",
  "Zénith",
  "Némésis",
];
export const anomalies = [
  "Poussière froide",
  "Orage ionique",
  "Faille thermique",
  "Dérive magnétique",
];
export const effects = [
  "Chaleur des armes −20 %",
  "Régénération du bouclier divisée par deux",
  "Dégâts et chaleur des armes +25 %",
  "Verrouillage des missiles deux fois plus rapide",
];
export type Sector = {
  name: string;
  level: number;
  danger: boolean;
  anomaly: number;
  credits: number;
  count: number;
  boss: boolean;
  formation: number;
  angle: number;
};
export const tiers = [
  "Commun",
  "Inhabituel",
  "Rare",
  "Épique",
  "Légendaire",
  "Ancestral",
];
export const modules = [
  {
    name: "Arc électrique",
    effect: " % de dégâts des armes",
    link: 1,
    combo: "Arc en chaîne · 40 % des dégâts touchent une seconde cible",
  },
  { name: "Surcharge", effect: " % de cadence de tir", link: 0, combo: "" },
  {
    name: "Essaim médical",
    effect: " pts de coque après chaque combat",
    link: 3,
    combo: "Drones de secours · +6 de coque par cible détruite",
  },
  {
    name: "Barrière",
    effect: " % de régénération du bouclier",
    link: 2,
    combo: "",
  },
  {
    name: "Cryocircuit",
    effect: " % de dissipation thermique",
    link: 5,
    combo: "Moteur polaire · −50 % de délai après épuisement",
  },
  {
    name: "Accumulateur",
    effect: " % de réserve de postcombustion",
    link: 4,
    combo: "",
  },
  {
    name: "Ogives",
    effect: " % de dégâts des missiles",
    link: 7,
    combo: "Double charge · +2 missiles à chaque saut",
  },
  {
    name: "Blindage",
    effect: " % de résistance aux dégâts",
    link: 6,
    combo: "",
  },
];
export type Card = { id: number; tier: number };
export function strength({ id, tier }: Card) {
  return Math.round(
    [15, 20, 26, 34, 42, 55][tier] * [1, 1, 0.6, 2, 1.5, 2, 3, 0.65][id],
  );
}
export const relic = (tier: number) =>
  tier === 4
    ? "+4 de coque par cible détruite"
    : tier === 5
      ? "+30 % de dégâts, +40 % de chaleur"
      : "";
export const upgrades = [
  { name: "Optique", effect: "+5 % de dégâts par rang" },
  { name: "Plaques", effect: "−4 % de dégâts subis par rang" },
  { name: "Radiateur", effect: "−0,4 s de refroidissement par rang" },
];
export type Legacy = {
  credits: number;
  ranks: number[];
  extracts: number;
  wins: number;
};
export const freshLegacy = (): Legacy => ({
  credits: 0,
  ranks: [0, 0, 0],
  extracts: 0,
  wins: 0,
});
export const price = (rank: number) => 100 * (rank + 1);
export function buy(bank: Legacy, id: number): Legacy {
  const rank = bank.ranks[id];
  if (rank === undefined || rank >= 4 || bank.credits < price(rank))
    return bank;
  return {
    ...bank,
    credits: bank.credits - price(rank),
    ranks: bank.ranks.map((v, i) => v + Number(i === id)),
  };
}
export type Run = {
  seed: number;
  path: Sector[];
  phase: "choice" | "map" | "combat";
  cards: Card[];
  hull: number;
  missiles: number;
  cargo: number;
  kills: number;
  time: number;
};
export function createRun(seed: number): Run {
  return {
    seed,
    path: [],
    phase: "choice",
    cards: [],
    hull: 100,
    missiles: 6,
    cargo: 0,
    kills: 0,
    time: 0,
  };
}
// Separate streams keep encounters stable when the pilot chooses a different module.
function stream(seed: number, index: number) {
  let n = (seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  return random(n ^ (n >>> 15));
}
export function destinations(run: Run): Sector[] {
  const level = run.path.length;
  if (level >= zones.length) return [];
  const final = level === zones.length - 1;
  const rng = stream(run.seed, level);
  const start = Math.floor(rng() * systems.length);
  const anomaly = Math.floor(rng() * anomalies.length);
  return (final ? [true] : [false, true]).map((danger, i) => ({
    name: final
      ? "Fracture"
      : systems[(start + i * 7) % systems.length] +
        " " +
        (10 + Math.floor(rng() * 90)),
    level,
    danger,
    anomaly: (anomaly + i * (1 + Math.floor(rng() * 3))) % anomalies.length,
    credits: Math.round(
      [100, 150, 200, 300, 500][level] * (danger && !final ? 1.65 : 1),
    ),
    count: Math.min(3, 2 + i + Math.floor(level / 2)),
    boss: final || danger || level === 3,
    formation: Math.floor(rng() * 1000000),
    angle: (rng() - 0.5) * 2.5,
  }));
}
export function offers(run: Run): Card[] {
  const last = run.path.at(-1);
  const rng = stream(
    run.seed,
    10 + run.path.length * 2 + Number(!!last?.danger),
  );
  const ids = modules
    .map((_, i) => i)
    .filter((i) => !run.cards.some((c) => c.id === i));
  return Array.from({ length: 3 }, () => {
    const id = ids.splice(Math.floor(rng() * ids.length), 1)[0];
    const roll = rng() + run.path.length * 0.06 + (last?.danger ? 0.1 : 0);
    const tier = [0.45, 0.75, 0.98, 1.15, 1.29].filter((t) => roll >= t).length;
    return { id, tier };
  });
}
export function build(cards: Card[], bank: Legacy) {
  const val = (id: number) => {
    const card = cards.find((c) => c.id === id);
    return card ? strength(card) : 0;
  };
  const pair = (a: number) => !!val(a) && !!val(a + 1);
  const ancient = cards.filter((c) => c.tier === 5).length;
  return {
    damage: 1 + val(0) / 100 + bank.ranks[0] * 0.05 + ancient * 0.3,
    rate: 1 + val(1) / 100,
    repair: val(2),
    regen: 1 + val(3) / 100,
    cooling: 1 + val(4) / 100,
    missile: 1 + val(6) / 100,
    heat: 1 + ancient * 0.4,
    resistance: 1 - val(7) / 100 - bank.ranks[1] * 0.04,
    chain: pair(0),
    leech: (pair(2) ? 6 : 0) + 4 * cards.filter((c) => c.tier === 4).length,
    extra: pair(6) ? 2 : 0,
    drive: {
      ...vanguardDrive,
      capacity: vanguardDrive.capacity * (1 + val(5) / 100),
      cooldownSeconds: (3 - bank.ranks[2] * 0.4) * (pair(4) ? 0.5 : 1),
    },
  };
}
export type Loadout = ReturnType<typeof build>;
export function choose(run: Run, index: number): Run {
  if (run.phase !== "choice") return run;
  const card = offers(run)[index];
  return card ? { ...run, phase: "map", cards: [...run.cards, card] } : run;
}
export function depart(run: Run, index: number): Run {
  const sector = destinations(run)[index];
  return run.phase === "map" && sector
    ? { ...run, phase: "combat", path: [...run.path, sector] }
    : run;
}
export type Report = {
  outcome: "lost" | "extract" | "win";
  run: Run;
  income: number;
};
export function settle(run: Run, bank: Legacy, lost: boolean) {
  const win = !lost && run.path.length === zones.length;
  const income = lost ? Math.floor(run.cargo * 0.2) : run.cargo;
  const report: Report = {
    outcome: lost ? "lost" : win ? "win" : "extract",
    run,
    income,
  };
  return {
    report,
    bank: {
      ...bank,
      credits: bank.credits + income,
      extracts: bank.extracts + Number(!lost),
      wins: bank.wins + Number(win),
    },
  };
}
