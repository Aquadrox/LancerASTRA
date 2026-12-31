import { useText, combatText } from "./language";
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
  const t = useText();
  const d = s.drive;
  const ratio = d.cooling
    ? 1 - d.cooling / d.spec.cooldownSeconds
    : Math.min(1, d.percent / (100 * d.spec.restartFraction));
  if (!d.exhausted && !d.active) return null;
  return (
    <div className={"reactor " + (d.cooling ? "cooling" : "")}>
      <div>
        {d.active
          ? t("Postcombustion")
          : d.cooling
            ? t("Refroidissement")
            : d.ready
              ? t("Relancer ·") + " " + boost
              : t("Recharge minimale")}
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
  const t = useText();
  const f = s.fight!,
    target = f.focus;
  const scan = f.scan;
  const scanning = scan && scan.cleared === undefined;
  const active = f.mods?.ability;
  const warning = f.beam
    ? f.beam.charge > 0
      ? t("Laser dans") +
        " " +
        f.beam.charge.toFixed(1) +
        " s · " +
        left +
        " / " +
        right
      : t("Laser actif · Écarte-toi")
    : f.warning
      ? f.sector?.janus
        ? t("Double salve ·") + " " + left + " / " + right
        : t("Salve imminente · Évite les tirs")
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
              ? f.sector.name + " " + t("· Prime")
              : f.sector.sentinel
                ? t("Solis · La Couronne")
                : (f.sector.daily ? t("Défi ·") + " " : "") +
                  f.sector.name +
                  " · " +
                  (f.sector.level + 1) +
                  (f.sector.daily ? "/" + dailyLength : "/5")
            : t("Défense de Khepri")}
          {"　/　"}
          {f.kills}
          {" " + t("sur") + " "}
          {f.total}
        </small>
        <strong>
          {!target
            ? f.searching
              ? f.archive?.salvage
                ? t("Rejoins ton épave")
                : f.archive?.relay
                  ? t("Rejoins le relais")
                  : t("Rejoins l’archive")
              : t("Récupère le noyau")
            : target.boss
              ? t("Détruis") +
                " " +
                t(f.bossName).replace(/^Le /, "le ").replace(/^The /, "the ")
              : target.elite && f.sector?.shadow
                ? t("Détruis le Spectre")
                : target.elite && f.sector?.ace
                  ? t("Neutralise") + " " + f.sector.ace
                  : f.sector?.janus
                    ? t("Détruis la garde")
                    : t("Intercepte les pirates")}
        </strong>
        <span>
          {input.toggleGuide
            ? assist +
              (tracking
                ? " " + t("· Couper la poursuite")
                : " " + t("· Suivre la cible"))
            : tracking
              ? t("Poursuite active")
              : assist + " " + t("· Maintenir pour suivre")}
          {scan && !scanning && (
            <>
              <br />
              <span className="found">
                {scan.storm
                  ? scan.cleared
                    ? t("Esquive · +") + dodgeBonus + " pts"
                    : t("Onde subie")
                  : scan.cleared
                    ? "Pax · +" + fee(scan.stage) + " " + t("CR à extraire")
                    : t("Pax · Colis saisi")}
              </span>
            </>
          )}
          {f.archive && (
            <>
              <br />
              {cycle} ·{" "}
              {f.searching
                ? t("Passer au noyau")
                : f.archive.salvage
                  ? t("Viser l’épave")
                  : f.archive.relay
                    ? t("Viser le relais")
                    : t("Viser l’archive")}
            </>
          )}
          {f.sector && (
            <>
              <br />
              {f.sector.janus && target
                ? f.janusBeam
                  ? t("Phase 2 · Laser")
                  : f.focus?.boss
                    ? t("Phase 1 · Salves")
                    : t("Janus en approche")
                : t(anomalies[f.sector.anomaly])}{" "}
              ·{" "}
              {f.sector.janus && target
                ? t(anomalies[f.sector.anomaly])
                : f.sector.ace
                  ? t("Noyau requis")
                  : "+" + f.sector.credits + (f.sector.daily ? " pts" : " CR")}
            </>
          )}
        </span>
      </div>
      {target && (
        <div className="weapons">
          <div>
            <b>{t(f.weapon.name)}</b>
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
            {f.hot ? t("Surchauffe") : t("Clic gauche · Tir")}{" "}
            <span>{Math.round(f.heat)} %</span>
          </div>
          <div className={f.lock === 1 ? "locked" : ""}>
            Missiles × {f.missiles}
            <span>
              {f.reload
                ? f.reload.toFixed(1) + " s"
                : f.lock === 1
                  ? s.craft === "orage" && f.missiles
                    ? t("Clic droit ×") + Math.min(f.missiles, 3)
                    : t("Clic droit")
                  : Math.floor(f.lock * 100) + " %"}
            </span>
          </div>
          <div>
            {t("Cible suivante") + " "}
            <kbd>{cycle}</kbd>
          </div>
          {s.craft === "alcyon" && (
            <div className={f.droneState === "En appui" ? "locked" : ""}>
              Drones ×2 <span>{t(f.droneState)}</span>
            </div>
          )}
          {s.craft === "rempart" && (
            <div className={f.barrierFlash ? "locked" : ""}>
              {t("Arc frontal")}{" "}
              <span>
                {!s.shield ? t("Épuisé") : f.barrierFlash ? "−40 %" : "±60°"}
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
              <b>{t(skills[active].name)}</b>
              {f.skillTime > 0 ? (
                <span>{f.skillTime.toFixed(1)} s</span>
              ) : f.skillUsed ? (
                <span>{t("Utilisée")}</span>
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
                <b>{combatText(e.name, t)}</b>
                <div className="hp">
                  <i style={{ width: (e.hp / e.max) * 100 + "%" }} />
                </div>
                {f.lock === 1 && <small>{t("Verrouillé")}</small>}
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
                {p.archive || p.relay || p.salvage
                  ? combatText(p.name, t)
                  : t("Noyau")}{" "}
                · {Math.round(s.distance)} m
              </span>
            )}
          </div>
        );
      })}
      {!scanning && (warning || f.duration > 0) && (
        <div className={"notice " + (warning ? "danger" : "")}>
          {warning || combatText(f.message, t)}
        </div>
      )}
    </>
  );
}
