import { Customs } from "./Customs";
import { fee } from "../flight/pax";
import { skills } from "../flight/talents";
import { Navigation } from "lucide-react";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { ShipState, FlightInput } from "../flight/model";
import { anomalies, dailyLength, dodgeBonus } from "../flight/expedition";

import { screenPoint, type Pose } from "../flight/aim";
export function project(s: ShipState, pos: Vector3, pose: Pose) {
  const { x, y, off, depth, angle } = screenPoint(
    s,
    pos,
    innerWidth / innerHeight,
    pose,
  );
  return {
    x,
    y,
    off,
    depth,
    angle,
    style: { left: 50 + x * 50 + "%", top: 50 + y * 50 + "%" },
  };
}

export function Reactor({
  ship: s,
  boost,
}: {
  ship: ShipState;
  boost: string;
}) {
  const d = s.drive;
  const ratio = d.cooling
    ? 1 - d.cooling / d.spec.cooldownSeconds
    : Math.min(1, d.percent / (100 * d.spec.restartFraction));
  if (!d.exhausted && !d.active) return null;
  return (
    <div className={"reactor " + (d.cooling ? "cooling" : "")}>
      <div>
        {d.active
          ? "Postcombustion"
          : d.cooling
            ? "Refroidissement"
            : d.ready
              ? "Relancer · " + boost
              : "Recharge minimale"}
        <b>
          {d.cooling
            ? (Math.ceil(10 * d.cooling) / 10).toFixed(1) + " s"
            : d.exhausted && !d.ready
              ? Math.floor(d.percent) +
                " / " +
                Math.round(100 * d.spec.restartFraction) +
                " %"
              : Math.round(d.percent) + " %"}
        </b>
      </div>
      <i style={{ width: 100 * (d.active ? d.percent / 100 : ratio) + "%" }} />
    </div>
  );
}

