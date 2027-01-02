import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { cargo, destinationText, objective, route, surveyIndex } from "./atlas";
import {
  cargoGoal,
  goal,
  jobs,
  journal,
  pinned,
  station,
  type Goal,
} from "./missions";
import { ports } from "./freight";
import { capsuleCount, current, decisionAt, objectiveFor } from "./pacts";
import type { ShipState } from "./model";
import type { Legacy, Run } from "./expedition";

export type Focus = "pact" | "freight" | number;
export type Priority = {
  id: Focus;
  title: string;
  target: Goal;
  kind: string;
  jumps: number;
  meters: number;
  ready: boolean;
  warning?: string;
};

// Only player-flown objectives can change course. A sealed load belongs to its
// contract. Mira and Tessa keep their independent orders on the map.
export function priorityCount(s: ShipState, b: Legacy) {
  if (!s.freight || !s.hull || s.courier?.escort) return 0;
  return (
    (b.missions?.active.length ?? 0) +
    Number(!!b.pacts?.active) +
    Number(s.haul?.kind !== "sealed" && cargo(s) > 0)
  );
}

export function focusOf(s: ShipState, b: Legacy): Focus | undefined {
  const nav = s.nav;
  if (nav?.tracking !== undefined && b.missions?.active.includes(nav.tracking))
    return nav.tracking;
  if (nav?.mandate !== undefined && nav.mandate === b.pacts?.active?.serial)
    return "pact";
  if (
    s.haul?.kind !== "sealed" &&
    cargo(s) &&
    (nav ? nav.delivery : !s.freight?.detour)
  )
    return "freight";
}

// The same anomaly can host a contract encounter and a science scan. Let the
// selected scan use the interaction key and leave the encounter available.
export function flightDecision(s: ShipState, b: Legacy) {
  const focus = focusOf(s, b);
  if (focus === "freight") return;
  if (
    s.nav?.index === surveyIndex &&
    !b.scans?.includes(s.nav.system) &&
    typeof focus === "number"
  )
    return;
  return decisionAt(s, b);
}

export function priorities(s: ShipState, b: Legacy, run?: Run) {
  const rows: Priority[] = [];
  if (!s.freight || !s.hull || s.courier?.escort) return rows;
  const here = s.nav?.system ?? "khepri";
  const add = (
    id: Focus,
    title: string,
    kind: string,
    target: Goal,
    warning?: string,
  ) => {
    const local = here === target.star;
    if (
      s.nav?.shortcut &&
      b.network?.passage &&
      s.nav.destination === target.star &&
      s.nav.endpoint === target.index
    )
      target = { ...target, shortcut: true };
    const site = objective({
      system: target.star,
      index: target.index,
      seed: s.nav?.seed ?? b.network?.seed ?? 1,
    });
    const distance = local ? Vector3.Distance(s.pos, site.pos) : Infinity;
    const radius =
      target.freight && !s.haul && local
        ? ports[ports[s.freight!.from].to].radius
        : s.reachFor(site);
    const ready = distance <= radius && s.speed < 35;
    rows.push({
      id,
      title,
      target,
      kind,
      ready,
      meters: Math.round(distance),
      warning,
      jumps: local ? 0 : route(here, target.star, target.shortcut).length - 1,
    });
  };
  const pact = current(b),
    active = b.pacts?.active;
  if (pact && active) {
    const hunt = pact.kind === "Prime" && !active.ready;
    add(
      "pact",
      pact.title,
      pact.chapter ? "La Fracture" : pact.kind,
      objectiveFor(pact, !!active.ready),
      hunt && cargo(s)
        ? "Vide ta soute pour intercepter la cible."
        : hunt && run
          ? "Termine l’expédition en cours."
          : undefined,
    );
  }
  const load = cargoGoal(s);
  if (load)
    add(
      "freight",
      s.haul ? destinationText(s) : "Fret local",
      "Livraison",
      load,
    );
  for (const id of journal(b).active) {
    const m = jobs[id];
    const g = goal(b, m);
    const hunt = m.boss && !g.returning && g.index !== surveyIndex;
    add(
      id,
      m.title,
      m.boss ? "Chasse" : m.ship ? "Sauvetage" : "Exploration",
      g,
      hunt && cargo(s)
        ? "Vide ta soute pour entrer"
        : hunt && run
          ? "Termine l’expédition en cours."
          : undefined,
    );
  }
  return rows.sort(
    (a, b) =>
      Number(b.ready) - Number(a.ready) ||
      a.jumps - b.jumps ||
      a.meters - b.meters,
  );
}

// Reopen the relevant journal page without changing which course the ship flies.
export function journalFocus(s: ShipState, b: Legacy): Focus | undefined {
  const focus = focusOf(s, b);
  if (focus !== undefined) return focus;
  const port = station(s);
  const handover =
    port &&
    journal(b).active.find(
      (i) => jobs[i].port === port && goal(b, jobs[i]).returning,
    );
  return handover ?? (b.pacts?.active ? "pact" : undefined);
}

export function journalLabel(
  s: ShipState,
  b: Legacy,
  decision: ReturnType<typeof flightDecision>,
) {
  const focus = focusOf(s, b);
  if (focus === "freight") return s.haul ? destinationText(s) : "Fret local";
  const pin = pinned(b);
  if (typeof focus === "number" && pin) return pin.label;
  if (focus === undefined && s.nav && !decision && priorityCount(s, b))
    return "Journal de bord";
  const m = current(b),
    active = b.pacts?.active;
  if (m && active) {
    if (m.kind === "Sauvetage" && !active.ready)
      return "Capsules · " + (active.rescued ?? 0) + "/" + capsuleCount;
    return decision ?? objectiveFor(m, !!active.ready).label;
  }
  return (
    pin?.label ?? (station(s) ? "Panneau des missions" : "Journal de bord")
  );
}
