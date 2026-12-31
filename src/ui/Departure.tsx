import { useMemo } from "react";
import { ArrowUpRight, Navigation, TriangleAlert } from "lucide-react";
import { stars } from "../flight/atlas";
import { departureLeg, nextCourse, type Departure } from "../flight/departure";
import type { Legacy, Run } from "../flight/expedition";
import type { ShipState } from "../flight/model";
import type { DockServices } from "../flight/services";
import { sectorText, useText } from "./language";
import "./departure.css";

type Props = {
  ship: ShipState;
  bank: Legacy;
  run?: Run;
  dock: DockServices;
  choose: (item: Departure) => void;
};

export function RoutePreview({
  ship,
  bank,
  course,
}: {
  ship: ShipState;
  bank: Legacy;
  course: Departure;
}) {
  const t = useText();
  const { target } = course;
  // The ship is mutable. Refresh on movement and network ticks, not on
  // every render of a stationary squadron in an asteroid field.
  const leg = useMemo(
    () => departureLeg(ship, bank, target),
    [
      ship,
      ship.nav,
      ship.haul,
      Math.round(ship.pos.x),
      Math.round(ship.pos.y),
      Math.round(ship.pos.z),
      bank.network,
      target.star,
      target.index,
    ],
  );
  const warning = course.warning ?? leg.warning;
  return (
    <span className="departure-route">
      {leg.path.length > 1 && (
        <span className="departure-path">
          {leg.path.map((id) => t(stars[id].name)).join(" → ")}
        </span>
      )}
      <span>
        {sectorText(leg.first.name, t)} · {leg.meters} m
      </span>
      {warning && (
        <span className="departure-warning">
          <TriangleAlert size={13} aria-hidden="true" />
          {t(warning)}
        </span>
      )}
    </span>
  );
}

export function DepartureLink({ ship, bank, dock, run, choose }: Props) {
  const t = useText();
  const pending = dock.actions[0].focus;
  const course = useMemo(
    () => nextCourse(ship, bank, dock, run),
    [
      ship,
      ship.nav,
      ship.freight,
      ship.haul,
      Math.round(ship.pos.x),
      Math.round(ship.pos.y),
      Math.round(ship.pos.z),
      bank.scans,
      bank.missions,
      bank.pacts,
      bank.sentinel,
      bank.ships,
      bank.deliveries,
      bank.network,
      run,
      dock.port,
      pending,
    ],
  );
  if (!course) return null;
  return (
    <button className="departure-link" onClick={() => choose(course)}>
      <span className="departure-heading">
        <Navigation size={13} aria-hidden="true" />
        {t("Tracer le cap")}
        <ArrowUpRight size={15} aria-hidden="true" />
      </span>
      <span className="departure-title">{t(course.title)}</span>
      <RoutePreview ship={ship} bank={bank} course={course} />
    </button>
  );
}
