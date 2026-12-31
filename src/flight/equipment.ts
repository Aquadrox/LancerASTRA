import { allCraft, hangar, craftIds, craftOf, type Craft } from "./fleet";
import type { Legacy } from "./expedition";

export const slots = { reactor: "Réacteur", laser: "Laser", cannon: "Canon" };
export type Slot = keyof typeof slots;
export const slotIds = Object.keys(slots) as Slot[];

type PartBase = {
  name: string;
  price: number;
  mass: number;
  description: string;
};
type Reactor = PartBase & {
  slot: "reactor";
  connector: "M" | "S";
  output: number;
  reserve: number;
  recharge: number;
  boost: number;
  cooldown: number;
};
export type Weapon = PartBase & {
  slot: "laser" | "cannon";
  mount: "Léger" | "Moyen";
  power: number;
  thermal: number;
  damage: number;
  interval: number;
  speed: number;
  heat: number;
  tint: "laser" | "shell" | "prism" | "ruby" | "ion" | "siege";
};
export type Part = Reactor | Weapon;
export const catalogue = {
  coreM: {
    slot: "reactor",
    name: "Atlas M",
    connector: "M",
    price: 0,
    mass: 22,
    output: 90,
    reserve: 0,
    recharge: 0,
    boost: 0,
    cooldown: 0,
    description:
      "Réacteur de série des coques à connecteur M. Alimente les deux armes standard.",
  },
  cruise: {
    slot: "reactor",
    name: "Horizon M",
    connector: "M",
    price: 120,
    mass: 25,
    output: 110,
    reserve: 38,
    recharge: 2,
    boost: -10,
    cooldown: 0.3,
    description:
      "Longue poussée de croisière au prix d’une vitesse de pointe réduite.",
  },
  forge: {
    slot: "reactor",
    name: "Forge M",
    connector: "M",
    price: 180,
    mass: 28,
    output: 138,
    reserve: -15,
    recharge: 4,
    boost: 20,
    cooldown: 0.2,
    description:
      "Alimente les armes de siège. Réserve réduite et recharge accélérée.",
  },
  coreS: {
    slot: "reactor",
    name: "Pulse S",
    connector: "S",
    price: 0,
    mass: 14,
    output: 82,
    reserve: 0,
    recharge: 0,
    boost: 0,
    cooldown: 0,
    description: "Réacteur compact de série du Sillage.",
  },
  impulse: {
    slot: "reactor",
    name: "Éclair S",
    connector: "S",
    price: 105,
    mass: 16,
    output: 92,
    reserve: -10,
    recharge: 5,
    boost: 36,
    cooldown: -0.2,
    description: "Poussée brève et puissante pour rompre le contact.",
  },
  relay: {
    slot: "reactor",
    name: "Relais S",
    connector: "S",
    price: 145,
    mass: 19,
    output: 112,
    reserve: 16,
    recharge: -2,
    boost: -15,
    cooldown: 0.1,
    description: "Réserve et puissance accrues. Recharge plus lente.",
  },
  twin: {
    slot: "laser",
    name: "Laser double",
    mount: "Léger",
    price: 0,
    mass: 10,
    power: 40,
    thermal: 28,
    damage: 7,
    interval: 0.135,
    speed: 940,
    heat: 5.7,
    tint: "laser",
    description: "Deux faisceaux synchronisés. Profil standard polyvalent.",
  },
  prism: {
    slot: "laser",
    name: "Prisme",
    mount: "Léger",
    price: 70,
    mass: 8,
    power: 30,
    thermal: 20,
    damage: 6,
    interval: 0.15,
    speed: 1180,
    heat: 3.7,
    tint: "prism",
    description:
      "Impulsions violettes à longue portée. Moins de dégâts, moins de chauffe.",
  },
  ruby: {
    slot: "laser",
    name: "Rubis",
    mount: "Léger",
    price: 115,
    mass: 14,
    power: 65,
    thermal: 45,
    damage: 10,
    interval: 0.14,
    speed: 800,
    heat: 8.6,
    tint: "ruby",
    description:
      "Double émission rouge à courte portée. Surveille la chaleur en rafale.",
  },
  heavy: {
    slot: "cannon",
    name: "Canon lourd",
    mount: "Léger",
    price: 0,
    mass: 14,
    power: 38,
    thermal: 24,
    damage: 23,
    interval: 0.43,
    speed: 525,
    heat: 13,
    tint: "shell",
    description:
      "Canon de série à recul compensé. Compatible avec les supports légers.",
  },
  ion: {
    slot: "cannon",
    name: "Canon ionique",
    mount: "Léger",
    price: 90,
    mass: 12,
    power: 50,
    thermal: 31,
    damage: 19,
    interval: 0.28,
    speed: 795,
    heat: 10,
    tint: "ion",
    description: "Projectiles rapides à cadence élevée pour les cibles agiles.",
  },
  siege: {
    slot: "cannon",
    name: "Canon de siège",
    mount: "Moyen",
    price: 155,
    mass: 25,
    power: 76,
    thermal: 46,
    damage: 64,
    interval: 0.7,
    speed: 470,
    heat: 28,
    tint: "siege",
    description:
      "Obus lourds et fort recul. Nécessite un support moyen et un réacteur puissant.",
  },
} as const satisfies Record<string, Part>;
export type PartId = keyof typeof catalogue;
export const partIds = Object.keys(catalogue) as PartId[];
export const part = (id: PartId): Part => catalogue[id];
export type Kit = Record<Slot, PartId>;
export const limits = {
  astre: { connector: "M", mount: "Léger", mass: 60, thermal: 81 },
  spectre: { connector: "S", mount: "Léger", mass: 49, thermal: 76 },
  rempart: { connector: "M", mount: "Moyen", mass: 85, thermal: 106 },
  alcyon: { connector: "M", mount: "Léger", mass: 58, thermal: 78 },
  orage: { connector: "M", mount: "Moyen", mass: 72, thermal: 94 },
  cormoran: { connector: "M", mount: "Léger", mass: 76, thermal: 80 },
  vanguard: { connector: "M", mount: "Moyen", mass: 66, thermal: 84 },
  sillage: { connector: "S", mount: "Léger", mass: 44, thermal: 70 },
} as const;
export const standard = (craft: Craft): Kit => ({
  reactor: craft === "sillage" || craft === "spectre" ? "coreS" : "coreM",
  laser: "twin",
  cannon: "heavy",
});
export type Workshop = {
  kits: Record<Craft, Kit>;
  owned: Partial<Record<PartId, number>>;
};
export function starter(): Workshop {
  const kits = {} as Workshop["kits"];
  const owned: Workshop["owned"] = { prism: 1 };
  for (const id of craftIds) {
    kits[id] = standard(id);
    for (const piece of Object.values(kits[id]))
      owned[piece] = (owned[piece] ?? 0) + 1;
  }
  return { kits, owned };
}

