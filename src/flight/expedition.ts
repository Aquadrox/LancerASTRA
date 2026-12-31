import { offer, premium, type Passage, type Parcel } from "./pax";
import { aboard, type Specialist } from "./crew";
import type { Survey } from "./echo";
import type { Economy, Port } from "./freight";
import {
  trees,
  has,
  learned,
  insurance,
  rankOf,
  bounty,
  type Skill,
  type Path,
} from "./talents";
export { buy } from "./talents";
import { magazine, type Craft } from "./fleet";
import {
  catalogue,
  equipment,
  workshopOf,
  type Kit,
  type Workshop,
} from "./equipment";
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
  mandate?: number;
  ace?: string;
  region?: import("./atlas").System;
  sentinel?: boolean;
  passage?: Passage;
  relay?: boolean;
  elite?: boolean;
  name: string;
  level: number;
  danger: boolean;
  anomaly: number;
  credits: number;
  count: number;
  boss: boolean;
  formation: number;
  angle: number;
  archive?: Skill;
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
export type Legacy = {
  pacts?: import("./pacts").Pacts;
  ships?: Craft[];
  scans?: import("./atlas").System[];
  sentinel?: boolean;
  missions?: import("./missions").Missions;
  network?: import("./atlas").Network;
  paxPaid?: Passage;
  pilotRescued?: boolean;
  laneMapped?: boolean;
  relayDelivered?: boolean;
  crew?: Specialist;
  workshop?: Workshop;
  presets?: Partial<Record<Craft, Partial<Record<"A" | "B", Kit>>>>;
  aurore?: boolean;
  survey?: Survey;
  economy?: Economy;
  mira?: Port;
  escorts?: number;
  delegated?: number;
  deliveries?: number;
  craft?: Craft;
  credits: number;
  ranks: number[];
  paths?: Path[];
  archives?: Skill[];
  equipped?: Skill;
  extracts: number;
  wins: number;
};
export const freshLegacy = (): Legacy => ({
  ships: [],
  credits: 0,
  ranks: trees.map(() => 0),
  extracts: 0,
  wins: 0,
});
export type Run = {
  fromRift?: boolean;
  passage?: Passage;
  parcel?: Parcel;
  crew?: Specialist;
  kit?: Kit;
  craft?: Craft;
  seed: number;
  relayLog?: boolean;
  recoveredSkills?: Skill[];
  path: Sector[];
  phase: "choice" | "map" | "combat";
  cards: Card[];
  hull: number;
  missiles: number;
  cargo: number;
  kills: number;
  time: number;
};
export function createRun(
  seed: number,
  craft: Craft = "vanguard",
  bank?: Legacy,
): Run {
  return {
    craft,
    ...(bank
      ? { crew: aboard(bank), kit: { ...workshopOf(bank).kits[craft] } }
      : {}),
    seed,
    path: [],
    phase: "choice",
    cards: [],
    hull: 100,
    missiles: magazine(craft),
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
export function destinations(run: Run, bank: Legacy = freshLegacy()): Sector[] {
  const level = run.path.length;
  if (level >= zones.length) return [];
  const final = level === zones.length - 1;
  const rng = stream(run.seed, level);
  // Stable separate stream so adding wrecks never rerolls the original routes.
  const scan = stream(run.seed, 40 + level);
  const available = trees
    .map((t) => t.skill)
    .filter(
      (skill) => !learned(bank, skill) && !run.recoveredSkills?.includes(skill),
    );
  const wreck = level === 0 ? 0 : Math.floor(scan() * 2);
  const archive = available[Math.floor(scan() * available.length)];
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
    elite: danger && !final,
    // At level zero the skill archive is always on the patrol route.
    ...(level === 0 && danger && run.crew === "noor" && !bank.relayDelivered
      ? { relay: true }
      : {}),
    archive: !final && i === wreck ? archive : undefined,
    anomaly: (anomaly + i * (1 + Math.floor(rng() * 3))) % anomalies.length,
    credits:
      bounty(
        Math.round(
          [100, 150, 200, 300, 500][level] * (danger && !final ? 1.65 : 1),
        ),
        bank,
      ) + (danger && run.crew === "pax" ? 25 : 0),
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
  const choices = Array.from({ length: 3 }, () => {
    const id = ids.splice(Math.floor(rng() * ids.length), 1)[0];
    const roll = rng() + run.path.length * 0.06 + (last?.danger ? 0.1 : 0);
    const tier = [0.45, 0.75, 0.98, 1.15, 1.29].filter((t) => roll >= t).length;
    return { id, tier };
  });
  // Guarantee a useful choice after an elite without rerolling IDs or routes.
  if (last?.elite && choices.every((c) => c.tier < 2))
    choices[last.formation % 3].tier = 2;
  return choices;
}
export function build(
  cards: Card[],
  bank: Legacy,
  craft: Craft = "vanguard",
  kit: Kit = workshopOf(bank).kits[craft],
) {
  return tune(cards, bank, equipment(craft, kit));
}

// The workshop also needs to compare hardware that cannot be installed yet.
export function tune(
  cards: Card[],
  bank: Legacy,
  { drive, laser, cannon }: ReturnType<typeof equipment>,
) {
  const crew = aboard(bank);
  const val = (id: number) => {
    const card = cards.find((c) => c.id === id);
    return card ? strength(card) : 0;
  };
  const pair = (a: number) => !!val(a) && !!val(a + 1);
  const cooldown =
    (drive.cooldownSeconds - bank.ranks[2] * 0.4) * (pair(4) ? 0.5 : 1);
  const ancient = cards.filter((c) => c.tier === 5).length;
  return {
    guns: [laser, cannon],
    ability:
      bank.equipped && learned(bank, bank.equipped) ? bank.equipped : undefined,
    lockSpeed: (1 + 0.1 * rankOf(bank, 3)) * (crew === "sol" ? 1.35 : 1),

    lure: has(bank, "magnet") ? 255 : 155,
    delay: has(bank, "screen") ? 1.5 : 0,
    strafe: has(bank, "strafe") ? 1.25 : 1,
    damage: 1 + val(0) / 100 + bank.ranks[0] * 0.05 + ancient * 0.3,
    rate: 1 + val(1) / 100 + (has(bank, "breech") ? 0.1 : 0),
    repair: val(2) + (crew === "noor" ? 8 : 0) + (has(bank, "weld") ? 8 : 0),
    regen: 1 + val(3) / 100 + (has(bank, "flux") ? 0.25 : 0),
    cooling: (1 + val(4) / 100) * (crew === "lio" ? 1.25 : 1),
    missile: 1 + val(6) / 100 + (has(bank, "payload") ? 0.2 : 0),
    heat: 1 + ancient * 0.4,
    resistance: 1 - val(7) / 100 - bank.ranks[1] * 0.04,
    chain: pair(0),
    leech: (pair(2) ? 6 : 0) + 4 * cards.filter((c) => c.tier === 4).length,
    extra: (pair(6) ? 2 : 0) + (has(bank, "salvo") ? 1 : 0),
    drive: {
      ...drive,
      capacity:
        drive.capacity * (1 + val(5) / 100 + (has(bank, "tank") ? 0.2 : 0)),
      cooldownSeconds:
        crew === "yuna"
          ? Math.max(Math.min(cooldown, 0.25), cooldown - 0.5)
          : cooldown,
    },
  };
}
export type Loadout = ReturnType<typeof build>;
export function choose(run: Run, index: number): Run {
  if (run.phase !== "choice") return run;
  const card = offers(run)[index];
  return card ? { ...run, phase: "map", cards: [...run.cards, card] } : run;
}
export function depart(
  run: Run,
  index: number,
  bank: Legacy = freshLegacy(),
): Run {
  const sector = destinations(run, bank)[index];
  if (run.phase !== "map" || !sector) return run;
  const { passage, ...rest } = run;
  if (passage && passage === offer(run, bank)) sector.passage = passage;
  return { ...rest, phase: "combat", path: [...run.path, sector] };
}
export function relayReward(bank: Legacy) {
  return workshopOf(bank).owned.cruise
    ? catalogue.cruise.price + " CR"
    : catalogue.cruise.name;
}
export type Report = {
  paxBonus?: number;
  reward?: string;
  outcome: "lost" | "extract" | "win";
  run: Run;
  income: number;
};
export function settle(run: Run, bank: Legacy, lost: boolean) {
  const win = !lost && run.path.length === zones.length;
  const paxBonus = lost ? 0 : premium(run, bank);
  const income = lost
    ? Math.floor((run.cargo * insurance(bank)) / 100)
    : run.cargo + paxBonus;
  const delivered =
    !lost && run.crew === "noor" && run.relayLog && !bank.relayDelivered;
  const reward = delivered ? relayReward(bank) : undefined;
  const workshop = delivered ? workshopOf(bank) : undefined;
  const bonus = workshop?.owned.cruise ? catalogue.cruise.price : 0;
  const report: Report = {
    ...(reward ? { reward } : {}),
    ...(paxBonus ? { paxBonus } : {}),
    outcome: lost ? "lost" : win ? "win" : "extract",
    run,
    income,
  };
  return {
    report,
    bank: {
      ...bank,
      ...(!lost && run.recoveredSkills?.length
        ? {
            archives: [
              ...new Set([...(bank.archives ?? []), ...run.recoveredSkills]),
            ],
          }
        : {}),
      ...(delivered ? { relayDelivered: true } : {}),
      ...(paxBonus && (run.parcel === 1 || run.parcel === 2)
        ? { paxPaid: run.parcel }
        : {}),
      ...(workshop && !bonus
        ? { workshop: { ...workshop, owned: { ...workshop.owned, cruise: 1 } } }
        : {}),
      ...(!lost && run.path.at(-1)?.sentinel ? { sentinel: true } : {}),
      credits: bank.credits + income + bonus,
      extracts: bank.extracts + Number(!lost),
      wins: bank.wins + Number(win),
    },
  };
}
