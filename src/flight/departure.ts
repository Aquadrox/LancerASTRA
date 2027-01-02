import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import {
  courseIndex,
  network,
  objective,
  hostilePatrol,
  route,
  signals,
  sites,
  surveyIndex,
  type System,
} from "./atlas";
import { obstacle } from "./bypass";
import { waypoint, type Goal } from "./missions";
import { focusOf, priorities, type Priority } from "./priorities";
import type { Legacy, Run } from "./expedition";
import { station, type ShipState } from "./model";
import { refinery } from "./freight";
import type { DockServices } from "./services";

export type Departure = Pick<Priority, "title" | "target" | "warning"> & {
  id: Priority["id"] | "explore";
};

// Prefer an unblocked destination. Never treat an in-port handover as a
// departure, even at 96–102 m on the local lane (95 m in the atlas).
export function nextCourse(
  s: ShipState,
  b: Legacy,
  dock: DockServices,
  run?: Run,
): Departure | undefined {
  if (dock.actions[0].focus !== undefined) return;
  const rows = priorities(s, b, run);
  const eligible = rows.filter((row) => !row.ready && !row.warning);
  const focus = focusOf(s, b);
  if (rows.length)
    return (
      eligible.find((row) => row.id === focus) ??
      eligible.find((row) => row.id === "freight") ??
      eligible[0] ??
      rows.find((row) => !row.ready)
    );

  // With an empty log, offer an optional scan, never a new contract.
  if (
    !b.scans?.length &&
    !b.deliveries &&
    !b.missions?.done.length &&
    !b.pacts?.serial &&
    !b.network
  )
    return;
  const here = s.nav?.system ?? "khepri";
  const nearest = (Object.keys(sites) as System[])
    .filter((id) => !b.scans?.includes(id))
    .sort((a, b) => route(here, a).length - route(here, b).length)[0];
  if (!nearest) return;
  return {
    id: "explore",
    title: "Exploration libre",
    target: { star: nearest, index: surveyIndex, label: signals[nearest].name },
  };
}

// Inspect only the straight first leg, ending at the same waypoint that
// plotGoal will select. This is a preview, never a change to flight state.
export function departureLeg(s: ShipState, b: Legacy, target: Goal) {
  const system = s.nav?.system ?? "khepri";
  const n = network(b);
  const path = route(system, target.star, target.shortcut);
  const index = waypoint(system, target);
  const first = objective({
    system,
    index,
    seed: s.nav?.seed ?? n.seed,
  });
  const block = obstacle(s.pos, first.pos, s.bodies, first.pos);
  const warning = block
    ? block.pos === s.target.pos ||
      block.pos === station ||
      block.pos === refinery.pos
      ? "Contourne la station"
      : "Obstacle sur le trajet"
    : s.haul?.kind === "sealed" &&
        first.to &&
        index === courseIndex(system, s.haul.watch?.destination ?? target.star)
      ? "Contrôle douanier"
      : path.includes("oris") && hostilePatrol(n)
        ? "Blocus · Patrouille des Déliés"
        : undefined;
  return {
    path,
    first,
    meters: Math.round(Vector3.Distance(s.pos, first.pos)),
    warning,
  };
}
