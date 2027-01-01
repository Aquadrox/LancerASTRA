import { network, canAnswer, hostilePatrol } from "./atlas";
import { createRun, type Legacy, type Run, type Report } from "./expedition";
import type { ShipState } from "./model";
import { effects } from "./pacts";

export const convoyPay = 120;

// The strategic clock and the convoy are frozen while the patrol fight is
// running. Match the launch tick to prevent settling against another convoy.
export function threatened(b: Legacy) {
  const n = network(b),
    job = n.convoy;
  return !!job?.intercepted && hostilePatrol(n);
}

export function canIntercept(s: ShipState, b: Legacy, suspended?: Run) {
  return !suspended && threatened(b) && canAnswer(s, network(b));
}

export function interceptPatrol(
  s: ShipState,
  b: Legacy,
  suspended?: Run,
): Run | undefined {
  if (!canIntercept(s, b, suspended)) return;
  const n = network(b);
  const seed = (n.seed + Math.imul(n.elapsed, 7919)) >>> 0;
  return {
    ...createRun(seed, s.craft, b),
    kit: s.kit,
    fromRift: true,
    phase: "combat",
    path: [
      {
        blockade: n.elapsed,
        region: "oris",
        name: "Oris",
        ace: "Vesper",
        level: 1,
        elite: true,
        boss: false,
        count: 3,
        credits: 0,
        anomaly: 3,
        formation: seed,
        angle: 0.48,
        danger: true,
      },
    ],
  };
}

export function patrolImpact(b: Legacy, lost: boolean) {
  return effects(b, lost ? { rebels: -1 } : { watch: 1, rebels: -1 });
}

export function resolvePatrol(run: Run, b: Legacy, lost: boolean) {
  const n = network(b),
    job = n.convoy;
  const report: Report = { run, outcome: lost ? "lost" : "win", income: 0 };
  if (!job || !threatened(b) || run.path.at(-1)?.blockade !== n.elapsed)
    return { report, legacy: b };
  const change = patrolImpact(b, lost);
  report.patrolDelta = change.delta;
  const next = change.network;
  if (lost) {
    next.convoy = undefined;
    next.front = Math.max(-3, (n.front ?? 0) - 1);
  } else {
    next.convoy = { ...job, intercepted: false, secured: true, fee: convoyPay };
  }
  return { report, legacy: { ...b, network: next } };
}
