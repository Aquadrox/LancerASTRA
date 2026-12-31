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
} as const;
export type Craft = keyof typeof fleet;
export const craftIds = Object.keys(fleet) as Craft[];
export const craftOf = (id?: Craft) => fleet[id ?? "vanguard"];