export function inspectKit(craft: Craft, kit: Kit) {
  const cap = limits[craft];
  const reactor = part(kit.reactor),
    laser = part(kit.laser),
    cannon = part(kit.cannon);
  if (
    reactor?.slot !== "reactor" ||
    laser?.slot !== "laser" ||
    cannon?.slot !== "cannon"
  )
    return;
  const mass = reactor.mass + laser.mass + cannon.mass;
  const power = laser.power + cannon.power;
  const thermal = laser.thermal + cannon.thermal;
  const problems: string[] = [];
  if (reactor.connector !== cap.connector)
    problems.push(
      "Connecteur " +
        cap.connector +
        " requis sur le " +
        craftOf(craft).name +
        ".",
    );
  if (cap.mount === "Léger" && [laser, cannon].some((p) => p.mount === "Moyen"))
    problems.push("Support moyen requis.");
  if (power > reactor.output)
    problems.push("Puissance manquante · " + (power - reactor.output) + " MW.");
  if (mass > cap.mass)
    problems.push("Charge dépassée de " + (mass - cap.mass) + " t.");
  if (thermal > cap.thermal)
    problems.push(
      "Refroidissement manquant · " + (thermal - cap.thermal) + " kW.",
    );
  const base = craftOf(craft).drive;
  const drive = {
    ...base,
    capacity: base.capacity + reactor.reserve,
    rechargePerSecond: base.rechargePerSecond + reactor.recharge,
    boostSpeed: base.boostSpeed + reactor.boost,
    cooldownSeconds: base.cooldownSeconds + reactor.cooldown,
  };
  return { drive, reactor, laser, cannon, power, mass, thermal, problems };
}
export function available(w: Workshop, id: PartId) {
  return (
    (w.owned[id] ?? 0) -
    allCraft.filter((c) => w.kits[c]?.[part(id).slot] === id).length
  );
}
export function validWorkshop(w: Workshop) {
  if (!w?.owned || !w.kits) return false;
  for (const craft of allCraft) {
    if (!craftIds.includes(craft) && !w.kits[craft]) continue;
    const kit = w.kits[craft];
    if (!kit || inspectKit(craft, kit)?.problems.length !== 0) return false;
  }
  return partIds.every(
    (id) => Number.isSafeInteger(w.owned[id] ?? 0) && available(w, id) >= 0,
  );
}
export function workshopOf(bank: Legacy) {
  let w = bank.workshop ?? starter();
  // Complete older saves with exactly one standard outfit for each new hull.
  for (const id of new Set([...craftIds, ...hangar(bank)])) {
    if (!w?.kits || !w.owned || w.kits[id]) continue;
    const owned = { ...w.owned },
      kit = standard(id);
    for (const piece of Object.values(kit))
      owned[piece] = (owned[piece] ?? 0) + 1;
    w = { kits: { ...w.kits, [id]: kit }, owned };
  }
  return w && validWorkshop(w) ? w : starter();
}
export function equipment(craft: Craft, kit?: Kit) {
  const checked = kit && inspectKit(craft, kit);
  return checked && !checked.problems.length
    ? checked
    : inspectKit(craft, standard(craft))!;
}
export function preview(bank: Legacy, craft: Craft, id: PartId) {
  const w = workshopOf(bank),
    item = part(id),
    old = w.kits[craft][item.slot];
  const kit = { ...w.kits[craft], [item.slot]: id };
  const check = inspectKit(craft, kit)!;
  const stock = available(w, id);
  const mounted = old === id;
  const cost = stock || mounted ? 0 : item.price;
  const reason =
    check.problems[0] ??
    (mounted
      ? "Déjà installé"
      : !stock && !item.price
        ? "Aucun exemplaire disponible."
        : cost > bank.credits
          ? "Il manque " + (cost - bank.credits) + " CR."
          : "");
  return { kit, check, stock, mounted, cost, old, reason };
}
export function install(bank: Legacy, craft: Craft, id: PartId): Legacy {
  if (!partIds.includes(id) || !hangar(bank).includes(craft)) return bank;
  const { kit, cost, reason } = preview(bank, craft, id);
  if (reason) return bank;
  const w = workshopOf(bank);
  const workshop = {
    kits: { ...w.kits, [craft]: kit },
    owned: cost ? { ...w.owned, [id]: (w.owned[id] ?? 0) + 1 } : w.owned,
  };
  if (!validWorkshop(workshop)) return bank;
  return { ...bank, credits: bank.credits - cost, workshop };
}

