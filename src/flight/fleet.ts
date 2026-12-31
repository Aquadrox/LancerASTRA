import { vanguardDrive } from "./thruster";

export const fleet = {
  vanguard: {
    code: "AX-01",
    name: "Vanguard",
    role: "Chasseur polyvalent",
    detail:
      "Son bouclier renforcé et sa longue poussée pardonnent les approches frontales.",
    hold: 12,
    speed: 110,
    thrust: 78,
    turn: 1.82,
    strafe: 56,
    shield: 100,
    drive: vanguardDrive,
  },
  sillage: {
    code: "VX-02",
    name: "Sillage",
    role: "Intercepteur léger",
    detail:
      "Vire court et relance vite. Enchaîne les passes et esquive les salves pour ménager ton bouclier.",
    hold: 8,
    speed: 145,
    thrust: 109,
    turn: 2.38,
    strafe: 74,
    shield: 70,
    drive: {
      ...vanguardDrive,
      capacity: 78,
      costPerSecond: 36,
      rechargePerSecond: 17,
      cooldownSeconds: 2.2,
      boostSpeed: 260,
    },
  },
  cormoran: {
    code: "CT-03",
    name: "Cormoran",
    role: "Cargo blindé",
    detail:
      "Sa double soute et son bouclier lourd facilitent les longs trajets. Anticipe les virages et le freinage.",
    hold: 24,
    speed: 94,
    thrust: 64,
    turn: 1.42,
    strafe: 40,
    shield: 145,
    drive: {
      ...vanguardDrive,
      capacity: 152,
      costPerSecond: 34,
      rechargePerSecond: 12,
      cooldownSeconds: 3.6,
      boostSpeed: 180,
    },
  },
  orage: {
    code: "BM-04",
    name: "Orage",
    role: "Bombardier",
    detail:
      "En expédition, 12 missiles et des salves de trois au clic droit. Vise les cibles blindées et surveille tes réserves.",
    hold: 10,
    speed: 102,
    thrust: 69,
    turn: 1.55,
    strafe: 46,
    shield: 115,
    drive: {
      ...vanguardDrive,
      capacity: 112,
      costPerSecond: 36,
      rechargePerSecond: 14,
      cooldownSeconds: 3.1,
      boostSpeed: 196,
    },
  },
  rempart: {
    code: "FR-05",
    name: "Rempart",
    role: "Frégate",
    detail:
      "En expédition, le bouclier absorbe 40 % des dégâts de face. Garde la menace dans les 60° autour du nez.",
    hold: 16,
    speed: 88,
    thrust: 58,
    turn: 1.26,
    strafe: 34,
    shield: 170,
    drive: {
      ...vanguardDrive,
      capacity: 138,
      costPerSecond: 38,
      rechargePerSecond: 12,
      cooldownSeconds: 3.8,
      boostSpeed: 163,
    },
  },
  alcyon: {
    code: "PD-06",
    name: "Alcyon",
    role: "Porte-drones",
    detail:
      "En expédition, maintiens le clic gauche. Deux drones visent ta cible à moins de 420 m, même en surchauffe.",
    hold: 14,
    speed: 106,
    thrust: 72,
    turn: 1.64,
    strafe: 51,
    shield: 85,
    drive: {
      ...vanguardDrive,
      capacity: 94,
      costPerSecond: 32,
      rechargePerSecond: 15,
      cooldownSeconds: 2.8,
      boostSpeed: 202,
    },
  },
  astre: {
    code: "EX-08",
    name: "Astre",
    role: "Explorateur des glaces",
    detail:
      "Coque à double étrave de Lyr. Propulsion endurante, soute intermédiaire et réacteur moyen.",
    speed: 126,
    thrust: 86,
    turn: 1.88,
    strafe: 68,
    hold: 16,
    shield: 85,
    drive: {
      ...vanguardDrive,
      capacity: 144,
      rechargePerSecond: 21,
      cooldownSeconds: 2.4,
      boostSpeed: 216,
    },
  },
  spectre: {
    code: "SP-07",
    name: "Spectre",
    role: "Éclaireur furtif",
    detail:
      "Prototype des Veilleurs retrouvé dans la ceinture. Excellente translation et longue poussée, bouclier fragile.",
    hold: 9,
    speed: 138,
    thrust: 98,
    turn: 2.08,
    strafe: 83,
    shield: 65,
    drive: {
      ...vanguardDrive,
      capacity: 130,
      rechargePerSecond: 16,
      cooldownSeconds: 2.6,
      boostSpeed: 235,
    },
  },
} as const;
export type Craft = keyof typeof fleet;
export const allCraft = Object.keys(fleet) as Craft[];
export const craftIds: Craft[] = allCraft.filter(
  (c) => c !== "spectre" && c !== "astre",
);
type Legacy = import("./expedition").Legacy;
export const prices: Partial<Record<Craft, number>> = {
  sillage: 140,
  cormoran: 210,
  orage: 350,
  rempart: 480,
};
export const hangar = (b: Legacy) =>
  allCraft.filter(
    (id) =>
      id === "vanguard" ||
      b.ships?.includes(id) ||
      (id === "spectre" && b.network?.prototype),
  );
export function grant(b: Legacy, id: Craft): Legacy {
  if (hangar(b).includes(id)) return b;
  return { ...b, ships: [...(b.ships ?? []), id] };
}
export function buyHull(b: Legacy, id: Craft): Legacy {
  const price = prices[id];
  if (!price || b.credits < price || hangar(b).includes(id)) return b;
  return grant({ ...b, credits: b.credits - price }, id);
}
export const unlockHint = (id: Craft) =>
  id === "alcyon"
    ? "Mission · Refuge d’Umbra"
    : id === "spectre"
      ? "Indice · Balise du Voile"
      : id === "astre"
        ? "Secret · Glaces de Lyr"
        : prices[id] + " CR";
export const craftOf = (id?: Craft) => fleet[id ?? "vanguard"];

export const magazine = (craft?: Craft) => (craft === "orage" ? 12 : 6);
