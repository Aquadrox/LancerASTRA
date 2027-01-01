import { ambushWarning, threat, leadTime, hullAtWave } from "../flight/ambush";
import { useText } from "./language";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import {
  ShieldCheck,
  Crosshair,
  Users,
  Navigation,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Zap,
} from "lucide-react";
import { bearing, type Pose } from "../flight/aim";
import { itinerary } from "../flight/escortRoutes";
import { routePosition, eta } from "../flight/convoy";
import {
  equipped,
  guarding,
  screening,
  blockedShot,
  orders,
  pirate,
  type Order,
} from "../flight/escort";
import {
  busy,
  capsule,
  inReach,
  lastCall,
  rescuePay,
  transferSeconds,
} from "../flight/rescue";
import { ports } from "../flight/freight";
import type { ShipState } from "../flight/model";
import { project } from "./Battle";
import "./escort.css";

export function EscortHUD({
  ship,
  pose,
  order,
  wingKey,
  rescueKey,
  dispatch,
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
  rescueKey: string;
  dispatch: () => void;
  weaponKey: string;
  boardKey: string;
  open: () => void;
  guide: boolean;
  toggle: () => void;
}) {
  const t = useText();
  const job = ship.courier!,
    r = job.escort!;
  const cargo = routePosition(job),
    target = r.hp > 0 ? pirate(job, cargo) : undefined;
  const reason = target && blockedShot(ship, cargo, target);
  const locked = target && !reason;
  const aim = target && project(ship, target, pose);
  const station = ports[ports[job.from].to];
  const { waves } = itinerary(r);
  const next = waves[r.wave];
  const alert = ambushWarning(job);
  const attacker = target && threat(r);
  const contact = alert ?? attacker;
  const Direction =
    contact?.bearing === "Haut"
      ? ArrowUp
      : contact?.bearing === "Gauche"
        ? ArrowLeft
        : ArrowRight;
  const call = r.rescue?.phase === "appel";
  const away = busy(r);
  const rescue = r.rescue;
  const position = call || away ? project(ship, capsule(job), pose) : undefined;
  const rel = target && bearing(ship, { pos: target });
  const allies = [
    { name: "Mira", point: cargo },
    { name: "Iris", point: V.FromArray(r.wing) },
  ];
  return (
    <>
      <div className="objective convoy-goal">
        <small>
          {(r.route === "aurore" ? "Aurore ·" : t("Escorte ·")) + " "}
          {station.short} · {eta(job)} s
        </small>
        <strong>Mira · {r.integrity} %</strong>
        <progress
          value={r.integrity}
          max={100}
          aria-label={t("Coque de Mira")}
        />
        <span>
          {r.hit > 0
            ? t("Mira est touchée")
            : alert
              ? t(alert.weapon)
              : target
                ? t(attacker?.weapon ?? "Intercepte le pirate")
                : next
                  ? t("Contact dans") +
                    " " +
                    Math.ceil(next - job.elapsed) +
                    " s"
                  : t("Approche du quai")}
        </span>
        {contact && (
          <div className={"ambush " + contact.kind}>
            <div className="ambush-title">
              {alert ? (
                <Direction size={16} aria-hidden="true" />
              ) : (
                <Zap size={14} aria-hidden="true" />
              )}
              {t(contact.name)}
              <b>
                {alert ? Math.ceil(next - job.elapsed) : r.salvo.toFixed(1)} s
              </b>
            </div>
            <div className="ambush-meter">
              <i
                style={{
                  transform:
                    "scaleX(" +
                    Math.min(
                      1,
                      alert
                        ? (next - job.elapsed) / leadTime
                        : r.salvo / Math.max(contact.first, contact.interval),
                    ) +
                    ")",
                }}
              />
            </div>
            <span>
              {alert
                ? alert.bearing === "Haut"
                  ? t("Au-dessus de Mira")
                  : alert.bearing === "Gauche"
                    ? t("À gauche de Mira")
                    : t("À droite de Mira")
                : t("Prochain tir")}
            </span>
            <div className="ambush-order">
              {attacker?.kind === "jam" && screening(ship, r) && !alert
                ? t("Brouillage neutralisé")
                : t("Iris · Conseil") + " · " + t(contact.order)}
            </div>
          </div>
        )}
      </div>
      <div className="escort-stats">
        <button onClick={open}>
          <kbd>{boardKey}</kbd> Mission
        </button>
        <span>
          <kbd>{weaponKey}</kbd> {t(equipped(ship, r).name)}
        </span>
        <b>
          {r.hot
            ? t("Surchauffe")
            : target
              ? locked
                ? t("Clic gauche · Tir")
                : t(reason ?? "")
              : t("Pirates abattus ·") + " " + r.kills + "/" + waves.length}
        </b>
        <button className="squad-guide" onClick={toggle} aria-pressed={guide}>
          {guide ? t("Quitter la formation") : t("Suivre Mira")}
        </button>
      </div>
      <div className="wing-orders">
        {away && rescue ? (
          <>
            <span>
              Iris ·{" "}
              {inReach(V.FromArray(r.wing), capsule(job))
                ? t("Transfert en cours")
                : t("Approche de la capsule")}
            </span>
            <progress
              max={transferSeconds}
              value={rescue.transfer}
              aria-label={t("Sauvetage")}
            />
            <button onClick={dispatch} className="recall">
              <kbd>{rescueKey}</kbd>
              {t("Rappeler Iris · Arrêter le secours")}
            </button>
          </>
        ) : (
          <>
            <span>
              <kbd>{wingKey}</kbd> Iris ·{" "}
              {r.avoiding
                ? t("Évitement")
                : r.order === "Regrouper"
                  ? t("Sur ton aile")
                  : r.order === "Attaquer"
                    ? t("Interception")
                    : guarding(r, cargo)
                      ? t("Garde du cargo")
                      : t("Retour vers Mira")}
            </span>
            <div>
              {orders.map((o, i) => {
                const Icon = [ShieldCheck, Crosshair, Users][i];
                return (
                  <button
                    key={o}
                    className={o === contact?.order ? "advised" : undefined}
                    aria-pressed={o === r.order}
                    onClick={() => order(o)}
                  >
                    <Icon size={15} />
                    {t(o)}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      {call && (
        <button className="distress-call" onClick={dispatch}>
          <strong>
            {t("Sol · SOS de ma sœur ·") + " "}
            {Math.ceil(lastCall - job.elapsed)} s
          </strong>
          <span>
            <kbd>{rescueKey}</kbd>
            {" " + t("Envoyer Iris · +")}
            {rescuePay} CR
          </span>
          <small>{t("Tu couvriras Mira seul.")}</small>
        </button>
      )}
      {rescue?.phase === "à bord" && (
        <div className="rescue-done">
          {t("Pilote à bord · Sol +")}
          {rescuePay}
          {" " + t("CR à l’arrivée")}
        </div>
      )}
      {position && !position.off && (
        <span className="pod-tag" style={position.style}>
          ✚
        </span>
      )}
      {allies.map(({ name, point }) => {
        const projection = project(ship, point, pose);
        if (projection.off) return null;
        // The ally label sits 24 px above the hull. Keep it clear of the
        // 40 px targeting frame and the pirate's bearing and health above it.
        const dx = aim ? ((projection.x - aim.x) * innerWidth) / 2 : Infinity;
        const dy = aim
          ? ((projection.y - aim.y) * innerHeight) / 2 - 24
          : Infinity;
        const crowded = Math.abs(dx) < 90 && dy > -100 && dy < 36;
        const side = aim && (aim.x > 0.7 || (aim.x > -0.7 && dx < 0)) ? -1 : 1;
        const marginLeft = crowded
          ? side * Math.max(Math.abs(dx), dy < -10 ? 96 : 56) - dx
          : 0;
        return (
          <span
            key={name}
            className={"escort-tag " + (name === "Mira" ? "mira" : "")}
            style={{ ...projection.style, marginLeft }}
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
            {attacker ? t(attacker.name) : "Pirate"} ·{" "}
            {Math.round(rel.distance)} m
            {(rel.distance < 180 || aim.off) && (
              <div>
                {t(rel.label)} · {rel.degrees}°
              </div>
            )}
            <progress
              max={hullAtWave(r)}
              value={r.hp}
              aria-label={t("Coque du pirate")}
            />
          </span>
        </div>
      )}
    </>
  );
}
