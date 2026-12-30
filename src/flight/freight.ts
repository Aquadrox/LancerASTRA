import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { ShipState } from "./model";
import type { Legacy } from "./expedition";

export const ports = {
  khepri: {
    name: "Station Khepri",
    pos: new V(0, 0, -94),
    radius: 102,
    cargo: "Cellules énergétiques",
    units: 8,
    reward: 70,
    to: "nacre",
  },
  nacre: {
    name: "Raffinerie de Nacre",
    pos: new V(0, 0, 1870),
    radius: 102,
    cargo: "Alliages",
    units: 5,
    reward: 85,
    to: "khepri",
  },
} as const;
export type Port = keyof typeof ports;
export const refinery = { pos: new V(0, 0, 2050), radius: 148 };
export type Freight = { from: Port; phase: "offer" | "loaded" | "free" };
export function destination(f: Freight) {
  return ports[f.phase === "offer" ? f.from : ports[f.from].to];
}
export function switchPort(f: Freight): Freight {
  if (f.phase === "loaded") return f;
  return { ...f, phase: f.phase === "free" ? "offer" : "free" };
}
// All dock operations require a fresh interaction. Hand in the outgoing manifest
// before offering the return leg, so repeated presses cannot sell the same cargo.
export function interact(ship: ShipState, bank: Legacy) {
  const f = ship.freight;
  if (!f || !ship.dockable || ship.hull <= 0) return;
  const origin = ports[f.from];
  const payout = f.phase === "loaded" ? origin.reward : 0;
  ship.freight =
    f.phase === "offer"
      ? { from: f.from, phase: "loaded" }
      : { from: origin.to, phase: "offer" };
  ship.throttle = 0;
  ship.vel.setAll(0);
  if (f.phase === "offer") {
    ship.q.copyFromFloats(
      0,
      f.from === "khepri" ? 0 : 1,
      0,
      f.from === "khepri" ? 1 : 0,
    );
    ship.spin.setAll(0);
    ship.bank = 0;
  }
  return {
    payout,
    bank: payout
      ? {
          ...bank,
          credits: bank.credits + payout,
          deliveries: (bank.deliveries ?? 0) + 1,
        }
      : bank,
  };
}
