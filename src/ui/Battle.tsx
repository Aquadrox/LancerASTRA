import { Crosshair, Navigation } from "lucide-react";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { ShipState, FlightInput } from "../flight/model";
import { anomalies } from "../flight/expedition";
import { guns } from "../flight/combat";

export function project(s: ShipState, pos: Vector3) {
  const r = pos
    .subtract(s.pos)
    .applyRotationQuaternion(s.view().conjugate())
    .subtract(s.chase);
  const scale = Math.tan(s.fov / 2) * Math.max(0.001, r.z);
  let x = ((r.x / scale) * innerHeight) / innerWidth;
  const y = -r.y / scale;
  if (r.z < 0 && Math.hypot(x, y) < 0.1) x = 1;
  const bound = Math.max(1, Math.abs(x) / 0.85, Math.abs(y) / 0.62);
  return {
    off: bound > 1,
    angle: Math.atan2(y, x) + Math.PI / 4,
    style: {
      left: 50 + (50 * x) / bound + "%",
      top: 50 + (50 * y) / bound + "%",
    },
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
              : Math.ceil(d.percent) + " %"}
        </b>
      </div>
      <i style={{ width: 100 * (d.active ? d.percent / 100 : ratio) + "%" }} />
    </div>
  );
}

export function Battle({
  ship: s,
  input,
  cycle,
  weapon,
  assist,
}: {
  ship: ShipState;
  input: FlightInput;
  cycle: string;
  weapon: string;
  assist: string;
}) {
  const f = s.fight!,
    target = f.focus;
  const tracking = input.keys.has("assist");
  const scale = Math.tan(s.fov / 2);
  const x = tracking ? 0 : ((input.aimX / scale) * innerHeight) / innerWidth;
  const y = tracking ? 0 : input.aimY / scale;
  return (
    <>
      <div className="objective">
        <small>
          {f.sector
            ? f.sector.name + " · " + (f.sector.level + 1) + "/5"
            : "Défense de Khepri"}
          　/　{f.kills} sur {f.total}
        </small>
        <strong>
          {!target
            ? "Récupère le noyau"
            : target.boss
              ? "Détruis " + f.bossName.replace(/^Le /, "le ")
              : "Intercepte les pirates"}
        </strong>
        <span>
          {tracking ? "Poursuite active" : assist + " · Maintenir pour suivre"}
          {f.sector && (
            <>
              <br />
              {anomalies[f.sector.anomaly]} · +{f.sector.credits} CR
            </>
          )}
        </span>
      </div>
      {target && (
        <div className="weapons">
          <div>
            <b>{guns[f.gun].name}</b>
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
            <span>{Math.ceil(f.heat)} %</span>
          </div>
          <div className={f.lock === 1 ? "locked" : ""}>
            Missiles × {f.missiles}
            <span>
              {f.reload
                ? f.reload.toFixed(1) + " s"
                : f.lock === 1
                  ? "Clic droit"
                  : Math.floor(f.lock * 100) + " %"}
            </span>
          </div>
          <div>
            Cible suivante <kbd>{cycle}</kbd>
          </div>
        </div>
      )}
      {f.enemies.map((e) => {
        const selected = target === e;
        const { off, angle, style } = project(s, e.pos);
        if (off && !selected) return null;
        const size = Math.max(
          36,
          Math.min(
            innerHeight * 0.35,
            (innerHeight * e.radius) / s.pos.subtract(e.pos).length() / scale +
              12,
          ),
        );
        return (
          <div
            className={
              "enemy " +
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
              <>
                <b>{e.name}</b>
                <div className="hp">
                  <i style={{ width: (e.hp / e.max) * 100 + "%" }} />
                </div>
                <small>
                  {Math.round(s.distance)} m{" "}
                  {f.lock === 1 ? "· Verrouillé" : ""}
                </small>
              </>
            )}
          </div>
        );
      })}
      {f.pickups.map((p, id) => {
        const { style, off, angle } = project(s, p.pos);
        if (off && !p.core) return null;
        return (
          <div key={id} className="drop" style={style}>
            {off ? (
              <Navigation style={{ transform: "rotate(" + angle + "rad)" }} />
            ) : p.core ? (
              "◇"
            ) : (
              "✚"
            )}
            {p.core && <span>Noyau · {Math.round(s.distance)} m</span>}
          </div>
        );
      })}
      {target && (
        <div
          className={"sight " + (f.hitConfirm > 0 ? "confirm" : "")}
          style={{ left: 50 + x * 50 + "%", top: 50 + y * 50 + "%" }}
        >
          <Crosshair size={25} />
        </div>
      )}
      {(f.warning || f.duration > 0) && (
        <div className={"notice " + (f.warning ? "danger" : "")}>
          {f.warning ? "Salve imminente · Évite les tirs" : f.message}
        </div>
      )}
    </>
  );
}
