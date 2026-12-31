import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { ShieldCheck, Crosshair, Users, Navigation } from "lucide-react";
import { bearing, type Pose } from "../flight/aim";
import { routePosition, eta } from "../flight/convoy";
import {
  equipped,
  blockedShot,
  orders,
  pirate,
  waves,
  type Order,
} from "../flight/escort";
import { ports } from "../flight/freight";
import type { ShipState } from "../flight/model";
import { project } from "./Battle";
import "./escort.css";

export function EscortHUD({
  ship,
  pose,
  order,
  wingKey,
  weaponKey,
  boardKey,
  open,
  guide,
  toggle,
}: {
  ship: ShipState;
  pose: Pose;
  order: (o: Order) => void;
  wingKey: string;
  weaponKey: string;
  boardKey: string;
  open: () => void;
  guide: boolean;
  toggle: () => void;
}) {
  const job = ship.courier!,
    r = job.escort!;
  const cargo = routePosition(job),
    target = r.hp > 0 ? pirate(job, cargo) : undefined;
  const reason = target && blockedShot(ship, cargo, target);
  const locked = target && !reason;
  const aim = target && project(ship, target, pose);
  const station = ports[ports[job.from].to];
  const next = waves[r.wave];
  const rel = target && bearing(ship, { pos: target });
  const allies = [
    { name: "Mira", point: cargo },
    { name: "Iris", point: V.FromArray(r.wing) },
  ];
  return (
    <>
      <div className="objective convoy-goal">
        <small>
          Escorte · {station.short} · {eta(job)} s
        </small>
        <strong>Mira · {r.integrity} %</strong>
        <progress value={r.integrity} max={100} aria-label="Coque de Mira" />
        <span>
          {r.hit > 0
            ? "Mira est touchée"
            : target
              ? "Intercepte le pirate"
              : next
                ? "Contact dans " + Math.ceil(next - job.elapsed) + " s"
                : "Approche du quai"}
        </span>
      </div>
      <div className="escort-stats">
        <button onClick={open}>
          <kbd>{boardKey}</kbd> Mission
        </button>
        <span>
          <kbd>{weaponKey}</kbd> {equipped(ship, r).name}
        </span>
        <b>
          {r.hot
            ? "Surchauffe"
            : target
              ? locked
                ? "Clic gauche · Tir"
                : reason
              : "Pirates abattus · " + r.kills + "/3"}
        </b>
      </div>
      <div className="wing-orders">
        <span>
          <kbd>{wingKey}</kbd> Iris ·{" "}
          {r.avoiding
            ? "Évitement"
            : r.order === "Regrouper"
              ? "Sur ton aile"
              : r.order === "Attaquer"
                ? "Interception"
                : "Garde du cargo"}
        </span>
        <div>
          {orders.map((o, i) => {
            const Icon = [ShieldCheck, Crosshair, Users][i];
            return (
              <button
                key={o}
                aria-pressed={o === r.order}
                onClick={() => order(o)}
              >
                <Icon size={15} />
                {o}
              </button>
            );
          })}
        </div>
      </div>
      {allies.map(({ name, point }) => {
        const projection = project(ship, point, pose);
        if (projection.off) return null;
        return (
          <span
            key={name}
            className={"escort-tag " + (name === "Mira" ? "mira" : "")}
            style={projection.style}
          >
            {name}
          </span>
        );
      })}
      {aim && rel && (
        <div
          className={"raid-lock" + (locked ? " clear-shot" : "")}
          style={aim.style}
        >
          {aim.off ? (
            <Navigation
              size={22}
              style={{ transform: "rotate(" + aim.angle + "rad)" }}
            />
          ) : (
            <i />
          )}
          <span>
            Pirate · {Math.round(rel.distance)} m
            {(rel.distance < 180 || aim.off) && (
              <div>
                {rel.label} · {rel.degrees}°
              </div>
            )}
            <progress
              max={90 + 25 * r.wave}
              value={r.hp}
              aria-label="Coque du pirate"
            />
          </span>
        </div>
      )}
      <button
        className="freight-prompt squad-guide"
        onClick={toggle}
        aria-pressed={guide}
      >
        {guide ? "Quitter la formation" : "Suivre Mira"}
      </button>
    </>
  );
}
