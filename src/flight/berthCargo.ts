import { cargo, options, transact } from "./atlas";
import type { Legacy } from "./expedition";
import { calibrationBonus, interact, payment, ports, units } from "./freight";
import { cargoGoal, plotGoal, portName, station } from "./missions";
import type { ShipState } from "./model";

export type Consignment = {
  noriaTo?: "prism" | "echo";
  action: "deliver" | "sell" | "load" | "calibrate";
  cargo: string;
  count: number;
  destination: string;
  fee: number;
  bonus: number;
};

// A standing invitation. No expiry, reservation or automatic loading on approach.
export function noriaFreight(s: ShipState, b: Legacy): Consignment | undefined {
  if (b.network?.noria !== "saved" || s.courier?.escort) return;
  const here = station(s);
  if (here !== "prism" && here !== "echo") return;
  const load = s.haul;
  const delivering = load?.kind === "noria";
  if (delivering ? load.to !== here : cargo(s) > 0 || s.specs.hold < 6) return;
  const to = delivering ? load.to : here === "prism" ? "echo" : "prism";
  return {
    noriaTo: to,
    action: delivering ? "deliver" : "load",
    cargo: to === "echo" ? "Filtres ioniques" : "Cristaux bruts",
    count: 6,
    destination: portName(to),
    fee: delivering ? load.fee : 65,
    bonus: 0,
  };
}

// Only handle freight for this dock. A mission report or faction decision
// may be the primary cockpit service and must stay available separately.
export function consignment(s: ShipState, b: Legacy): Consignment | undefined {
  const here = station(s),
    f = s.freight;
  if (!f) return;
  if (here === "prism" || here === "echo")
    return s.moored ? noriaFreight(s, b) : undefined;
  if (here !== "forge" && here !== "outpost") return;
  const local = here === "forge" ? "nacre" : "khepri";
  const jobs = options(s, b);
  const canDeliver = jobs.some((o) => o.job === "deliver");
  if (s.haul) {
    if (s.haul.kind !== "ore" || !canDeliver) return;
    return {
      action: "deliver",
      cargo: "Minerai",
      count: 6,
      destination: "Nacre",
      fee: s.haul.fee,
      bonus: 0,
    };
  }
  const bonus = calibrationBonus(b, f);
  if (units(f)) {
    if (s.nav && !canDeliver) return;
    return {
      action: f.phase === "trade" ? "sell" : "deliver",
      cargo: ports[f.from].cargo,
      count: units(f),
      destination: ports[local].short,
      fee: payment(f),
      bonus,
    };
  }
  if (s.nav && !jobs.some((o) => o.job === "dock")) return;
  if (f.phase === "free" && bonus) {
    if (ports[f.from].to !== local) return;
    return {
      action: "calibrate",
      cargo: "Yuna",
      count: 0,
      destination: ports[local].short,
      fee: 0,
      bonus,
    };
  }
  const p = ports[local];
  if (p.units > s.specs.hold) return;
  return {
    action: "load",
    cargo: p.cargo,
    count: p.units,
    destination: ports[p.to].short,
    fee: p.reward,
    bonus: 0,
  };
}

// Recheck the displayed terms before mutating anything. In particular,
// a second click on "deliver" must never accept the next contract.
export function confirmConsignment(
  s: ShipState,
  b: Legacy,
  shown: Consignment,
) {
  const live = consignment(s, b);
  if (
    !live ||
    live.noriaTo !== shown.noriaTo ||
    live.action !== shown.action ||
    live.cargo !== shown.cargo ||
    live.count !== shown.count ||
    live.destination !== shown.destination ||
    live.fee !== shown.fee ||
    live.bonus !== shown.bonus
  )
    return;
  if (live.noriaTo) {
    if (live.action === "deliver") {
      s.haul = undefined;
      if (s.nav?.delivery) s.nav = { ...s.nav, delivery: undefined };
      return { ...b, credits: b.credits + live.fee };
    }
    s.haul = { kind: "noria", to: live.noriaTo, fee: live.fee };
    const goal = cargoGoal(s);
    if (goal && plotGoal(s, b, goal)) return b;
    s.haul = undefined;
    return;
  }
  if (live.action === "deliver" || live.action === "sell") {
    if (s.nav) return transact(s, b, "deliver");
    return interact(s, b)?.bank;
  }
  if (live.action === "calibrate") {
    const course = s.nav;
    s.nav = undefined;
    const result = interact(s, b);
    s.nav = course;
    return result?.bank;
  }
  // Empty arrivals and map visits normally require a separate "open dock".
  // Use the same transition before loading the explicitly chosen return leg.
  if (s.nav) b = transact(s, b, "dock");
  else if (s.freight?.phase === "free") {
    const result = interact(s, b);
    if (!result) return;
    b = result.bank;
  }
  return interact(s, b)?.bank;
}
