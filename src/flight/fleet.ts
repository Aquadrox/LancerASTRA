import { vanguardDrive } from "./thruster";

export const fleet = {
  vanguard: {
    code: "AX-01",
    name: "Vanguard",
    role: "Chasseur polyvalent",
    detail:
      "Son bouclier renforcé et sa longue poussée pardonnent les approches frontales.",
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
} as const;
export type Craft = keyof typeof fleet;
export const craftIds = Object.keys(fleet) as Craft[];
export const craftOf = (id?: Craft) => fleet[id ?? "vanguard"];
