import { options, type Job } from "./atlas";
import { payment, units } from "./freight";
import { goal, jobs, journal, station, type Port } from "./missions";
import { current, decisionAt } from "./pacts";
import { focusOf, type Focus } from "./priorities";
import type { ShipState } from "./model";
import type { Legacy } from "./expedition";

export type Service = {
  job: Job | "local" | "report" | "pact" | "hangar";
  label: string;
  focus?: Focus;
  title?: string;
  pay?: number;
};
export type DockServices = { port: Port; actions: Service[] };

// One order for the cockpit, the interaction key and the journal. Only rank
// actions available at the targeted dock, never ones at a nearby waypoint.
export function dockServices(
  s: ShipState,
  b: Legacy,
): DockServices | undefined {
  const port = station(s);
  const f = s.freight;
  if (!port || !f) return;
  const actions: Service[] = [];
  const extras = options(s, b);
  const delivery = extras.find((o) => o.job === "deliver");
  if (delivery || (!s.nav && !s.haul && units(f))) {
    actions.push({
      job: delivery ? "deliver" : "local",
      focus: "freight",
      label:
        s.haul && delivery
          ? delivery.label
          : f.phase === "trade"
            ? "Vendre le lot"
            : "Livrer la cargaison",
      pay: s.haul ? undefined : payment(f),
    });
  }
  const contract = current(b);
  if (contract && decisionAt(s, b)) {
    actions.push({
      job: "pact",
      focus: "pact",
      label:
        contract.kind === "Prime"
          ? "Choisir le destinataire"
          : "Choisir une issue",
      title: contract.title,
    });
  }
  const log = journal(b);
  for (const id of log.active) {
    const mission = jobs[id];
    if (mission?.port === port && goal(b, mission).returning)
      actions.push({
        job: "report",
        focus: id,
        label: "Remettre le rapport",
        title: mission.title,
        pay: mission.fee,
      });
  }
  // A selected objective wins even if another contract shares the station.
  const focus = focusOf(s, b);
  const index = actions.findIndex((a) => a.focus === focus);
  if (index > 0) actions.unshift(...actions.splice(index, 1));
  if (!s.nav && !s.haul && !units(f))
    actions.push({
      job: "local",
      label: f.phase === "offer" ? "Accepter et charger" : "S’amarrer",
    });
  const other = extras.filter((o) => o.job !== "deliver" && o.job !== "board");
  // Never make a purchase, spend reputation or send a convoy by default.
  actions.push(...other.filter((o) => o.job === "take" || o.job === "dock"));
  const board: Service = { job: "board", label: "Panneau des missions" };
  if (!actions.length) actions.push(board);
  actions.push(...other.filter((o) => o.job !== "take" && o.job !== "dock"));
  if (actions[0] !== board) actions.push(board);
  actions.push({ job: "hangar", label: "Hangar" });
  return { port, actions };
}