// A plan records part IDs only. Applying it never buys or transfers equipment.
export type Preset = "Série" | "A" | "B";
export function remember(
  bank: Legacy,
  craft: Craft,
  name: Exclude<Preset, "Série">,
): Legacy {
  if (!hangar(bank).includes(craft)) return bank;
  const kit = workshopOf(bank).kits[craft];
  return {
    ...bank,
    presets: {
      ...bank.presets,
      [craft]: { ...bank.presets?.[craft], [name]: { ...kit } },
    },
  };
}
export function configuration(bank: Legacy, craft: Craft, name: Preset) {
  if (!hangar(bank).includes(craft)) return;
  const w = workshopOf(bank);
  const kit =
    name === "Série" ? standard(craft) : bank.presets?.[craft]?.[name];
  if (!kit) return;
  const check = inspectKit(craft, kit);
  if (!check || check.problems.length) return;
  const changes = slotIds.filter((slot) => kit[slot] !== w.kits[craft][slot]);
  const missing = changes.find((slot) => available(w, kit[slot]) < 1);
  let reason = "";
  if (missing) {
    const other = hangar(bank).find((c) => w.kits[c][missing] === kit[missing]);
    reason =
      part(kit[missing]).name +
      (other
        ? " sur " + craftOf(other).name + ". Libère la pièce dans l’atelier."
        : " indisponible.");
  }
  return { kit, changes, reason };
}
export function applyConfiguration(
  bank: Legacy,
  craft: Craft,
  name: Preset,
): Legacy {
  const plan = configuration(bank, craft, name);
  if (!plan || !plan.changes.length || plan.reason) return bank;
  const w = workshopOf(bank);
  const workshop = { ...w, kits: { ...w.kits, [craft]: { ...plan.kit } } };
  return validWorkshop(workshop) ? { ...bank, workshop } : bank;
}
