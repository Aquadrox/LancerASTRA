import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { ShipState } from "./model";
import type { Legacy } from "./expedition";
import { gates, reward, leaveLane } from "./lane";
import {
  canRead,
  echoes,
  nextEcho,
  otherEcho,
  readEcho,
  type Echo,
} from "./echo";
import { craftIds } from "./fleet";
import { workshopOf } from "./equipment";
export const ports = {
  khepri: {
    name: "Station Khepri",
    short: "Khepri",
    faction: "Ligue de Khepri",
    pos: new V(0, 0, -94),
    radius: 102,
    cargo: "Cellules énergétiques",
    units: 8,
    reward: 70,
    base: 30,
    to: "nacre",
  },
  nacre: {
    name: "Raffinerie de Nacre",
    short: "Nacre",
    faction: "Forges de Nacre",
    pos: new V(0, 0, 1870),
    radius: 102,
    cargo: "Alliages",
    units: 5,
    reward: 85,
    base: 42,
    to: "khepri",
  },
} as const;
export type Port = keyof typeof ports;
export const portIds = Object.keys(ports) as Port[];
export const refinery = { pos: new V(0, 0, 2050), radius: 148 };
export const wreck = {
  name: "Épave de l’Aurore",
  pos: new V(-415, 168, 902),
  radius: 95,
};
export type Market = { stock: number; imports: number; trust: number };
export type Economy = Record<Port, Market>;
export type Order = { units: number; paid: number; price: number };
export type Freight = {
  from: Port;
  lane?: boolean;
  scans?: number;
  armed?: boolean;
  synced?: number;
  detour?: boolean;
  echo?: Echo;
  discovered?: boolean;
  salvaged?: boolean;
} & (
  | { phase: "offer" | "loaded" | "free"; order?: never }
  | { phase: "trade"; order: Order }
);
export function market(bank: Legacy, p: Port): Market {
  return bank.economy?.[p] ?? { stock: 24, imports: 0, trust: 0 };
}
export function rank(trust: number) {
  return trust < 0
    ? "Méfiance"
    : trust >= 5
      ? "Allié"
      : trust >= 2
        ? "Partenaire"
        : "Neutre";
}
export const discount = (trust: number) =>
  trust < 0 ? -3 : trust >= 5 ? 4 : trust >= 2 ? 2 : 0;
