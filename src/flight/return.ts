import { resolvePatrol } from "./blockade";
import { objective, route, type System } from "./atlas";
import { enterSector, type SectorSave } from "./checkpoint";
import { settle, type Run, type Legacy } from "./expedition";
import { jobs, goal, pinned, type Goal } from "./missions";
import { afterBattle, current, objectiveFor, returnCourse } from "./pacts";
import { priorityCount, focusOf } from "./priorities";

export type FlightReturn = {
  systems: System[];
  site?: string;
  count: number;
  handover?: "pact" | "mission";
};

// The combat snapshot and the free-flight position are independent. Only the
// course belonging to the completed encounter may change on the way back.
function resumeCourse(
  saved: SectorSave | undefined,
  run: Run,
  b: Legacy,
  lost: boolean,
) {
  const last = run.path.at(-1);
  const nav = saved?.flight.nav;
  if (!saved || !nav || !last) return saved;
  if (last.mandate) {
    if (!lost) return returnCourse(b, run, saved);
    if (
      nav.mandate !== last.mandate ||
      b.pacts?.active?.serial === last.mandate
    )
      return saved;
    return {
      ...saved,
      flight: {
        ...saved.flight,
        nav: {
          system: nav.system,
          seed: nav.seed,
          index: nav.index,
          reverse: nav.reverse,
        },
      },
    };
  }
  if (
    !last.sentinel ||
    lost ||
    nav.system !== "solis" ||
    objective(nav).action !== "hunt"
  )
    return saved;
  const pin = pinned(b);
  if (
    !pin ||
    nav.tracking !== pin.id ||
    !jobs[pin.id].boss ||
    !b.missions?.active.includes(pin.id) ||
    pin.star !== nav.system
  )
    return saved;
  return {
    ...saved,
    flight: { ...saved.flight, nav: { ...nav, index: pin.index } },
  };
}

function itinerary(saved: SectorSave, b: Legacy): FlightReturn {
  const s = enterSector(b, saved);
  const here = s.nav?.system ?? "khepri";
  const focus = focusOf(s, b);
  const contract = current(b);
  const target: Goal | undefined =
    focus === "pact" && contract && b.pacts?.active?.ready
      ? objectiveFor(contract, true)
      : typeof focus === "number"
        ? goal(b, jobs[focus])
        : undefined;
  return {
    count: priorityCount(s, b),
    systems: route(
      here,
      target?.star ?? s.nav?.destination ?? here,
      s.nav?.shortcut && (!target || target.star === s.nav.destination),
    ),
    site: target
      ? objective({
          system: target.star,
          index: target.index,
          seed: s.nav?.seed ?? 1,
        }).name
      : undefined,
    handover:
      focus === "pact" && target
        ? "pact"
        : target?.returning
          ? "mission"
          : undefined,
  };
}

export function finishFlight(
  run: Run,
  bank: Legacy,
  saved: SectorSave | undefined,
  lost: boolean,
  cause?: "destruction",
) {
  if (run.path.at(-1)?.blockade !== undefined) {
    const result = resolvePatrol(run, bank, lost);
    return {
      ...result,
      sector: saved,
      flightReturn: saved ? itinerary(saved, result.legacy) : undefined,
    };
  }
  const result = settle(run, bank, lost, cause);
  const legacy = run.path.at(-1)?.mandate
    ? afterBattle(bank, run, lost)
    : result.bank;
  const sector = resumeCourse(saved, run, legacy, lost);
  return {
    legacy,
    sector,
    report: result.report,
    flightReturn:
      run.fromRift && sector ? itinerary(sector, legacy) : undefined,
  };
}
