import { attackerSeconds } from "../flight/combat";
import { interceptSeconds } from "../flight/combat";
import { useText, combatText } from "./language";
import { PursuitHud } from "./Pursuit";
import { pulses } from "../flight/evasion";
import { trialSeconds } from "../flight/range";
import { mantaId } from "../flight/manta";
import { fee } from "../flight/pax";
import { Navigation } from "lucide-react";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { ShipState, FlightInput } from "../flight/model";
import { anomalies, dailyLength, dodgeBonus } from "../flight/expedition";

import { bearing, screenPoint, type Pose } from "../flight/aim";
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
  strafe,
  pose,
  ship: s,
  input,
  cycle,
  attackerKey,
  ability,
  weapon,
  assist,
}: {
  ship: ShipState;
  input: FlightInput;
  pose: Pose;
  cycle: string;
  attackerKey: string;
  strafe: string;
  ability: string;
  weapon: string;
  assist: string;
}) {
  const t = useText();
  const f = s.fight!,
    target = f.focus;
  const attacker = f.attacker;
  const scan = f.scan;
  const scanning = scan && scan.cleared === undefined;
  const active = f.abilityInfo;
  const tracking = input.keys.has("assist");
  const scale = Math.tan(s.fov / 2);

  return (
    <>
      {f.pursuit ? (
        <PursuitHud ship={s} input={input} assist={assist} />
      ) : f.evasion?.jamming ? (
        <div className="objective range-hud evasion-hud jam-hud">
          <small>{t("Brouillage de Manta")}</small>
          <strong>
            {f.evasion.started
              ? t("Salves tirées") +
                " " +
                f.evasion.salvos +
                " · " +
                f.evasion.remaining.toFixed(1) +
                " s"
              : t("Clic gauche · Départ")}
          </strong>
          <span>
            {f.evasion.started
              ? t("Tirs dissipés") + " · " + f.intercepted
              : t("Évite les salves")}
          </span>
          <br />
          {f.skillUsed
            ? t("Dégâts reçus") + " · " + Math.round(f.evasion.damage)
            : ability + " · " + t("Brouiller une fois")}
          <br />
          {strafe} · {t("Esquive")}
        </div>
      ) : f.evasion ? (
        <div className="objective range-hud evasion-hud">
          <small>
            {t(
              f.evasion.supplying
                ? "Siphon sous le feu"
                : f.evasion.repairing
                  ? "Réparation sous le feu"
                  : "Esquive laser",
            )}
          </small>
          <strong>
            {f.evasion.started
              ? t("Rayon") +
                " " +
                Math.min(pulses, 1 + f.evasion.outcomes.length) +
                "/" +
                pulses +
                " · " +
                f.evasion.remaining.toFixed(1) +
                " s"
              : t("Clic gauche · Départ")}
          </strong>
          <span>
            {f.evasion.started
              ? t("Dégâts reçus") + " · " + Math.round(f.evasion.damage)
              : t("Évite les quatre rayons")}
          </span>
          <br />
          {f.evasion.supplying
            ? f.skillUsed
              ? f.missiles
                ? t("Tire pendant la visée")
                : strafe + " · " + t("Esquive")
              : ability + " · " + t("Activer le Siphon")
            : f.evasion.repairing
              ? f.skillUsed
                ? t("Coque") +
                  " +" +
                  Math.round(f.evasion.rebuilt) +
                  " · " +
                  t("Bouclier") +
                  " +" +
                  Math.round(f.evasion.restored)
                : ability + " · " + t("Réparer une fois")
              : f.skillUsed
                ? t("Protection utilisée")
                : ability + " · " + t("Protection unique")}
          {!f.evasion.started && (
            <>
              <br />
              {strafe} · {t("Déplacement")}
            </>
          )}
          <div className="pulse-list">
            {Array.from({ length: pulses }, (_, n) => {
              const outcome = f.evasion!.outcomes[n];
              return (
                <span
                  key={n}
                  data-outcome={outcome}
                  aria-label={outcome && t(outcome)}
                >
                  {outcome === "Touché"
                    ? "×"
                    : outcome === "Interrompu"
                      ? "◆"
                      : outcome === "Traversé"
                        ? "◇"
                        : outcome
                          ? "✓"
                          : n + 1}
                </span>
              );
            })}
          </div>
        </div>
      ) : f.drill ? (
        <div className="objective range-hud">
          <small>
            {t("Stand de tir")} · {t(active!.name)}
          </small>
          <strong>
            {!f.skillUsed
              ? t("Tire pour commencer")
              : f.drill.closed
                ? t("Derniers impacts")
                : f.drill.remaining.toFixed(1) + " s"}
          </strong>
          {f.skillUsed ? (
            <span>
              {t("Dégâts")} {Math.round(f.drill.score.damage)} · {t("Pic")}{" "}
              {Math.round(f.drill.score.peak)} %
            </span>
          ) : (
            <span>
              {t("Clic gauche · Tir")} · {trialSeconds} s
            </span>
          )}
          <br />
          {assist} · {t("Poursuite")}
        </div>
      ) : (
        <div className="objective" data-nadir={f.nadir}>
          <small>
            {f.sector
              ? f.sector.blockade !== undefined
                ? t("Oris · Blocus")
                : f.sector.ace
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
            {f.arrival
              ? t("Renfort en approche")
              : target?.id === mantaId
                ? t("Intercepte Manta")
                : !target
                  ? f.searching
                    ? f.archive?.salvage
                      ? t("Rejoins ton épave")
                      : f.archive?.relay
                        ? t("Rejoins le relais")
                        : t("Rejoins l’archive")
                    : f.beacon
                      ? t("Active la balise de Nadir")
                      : t("Récupère le noyau")
                  : f.nadir === "escort"
                    ? t("Détruis le drone de Nadir")
                    : target.boss
                      ? t("Détruis") +
                        " " +
                        t(f.bossName)
                          .replace(/^Le /, "le ")
                          .replace(/^The /, "the ")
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
                  ? f.beacon
                    ? t("Viser la balise")
                    : t("Passer au noyau")
                  : f.archive.salvage
                    ? t("Viser l’épave")
                    : f.archive.relay
                      ? t("Viser le relais")
                      : t("Viser l’archive")}
              </>
            )}
            {f.sector?.nadir && (
              <>
                <br />
                <span className="found">
                  {f.nadir === "cleared"
                    ? t("Nadir vaincu")
                    : f.nadir === "escort"
                      ? t("Nadir en retrait · Drone")
                      : f.nadir === "laser"
                        ? t("Phase 2 · Laser")
                        : f.nadir
                          ? t("Phase 1 · Salves")
                          : t("Balise → Nadir")}
                </span>
              </>
            )}
            {f.sector?.manta && (
              <>
                <br />
                <span className="manta-label">
                  {f.kills > f.sector.count
                    ? t("Manta vaincue")
                    : t("Défi Manta")}
                </span>
              </>
            )}
            {f.seizureIn !== undefined ? (
              <span className="seizure" data-critical={f.seizureIn <= 8}>
                <br />
                {t("Saisie dans")} {Math.ceil(f.seizureIn)} s{" "}
                <progress max={interceptSeconds} value={f.seizureIn} />
              </span>
            ) : (
              f.sector && (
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
                      : "+" +
                        f.sector.credits +
                        (f.sector.daily ? " pts" : " CR")}
                </>
              )
            )}
          </span>
          {attacker && (
            <div
              className="last-shooter"
              data-shooter={attacker.id}
              data-selected={target === attacker}
            >
              <span>{t("Dernier tir reçu")}</span>
              {target === attacker ? (
                <span>{t("Tireur ciblé")}</span>
              ) : (
                <span>
                  <kbd>{attackerKey}</kbd> {t("Cibler")} ·{" "}
                  {t(bearing(s, attacker).label)}
                </span>
              )}
              <i
                style={{
                  transform:
                    "scaleX(" +
                    (1 - (f.time - f.impact!.at) / attackerSeconds) +
                    ")",
                }}
              />
            </div>
          )}
        </div>
      )}
      {target && (
        <div className="weapons">
          {f.evasion?.supplying ? (
            <div
              className={
                f.lock === 1 && f.missiles && !f.reload ? "locked" : ""
              }
            >
              Missiles × {f.missiles}
              <span>
                {!f.evasion.started
                  ? "—"
                  : f.reload
                    ? f.reload.toFixed(1) + " s"
                    : !f.missiles
                      ? t("Vide")
                      : f.lock === 1
                        ? t(f.canInterrupt(s) ? "Clic droit" : "Verrouillé")
                        : Math.floor(f.lock * 100) + " %"}
              </span>
            </div>
          ) : !f.evasion && !f.activePhase?.disarmed ? (
            <>
              <div>
                <b>{t(f.weapon.name)}</b>
                {!f.pursuit && (!f.drill || !f.skillUsed) && (
                  <kbd>{weapon}</kbd>
                )}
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
              {!f.drill && !f.pursuit && (
                <>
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
                </>
              )}
              {s.craft === "alcyon" && (
                <div className={f.droneState === "En appui" ? "locked" : ""}>
                  Drones ×2 <span>{t(f.droneState)}</span>
                </div>
              )}
              {s.craft === "rempart" && (
                <div className={f.barrierFlash ? "locked" : ""}>
                  {t("Arc frontal")}{" "}
                  <span>
                    {!s.shield
                      ? t("Épuisé")
                      : f.barrierFlash
                        ? "−40 %"
                        : "±60°"}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div>
              {t(f.evasion ? "Simulation défensive" : "Armes suspendues")}
            </div>
          )}
          {active && (
            <div
              className={
                "ability " +
                (f.skillTime > 0 ? "active" : f.skillUsed ? "used" : "")
              }
            >
              <b
                style={{
                  color:
                    f.activeRupture?.color ??
                    f.activePhase?.color ??
                    f.activeRepair?.color ??
                    f.activeJam?.color,
                }}
              >
                {t(active.name)}
              </b>
              {f.skillTime > 0 ? (
                <span>{f.skillTime.toFixed(1)} s</span>
              ) : f.skillUsed ? (
                <span>{t("Utilisée")}</span>
              ) : (
                <kbd>{f.drill ? t("Auto") : ability}</kbd>
              )}
            </div>
          )}
        </div>
      )}
      {f.arrival && (
        <div
          className="manta-beacon"
          style={project(s, f.goal.pos, pose).style}
        >
          {t(f.arrivalName).toUpperCase()}
        </div>
      )}
      {f.enemies.map((e) => {
        const selected = target === e;
        const { off, angle, style, depth, x, y } = project(s, e.pos, pose);
        if (off && !selected) return null;
        // Keep the edge arrow above the radar and gauges on short displays.
        // Preserve the true bearing and never move a visible target.
        if (off && y > 0 && x > 0.64)
          style.top = `min(${style.top}, calc(96% - clamp(90px, 11vw, 190px) - 18px))`;
        if (off && y > 0 && x < -0.4)
          style.top = `min(${style.top}, calc(94% - 6em - 18px))`;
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
              (e.id === mantaId ? "manta " : "") +
              (selected ? "selected " : "") +
              (selected && f.lock === 1 ? "locked" : "")
            }
            style={style}
            key={e.id}
            data-target={selected ? e.id : undefined}
            data-attacker={e === attacker}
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
            {selected &&
              (!f.pursuit || !f.pursuit.ticks || off) &&
              (!f.evasion || off) &&
              (!f.drill || !f.skillUsed || off) && (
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
                  {!f.drill && !f.evasion && !f.pursuit && (
                    <div className="hp">
                      <i style={{ width: (e.hp / e.max) * 100 + "%" }} />
                    </div>
                  )}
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
                  : t(p.name)}{" "}
                · {Math.round(s.distance)} m
              </span>
            )}
          </div>
        );
      })}
    </>
  );
}