export function rates(bank: Legacy, from: Port) {
  const a = market(bank, from),
    p = ports[from],
    b = market(bank, p.to);
  const buy = p.base + Math.floor((24 - a.stock) / 3) - discount(a.trust);
  const sell =
    p.base + (from === "khepri" ? 17 : 22) - Math.floor(b.imports / 3);
  return { buy, sell, margin: sell - buy };
}
export function quote(ship: ShipState, bank: Legacy) {
  const from = ship.freight!.from;
  const { buy, sell, margin } = rates(bank, from);
  const stock = market(bank, from).stock;
  const max = Math.min(stock, ship.specs.hold, Math.floor(bank.credits / buy));
  return { max, buy, sell, margin, stock };
}
export function destination(f: Freight) {
  if (f.detour) return f.echo ? echoes[f.echo] : wreck;
  return ports[f.phase === "offer" ? f.from : ports[f.from].to];
}
export function switchPort(f: Freight, bank?: Legacy): Freight {
  if (f.detour && f.echo && f.echo !== "cache" && bank?.aurore && !bank.survey)
    return { ...f, echo: otherEcho(f.echo) };
  if (f.detour) return { ...f, detour: false, echo: undefined };
  if (f.phase === "loaded" || f.phase === "trade") return f;
  const { lane, scans, armed, synced, ...rest } = f;
  return { ...rest, phase: f.phase === "free" ? "offer" : "free" };
}
export function units(f: Freight) {
  return f.phase === "trade"
    ? f.order.units
    : f.phase === "loaded"
      ? ports[f.from].units
      : 0;
}
export function payment(f: Freight) {
  return f.phase === "trade"
    ? f.order.units * f.order.price
    : f.phase === "loaded"
      ? ports[f.from].reward
      : 0;
}
export function reputation(f: Freight) {
  return f.phase === "loaded" ? 2 : f.phase === "trade" ? 1 : 0;
}
function stop(ship: ShipState) {
  ship.throttle = 0;
  ship.vel.setAll(0);
  ship.spin.setAll(0);
  ship.bank = 0;
}
function depart(ship: ShipState, from: Port) {
  stop(ship);
  ship.q.copyFromFloats(
    0,
    from === "khepri" ? 0 : 1,
    0,
    from === "khepri" ? 1 : 0,
  );
}
function markets(bank: Legacy): Economy {
  return { khepri: market(bank, "khepri"), nacre: market(bank, "nacre") };
}
// One lot per trip. Price is locked at dispatch so the displayed margin is guaranteed.
export function purchase(
  ship: ShipState,
  bank: Legacy,
  count: number,
): Result | undefined {
  const f = ship.freight;
  if (
    ship.nav ||
    ship.haul ||
    !f ||
    f.detour ||
    f.phase !== "offer" ||
    !ship.dockable ||
    ship.hull <= 0 ||
    !Number.isSafeInteger(count)
  )
    return;
  const { buy, sell, max } = quote(ship, bank);
  if (count < 1 || count > max) return;
  const economy = markets(bank),
    a = economy[f.from];
  economy[f.from] = { ...a, stock: a.stock - count };
  const paid = count * buy;
  ship.freight = {
    ...f,
    phase: "trade",
    order: { units: count, paid, price: sell },
  };
  depart(ship, f.from);
  return {
    bank: { ...bank, economy, credits: bank.credits - paid },
    payout: 0,
  };
}
export function deliver(
  bank: Legacy,
  from: Port,
  amount: number,
  trust: number,
): Legacy {
  const economy = markets(bank),
    to = ports[from].to;
  // Local production consumes imports on each completed haul. Empty flights never advance it.
  for (const id of portIds) {
    const m = economy[id];
    economy[id] = {
      ...m,
      stock: Math.min(24, m.stock + 4),
      imports: Math.max(0, m.imports - 5),
    };
  }
  const dest = economy[to];
  dest.trust = Math.min(10, dest.trust + trust);
  dest.imports = Math.min(30, dest.imports + amount);
  dest.stock = Math.min(24, dest.stock + Math.ceil(amount / 2));
  return { ...bank, economy };
}
function settleFreight(bank: Legacy, f: Freight): Legacy {
  return {
    ...deliver(bank, f.from, units(f), reputation(f)),
    mira: bank.mira ?? ports[f.from].to,
    credits: bank.credits + payment(f),
    deliveries: (bank.deliveries ?? 0) + 1,
  };
}
export function divert(ship: ShipState, bank?: Legacy) {
  const f = ship.freight;
  if (ship.nav || ship.haul || ship.courier?.escort || !f || ship.hull <= 0)
    return false;
  const echo =
    f.salvaged && bank && !f.detour ? nextEcho(ship, bank) : undefined;
  if (!f.detour && !echo && (!f.discovered || f.salvaged)) return false;
  leaveLane(ship);
  ship.freight = { ...ship.freight!, detour: !f.detour, echo };
  return true;
}
export type Result = {
  bank: Legacy;
  payout: number;
  calibrated?: number;
  found?: string;
};
export function calibrationBonus(bank: Legacy, f: Freight) {
  return bank.deliveries && !bank.laneMapped && f.scans === gates.length
    ? reward(f)
    : 0;
}
export function interact(
  ship: ShipState,
  bank: Legacy,
  sellArchive = false,
): Result | undefined {
  const f = ship.freight;
  if (
    ship.nav ||
    ship.haul ||
    !f ||
    (!ship.dockable && !canRead(ship)) ||
    ship.hull <= 0
  )
    return;
  if (f.detour && f.echo) {
    const change = readEcho(f, bank, sellArchive);
    if (!change) return;
    if (ship.dockable) stop(ship);
    ship.freight = change.flight;
    return change.result;
  }
  if (sellArchive) return;
  if (f.detour) {
    if (!f.discovered || f.salvaged || bank.aurore) return;
    stop(ship);
    ship.freight = { ...f, salvaged: true, detour: false };
    const w = workshopOf(bank);
    const own = w.owned.ion ?? 0;
    const full = own >= craftIds.length;
    const workshop = full ? w : { ...w, owned: { ...w.owned, ion: own + 1 } };
    return {
      bank: {
        ...bank,
        workshop,
        aurore: true,
        credits: bank.credits + (full ? 90 : 0),
      },
      payout: 0,
      found: full
        ? "Pièces recyclées · +90 CR"
        : "Canon ionique récupéré · Atelier",
    };
  }
  if (f.phase === "offer") {
    if (ports[f.from].units > ship.specs.hold) return;
    ship.freight = { ...f, phase: "loaded" };
    depart(ship, f.from);
    return { payout: 0, bank };
  }
  const payout = payment(f);
  const { order, lane, scans, armed, synced, ...rest } = f;
  ship.freight = { ...rest, from: ports[f.from].to, phase: "offer" };
  stop(ship);
  const next = payout ? settleFreight(bank, f) : bank;
  const bonus = calibrationBonus(bank, f);
  if (bonus)
    return {
      payout,
      calibrated: bonus,
      bank: {
        ...next,
        laneMapped: true,
        credits: next.credits + bonus,
      },
    };
  return { payout, bank: next };
}
