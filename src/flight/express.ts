import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { sites, network, type System } from "./atlas";
import {
  docks,
  station,
  plotGoal,
  portName,
  type Port,
  type Goal,
} from "./missions";
import type { ShipState } from "./model";
import type { Legacy } from "./expedition";

// The two public terminals are also the ends of the scheduled cargo loop.
// Keep only the departure port and clock in the save, never scene vectors.
const terminals: Record<System, [Port, Port]> = {
  khepri: ["outpost", "haven"],
  oris: ["mine", "anvil"],
  voile: ["prism", "echo"],
  lyr: ["ice", "fjord"],
  solis: ["solar", "dawn"],
  umbra: ["refuge", "night"],
};
export type Express = Readonly<{ from: Port; start: number; finish?: number }>;
export const expressFee = 45,
  expressBonus = 30;
const routes = new Map<Port, ReturnType<typeof build>>();
function build(from: Port, to: Port, system: System) {
  const a = sites[system][docks[from][1]].pos,
    b = sites[system][docks[to][1]].pos;
  const axis = b.subtract(a).normalize(),
    side = V.Cross(axis, V.Up()).normalize();
  const length = V.Distance(a, b);
  return {
    from,
    to,
    system,
    a,
    b,
    axis,
    side,
    length,
    up: V.Cross(side, axis),
    limit: 20 + Math.ceil(length / 2200),
  };
}
export function line(system: System, reverse = false) {
  const ends = terminals[system],
    from = ends[Number(reverse)],
    to = ends[Number(!reverse)];
  let leg = routes.get(from);
  if (!leg) {
    leg = build(from, to, system);
    routes.set(from, leg);
  }
  return leg;
}
export function service(from: Port) {
  const [system] = docks[from];
  const [first, last] = terminals[system];
  if (from === first || from === last) return line(system, from === last);
}
export function expressGoal(job: Express): Goal {
  const { to, system } = service(job.from)!;
  return { star: system, index: docks[to][1], label: portName(to) };
}
export function startExpress(s: ShipState, b: Legacy, from: Port) {
  if (
    s.express ||
    !s.moored ||
    s.courier?.escort ||
    station(s) !== from ||
    !service(from)
  )
    return;
  const next = b.network
    ? b
    : {
        ...b,
        network: {
          ...network(b),
          seed: s.nav?.seed ?? Math.floor(Math.random() * 1e6) + 1,
        },
      };
  const job = { from, start: s.time };
  if (!plotGoal(s, next, expressGoal(job))) return;
  s.express = job;
  return next;
}
// Stop the clock on safe approach. Reading the panel, watching the bay
// animation or switching to the stable camera cannot change the result.
export function arriveExpress(s: ShipState) {
  const job = s.express;
  if (
    !job ||
    job.finish !== undefined ||
    s.distance > 95 ||
    station(s) !== service(job.from)!.to
  )
    return false;
  s.express = { ...job, finish: Math.round((s.time - job.start) * 60) / 60 };
  return true;
}
export function expressResult(job: Express) {
  if (job.finish === undefined) return;
  const win = job.finish < service(job.from)!.limit;
  return {
    win,
    seconds: job.finish,
    fee: expressFee + (win ? expressBonus : 0),
  };
}
export function settleExpress(s: ShipState, b: Legacy) {
  const job = s.express;
  if (!job || !s.moored || station(s) !== service(job.from)!.to) return;
  const result = expressResult(job);
  if (!result) return;
  const best = b.expressBests?.[job.from] ?? Infinity;
  s.express = undefined;
  return {
    ...b,
    credits: b.credits + result.fee,
    expressBests: {
      ...b.expressBests,
      [job.from]: Math.min(best, result.seconds),
    },
  };
}
