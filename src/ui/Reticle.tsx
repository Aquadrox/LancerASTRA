import { useText } from "./language";
import { Rocket, Shield, ChevronsUp, Flame } from "lucide-react";
import { type Pose, bearing, screenPoint, solution } from "../flight/aim";
import { fighterPhase, guns, shotLife } from "../flight/combat";
import { blocked, type ShipState, type FlightInput } from "../flight/model";
import "./reticle.css";

const meterPath = "M 28 87.37 A 40 40 0 0 1 28 18.63";
function Arc({
  right,
  value,
  color,
  name,
}: {
  right?: boolean;
  value: number;
  color: string;
  name: string;
}) {
  const percent = Math.max(0, Math.min(value, 100));
  return (
    <g
      transform={right ? "translate(106 0) scale(-1 1)" : undefined}
      role="meter"
      aria-label={name}
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <path
        d={meterPath}
        pathLength={100}
        stroke="#020916"
        strokeWidth={7}
        opacity=".82"
      />
      <path
        d={meterPath}
        pathLength={100}
        stroke={color}
        opacity=".28"
        strokeWidth={4}
      />
      <path
        d={meterPath}
        pathLength={100}
        stroke={color}
        strokeWidth={4}
        strokeDasharray={percent + " 100"}
      />
      {[0, 25, 50, 75, 100].map((t) => (
        <path
          key={t}
          d="M 8 53 h 4"
          strokeWidth="1.5"
          stroke={color}
          transform={"rotate(" + (t - 50) * 1.026 + " 53 53)"}
        />
      ))}
    </g>
  );
}
export function Reticle({
  pose,
  ship: s,
  input,
  boost,
}: {
  ship: ShipState;
  input: FlightInput;
  pose: Pose;
  boost: string;
}) {
  const t = useText();
  const f = s.fight,
    windowSkill =
      f?.activeRupture ?? f?.activePhase ?? f?.activeRepair ?? f?.activeJam,
    impact = f?.recentImpact,
    d = s.drive,
    target = f?.focus;
  const aspect = innerWidth / innerHeight;
  const scale = Math.tan(s.fov / 2);
  const guided = input.keys.has("assist");
  const rel = target && bearing(s, target);
  const phase = f && target && rel && fighterPhase(f, target, rel.distance);
  // In pursuit the guns aim along the ship, not the camera's optical axis.
  const nose = screenPoint(
    s,
    s.pos.add(s.forward.scale(Math.max(30, rel?.distance ?? 300))),
    aspect,
    pose,
  );
  const x = target ? (guided ? nose.x : input.aimX / scale / aspect) : 0;
  const y = target ? (guided ? nose.y : input.aimY / scale) : 0;
  const gun = f?.weapon ?? guns[0];
  const aim =
    f && target && !f.evasion && !f.activePhase?.disarmed
      ? solution(s, input, f.enemies, gun.speed)
      : null;
  const aligned = aim && target && aim.match === target;
  const obstructed = aligned && blocked(aim.muzzle, aim.lead);
  const inRange =
    aligned && aim.muzzle.subtract(aim.lead).length() <= gun.speed * shotLife;
  const ready = aligned && inRange && !obstructed && !f?.hot;
  const raid = s.courier?.escort;
  const heat = f?.heat ?? raid?.heat ?? 0;
  const hot = f?.hot ?? raid?.hot;
  const ice = d.cooling
    ? "#ff8760"
    : d.exhausted && !d.ready
      ? "#ffd585"
      : "#65eaff";
  const fire = hot || heat >= 85 ? "#ff5346" : "#ff9b48";
  const alert =
    f?.activePhase?.disarmed && !f.evasion
      ? t("Armes suspendues")
      : hot
        ? t("Surchauffe")
        : obstructed
          ? t("Obstacle")
          : aligned && !inRange
            ? t("Hors portée")
            : "";
  const direction = target && screenPoint(s, target.pos, aspect, pose);
  const cue =
    !ready &&
    rel &&
    direction &&
    (direction.off ||
      rel.degrees >= 10 ||
      Math.hypot(
        (direction.x - x) * innerWidth,
        (direction.y - y) * innerHeight,
      ) > 130);
  const angle =
    rel && rel.degrees > 90
      ? rel.angle
      : direction && !direction.off
        ? Math.atan2(
            (direction.x - x) * innerWidth,
            (y - direction.y) * innerHeight,
          )
        : (rel?.angle ?? 0);
  const boostText = d.cooling
    ? (Math.ceil(10 * d.cooling) / 10).toFixed(1) + " s"
    : d.exhausted && d.ready
      ? boost
      : Math.round(d.percent) + "%";
  return (
    <div
      className={"sight " + (ready ? "on-target " : "") + (hot ? "hot" : "")}
      style={{ left: 50 + x * 50 + "%", top: 50 + y * 50 + "%" }}
    >
      <svg className="ring" viewBox="0 0 106 106" fill="none">
        <Arc
          name={t("Réserve de postcombustion")}
          value={d.percent}
          color={ice}
        />
        {(f || raid) && (
          <Arc right name={t("Chauffe des armes")} value={heat} color={fire} />
        )}
        {f?.evasion?.supplying && f.evasion.started && (
          <g
            aria-label={t("Missiles disponibles")}
            role="meter"
            aria-valuemin={0}
            aria-valuemax={6}
            aria-valuenow={f.missiles}
          >
            {Array.from({ length: 6 }, (_, i) => (
              <path
                key={i}
                d={`M${30 + 8 * i} 13h5`}
                stroke={
                  i < f.missiles
                    ? f.lock === 1 && !f.reload
                      ? "#ffbc65"
                      : "#a47349"
                    : "#39485f"
                }
                strokeWidth={5}
              />
            ))}
          </g>
        )}
        {windowSkill && f && (
          <g
            role="meter"
            aria-label={t(windowSkill.name)}
            aria-valuemin={0}
            aria-valuemax={windowSkill.seconds}
            aria-valuenow={Number(f.skillTime.toFixed(1))}
          >
            <path d="M32 14 Q53 2 74 14" stroke="#091527" strokeWidth={6} />
            <path
              d="M32 14 Q53 2 74 14"
              stroke={windowSkill.color}
              strokeWidth={3.5}
              pathLength={100}
              strokeDasharray={
                (100 * f.skillTime) / windowSkill.seconds + " 100"
              }
              strokeLinecap="round"
            />
          </g>
        )}
        <path
          d="M 53 41v7 M 53 58v7 M41 53h7 M58 53h7"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <circle cx="53" cy="53" r="1.65" fill="currentColor" />
        {ready && (
          <circle
            cx="53"
            cy="53"
            r="16"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeDasharray="9 16.13"
            transform="rotate(29 53 53)"
          />
        )}
        {!!f?.hitConfirm && (
          <path
            d="M38 38l4 4 M64 64l4 4 M38 68l4 -4 M64 42l4 -4"
            stroke="#fff4c9"
            strokeWidth="2.6"
          />
        )}
        {impact && (
          <g
            role="img"
            aria-label={
              t(impact.hull ? "Impact coque" : "Impact bouclier") +
              " · " +
              (impact.vertical
                ? impact.vertical > 0
                  ? t("dessus")
                  : t("dessous")
                : Math.abs(impact.angle) < 45
                  ? t("avant")
                  : Math.abs(impact.angle) > 135
                    ? t("arrière")
                    : impact.pan > 0
                      ? t("droite")
                      : t("gauche"))
            }
            transform={
              "rotate(" +
              (impact.vertical
                ? impact.vertical > 0
                  ? 0
                  : 180
                : impact.angle) +
              " 53 53)"
            }
            opacity={Math.min(1, (0.72 - (f!.time - impact.at)) * 3)}
            fill={impact.hull ? "#ff6845" : "#93eaff"}
            stroke="#091221"
            strokeWidth="1.2"
          >
            <path
              d={
                impact.vertical
                  ? "M43 27L53 19L63 27L53 24Z M43 33L53 25L63 33L53 30Z"
                  : "M35 29Q53 15 71 29L56 25L53 30L50 25Z"
              }
            />
            {impact.hull && <path d="M49 35L53 31L57 35Z" />}
          </g>
        )}
        {rel && rel.degrees > 90 && (
          <g
            transform={"rotate(" + (rel.angle * 180) / Math.PI + " 53 53)"}
            data-rear="true"
            stroke="#ff9c52"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M33 9 Q53 -1 73 9" opacity=".7" />
            <path d="M47 2 L53 -4 L59 2" />
          </g>
        )}
        {cue && (
          <path
            d="M53 -1L45 10L53 7L61 10Z"
            fill="#ffb360"
            stroke="#391808"
            strokeWidth="1"
            transform={"rotate(" + (angle * 180) / Math.PI + " 53 53)"}
          />
        )}
      </svg>
      {f && f.siphonFlash > 0 ? (
        <div className="siphon-pop" role="status">
          {f.shieldGain > 0 && (
            <span>
              <Shield aria-label={t("Bouclier")} />+{Math.round(f.shieldGain)}
            </span>
          )}
          {f.missileGain > 0 && (
            <span className="ammo">
              <Rocket aria-label="Missiles" />+{f.missileGain}
            </span>
          )}
        </div>
      ) : null}
      <span className="arc-stat drive-stat" style={{ color: ice }}>
        <ChevronsUp />
        {boostText}
      </span>
      {(f || raid) && (
        <span className="arc-stat heat-stat" style={{ color: fire }}>
          <Flame />
          {Math.round(heat)}%
        </span>
      )}
      {rel && (
        <div className="bearing" data-above={y > 0.56}>
          <span>
            {t(rel.label)} {rel.degrees}°
          </span>
          <i />
          <span>{Math.round(rel.distance)} m</span>
          {alert ? (
            <b>{alert}</b>
          ) : (
            phase && (
              <b className="pass-phase" data-phase={phase}>
                {t(
                  phase === "break"
                    ? "Dégagement"
                    : phase === "return"
                      ? "Retour en passe"
                      : phase === "aim"
                        ? "Tir imminent"
                        : "En attaque",
                )}
              </b>
            )
          )}
        </div>
      )}
    </div>
  );
}