export function Battle({
  left,
  right,
  pose,
  ship: s,
  input,
  cycle,
  ability,
  weapon,
  assist,
}: {
  ship: ShipState;
  input: FlightInput;
  pose: Pose;
  left: string;
  right: string;
  cycle: string;
  ability: string;
  weapon: string;
  assist: string;
}) {
  const f = s.fight!,
    target = f.focus;
  const scan = f.scan;
  const scanning = scan && scan.cleared === undefined;
  const active = f.mods?.ability;
  const warning = f.beam
    ? f.beam.charge > 0
      ? "Laser dans " +
        f.beam.charge.toFixed(1) +
        " s · " +
        left +
        " / " +
        right
      : "Laser actif · Écarte-toi"
    : f.warning
      ? f.sector?.janus
        ? "Double salve · " + left + " / " + right
        : "Salve imminente · Évite les tirs"
      : "";
  const tracking = input.keys.has("assist");
  const scale = Math.tan(s.fov / 2);

  return (
    <>
      {scanning && (
        <Customs
          warning={warning}
          ship={s}
          scan={scan}
          left={left}
          right={right}
        />
      )}
      <div className="objective">
        <small>
          {f.sector
            ? f.sector.ace
              ? f.sector.name + " · Prime"
              : f.sector.sentinel
                ? "Solis · La Couronne"
                : (f.sector.daily ? "Défi · " : "") +
                  f.sector.name +
                  " · " +
                  (f.sector.level + 1) +
                  (f.sector.daily ? "/" + dailyLength : "/5")
            : "Défense de Khepri"}
          　/　{f.kills} sur {f.total}
        </small>
        <strong>
          {!target
            ? f.searching
              ? f.archive?.salvage
                ? "Rejoins ton épave"
                : f.archive?.relay
                  ? "Rejoins le relais"
                  : "Rejoins l’archive"
              : "Récupère le noyau"
            : target.boss
              ? "Détruis " + f.bossName.replace(/^Le /, "le ")
              : target.elite && f.sector?.shadow
                ? "Détruis le Spectre"
                : target.elite && f.sector?.ace
                  ? "Neutralise " + f.sector.ace
                  : f.sector?.janus
                    ? "Détruis la garde"
                    : "Intercepte les pirates"}
        </strong>
        <span>
          {input.toggleGuide
            ? assist +
              (tracking ? " · Couper la poursuite" : " · Suivre la cible")
            : tracking
              ? "Poursuite active"
              : assist + " · Maintenir pour suivre"}
          {scan && !scanning && (
            <>
              <br />
              <span className="found">
                {scan.storm
                  ? scan.cleared
                    ? "Esquive · +" + dodgeBonus + " pts"
                    : "Onde subie"
                  : scan.cleared
                    ? "Pax · +" + fee(scan.stage) + " CR à extraire"
                    : "Pax · Colis saisi"}
              </span>
            </>
          )}
          {f.archive && (
            <>
              <br />
              {cycle} ·{" "}
              {f.searching
                ? "Passer au noyau"
                : f.archive.salvage
                  ? "Viser l’épave"
                  : f.archive.relay
                    ? "Viser le relais"
                    : "Viser l’archive"}
            </>
          )}
          {f.sector && (
            <>
              <br />
              {f.sector.janus && target
                ? f.janusBeam
                  ? "Phase 2 · Laser"
                  : f.focus?.boss
                    ? "Phase 1 · Salves"
                    : "Janus en approche"
                : anomalies[f.sector.anomaly]}{" "}
              ·{" "}
              {f.sector.janus && target
                ? anomalies[f.sector.anomaly]
                : f.sector.ace
                  ? "Noyau requis"
                  : "+" + f.sector.credits + (f.sector.daily ? " pts" : " CR")}
            </>
          )}
        </span>
      </div>
      {target && (
        <div className="weapons">
          <div>
            <b>{f.weapon.name}</b>
            <kbd>{weapon}</kbd>
          </div>
          <div className="heat">
            <i
              style={{
                width: f.heat + "%",
                background: f.hot ? "#ff5744" : "",
              }}
            />
          </div>
          <div>
            {f.hot ? "Surchauffe" : "Clic gauche · Tir"}{" "}
            <span>{Math.round(f.heat)} %</span>
          </div>
          <div className={f.lock === 1 ? "locked" : ""}>
            Missiles × {f.missiles}
            <span>
              {f.reload
                ? f.reload.toFixed(1) + " s"
                : f.lock === 1
                  ? s.craft === "orage" && f.missiles
                    ? "Clic droit ×" + Math.min(f.missiles, 3)
                    : "Clic droit"
                  : Math.floor(f.lock * 100) + " %"}
            </span>
          </div>
          <div>
            Cible suivante <kbd>{cycle}</kbd>
          </div>
          {s.craft === "alcyon" && (
            <div className={f.droneState === "En appui" ? "locked" : ""}>
              Drones ×2 <span>{f.droneState}</span>
            </div>
          )}
          {s.craft === "rempart" && (
            <div className={f.barrierFlash ? "locked" : ""}>
              Arc frontal{" "}
              <span>
                {!s.shield ? "Épuisé" : f.barrierFlash ? "−40 %" : "±60°"}
              </span>
            </div>
          )}
          {active && (
            <div
              className={
                "ability " +
                (f.skillTime > 0 ? "active" : f.skillUsed ? "used" : "")
              }
            >
              <b>{skills[active].name}</b>
              {f.skillTime > 0 ? (
                <span>{f.skillTime.toFixed(1)} s</span>
              ) : f.skillUsed ? (
                <span>Utilisée</span>
              ) : (
                <kbd>{ability}</kbd>
              )}
            </div>
          )}
        </div>
      )}
      {f.enemies.map((e) => {
        const selected = target === e;
        const { off, angle, style, depth, y } = project(s, e.pos, pose);
        if (off && !selected) return null;
        const size = Math.max(
          36,
          Math.min(
            innerHeight * 0.35,
            (innerHeight * e.radius) / Math.max(1, depth) / scale + 12,
          ),
        );
        return (
          <div
            className={
              "enemy " +
              (e.elite ? "elite " : "") +
              (selected ? "selected " : "") +
              (selected && f.lock === 1 ? "locked" : "")
            }
            style={style}
            key={e.id}
          >
            {off ? (
              <Navigation
                style={{ transform: "rotate(" + angle + "rad)" }}
                fill="currentColor"
              />
            ) : (
              <div
                className="brackets"
                style={{ width: size, height: size * 0.78 }}
              >
                <i />
                <i />
                <i />
                <i />
              </div>
            )}
            {selected && (
              <div
                className={
                  "id-tag " +
                  (y < -0.32 ? "low " : "") +
                  (!off && size * 0.39 < Math.max(53, innerHeight * 0.077)
                    ? "offset"
                    : "")
                }
              >
                <b>{e.name}</b>
                <div className="hp">
                  <i style={{ width: (e.hp / e.max) * 100 + "%" }} />
                </div>
                {f.lock === 1 && <small>Verrouillé</small>}
              </div>
            )}
          </div>
        );
      })}
      {f.pickups.map((p, id) => {
        const { style, off, angle } = project(s, p.pos, pose);
        const selected = p === f.goal;
        if (off && !selected) return null;
        return (
          <div
            key={id}
            className={
              "drop " +
              (p.archive || p.relay || p.salvage ? "archive-drop" : "")
            }
            style={style}
          >
            {off ? (
              <Navigation style={{ transform: "rotate(" + angle + "rad)" }} />
            ) : p.archive || p.relay || p.salvage ? (
              "⬡"
            ) : p.core ? (
              "◇"
            ) : (
              "✚"
            )}
            {selected && (
              <span>
                {p.archive || p.relay || p.salvage ? p.name : "Noyau"} ·{" "}
                {Math.round(s.distance)} m
              </span>
            )}
          </div>
        );
      })}
      {!scanning && (warning || f.duration > 0) && (
        <div className={"notice " + (warning ? "danger" : "")}>
          {warning || f.message}
        </div>
      )}
    </>
  );
}
