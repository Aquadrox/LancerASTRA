import { useState } from "react";
import { Check, ArrowUpRight, Waypoints } from "lucide-react";
import { route, stars, type System, type Navigation } from "../flight/atlas";
import { docks, portName, type Port, type Goal } from "../flight/missions";
import { useText } from "./language";

// Keep previews in the journal. Only plotting a course commits one to the ship.
export function useRouting(here: System, known: boolean, nav?: Navigation) {
  const [via, setVia] = useState<Partial<Record<System, boolean>>>(() =>
    nav?.destination && nav.shortcut ? { [nav.destination]: true } : {},
  );
  const alternative = (to: System) =>
    known && route(here, to, true).length < route(here, to).length;
  const shortcut = (to: System) => !!via[to] && alternative(to);
  const choose = (to: System, value: boolean) =>
    setVia((prev) => ({ ...prev, [to]: value }));
  return { here, alternative, shortcut, choose };
}
export type Routing = ReturnType<typeof useRouting>;

export function Itinerary({
  routing,
  to,
  label,
  compact = false,
}: {
  routing: Routing;
  to: System;
  label?: string;
  compact?: boolean;
}) {
  const t = useText();
  const { here, alternative, shortcut, choose } = routing;
  const via = shortcut(to);
  const path = route(here, to, via);
  const jumps = (count: number) =>
    count + " " + t(count === 1 ? "saut" : "sauts");
  const compare = alternative(to);
  return (
    <div className={compact ? "discovery-route" : "legs"}>
      <div className="course-info">
        {compare && (
          <div
            className="course-picker"
            role="group"
            aria-label={t("Itinéraire") + " · " + t(stars[to].name)}
          >
            {[false, true].map((worm) => (
              <button
                key={Number(worm)}
                aria-pressed={via === worm}
                onClick={() => choose(to, worm)}
              >
                {via === worm && <Check aria-hidden size={14} />}
                {t(worm ? "Trou de ver" : "Portes")} ·{" "}
                {jumps(route(here, to, worm).length - 1)}
              </button>
            ))}
          </div>
        )}
        <div className="course-path" aria-live="polite">
          <Waypoints aria-hidden size={15} />
          <span>
            {path.map((i) => t(stars[i].name)).join(" → ")}
            {!compare && path.length > 1 && " · " + jumps(path.length - 1)}
            {label && " · " + label}
          </span>
        </div>
      </div>
    </div>
  );
}

const ports = (Object.keys(docks) as Port[]).sort((a, b) =>
  docks[a][0].localeCompare(docks[b][0]),
);
export function StationPlanner({
  routing,
  fly,
  blocked,
  nav,
}: {
  routing: Routing;
  fly: (goal: Goal) => void;
  blocked: boolean;
  nav?: Navigation;
}) {
  const t = useText();
  const [port, setPort] = useState<Port>(
    () =>
      ports.find(
        (p) =>
          docks[p][0] === nav?.destination && docks[p][1] === nav?.endpoint,
      ) ??
      ports.find((p) => docks[p][0] === nav?.destination) ??
      ports.find((p) => routing.alternative(docks[p][0])) ??
      ports.find((p) => docks[p][0] === routing.here)!,
  );
  const [star, index] = docks[port];
  return (
    <section className="station-planner">
      <label>
        {t("Station de destination")}
        <select value={port} onChange={(e) => setPort(e.target.value as Port)}>
          {ports.map((p) => (
            <option key={p} value={p}>
              {t(stars[docks[p][0]].name)} · {t(portName(p))}
            </option>
          ))}
        </select>
      </label>
      <Itinerary routing={routing} to={star} compact />
      <button
        className="take-job"
        disabled={blocked}
        onClick={() => fly({ star, index, label: portName(port) })}
      >
        {t("Tracer le cap")}
        <ArrowUpRight size={16} />
      </button>
    </section>
  );
}
