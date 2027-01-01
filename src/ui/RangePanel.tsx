import { ArrowLeft, Play, RotateCcw, Crosshair } from "lucide-react";
import { useContext, useState } from "react";
import {
  type RangeSession,
  type TrialScore,
  trialSeconds,
} from "../flight/range";
import { type RuptureMode, ruptureModes } from "../flight/talents";
import { guns } from "../flight/combat";
import { LanguageContext, useText } from "./language";
import "./range.css";

function HeatPlot({ score }: { score: TrialScore }) {
  const points = score.heat.map((heat, i) => i + "," + (100 - heat)).join(" ");
  return (
    <svg
      className="heat-plot"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0 1H100"
        stroke="#ff734f"
        strokeDasharray="3 4"
        vectorEffect="non-scaling-stroke"
      />
      <polygon
        points={"0,100 " + points + " 100,100"}
        fill="currentColor"
        opacity=".15"
      />
      <polyline
        points={points}
        stroke="currentColor"
        fill="none"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function RangePanel({
  session,
  retry,
  leave,
  resume,
  menu,
  assist,
  weapon,
}: {
  session: RangeSession;
  retry: (mode: RuptureMode, gun: number) => void;
  leave: () => void;
  resume: () => void;
  menu: boolean;
  assist: string;
  weapon: string;
}) {
  const lang = useContext(LanguageContext);
  const t = useText();
  const { finished, interrupted, scores } = session;
  const now = session.trial.score;
  const [gun, pick] = useState(session.ship.fight!.gun);
  const current = ruptureModes[now.mode];
  return (
    <div className="veil">
      <section
        className="range-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t("Stand de tir")}
      >
        <div className="range-bar">
          <small>
            <Crosshair size={17} />
            {t("Stand de tir")} · Vanguard
          </small>
          <button onClick={leave}>
            <ArrowLeft size={16} />
            {menu ? t("Menu principal") : t("Retour au hangar")}
          </button>
        </div>
        <div className="range-bar">
          <h2>
            {!finished
              ? t("Essai en pause")
              : interrupted
                ? t("Essai interrompu")
                : t("Bilan de tir")}
          </h2>
          <div className="range-guns">
            {guns.map((g, i) => (
              <button key={i} aria-pressed={gun === i} onClick={() => pick(i)}>
                {t(g.name)}
              </button>
            ))}
          </div>
        </div>
        <div className="range-cards">
          {(["base", "burst", "sustain"] as const).map((mode) => {
            const spec = ruptureModes[mode],
              score = scores.find((s) => s.mode === mode && s.gun === gun);
            return (
              <button
                key={mode}
                className="range-card"
                style={{ color: spec.color }}
                onClick={() => retry(mode, gun)}
              >
                <strong>{t(spec.name)}</strong>
                <span>
                  +{spec.bonus} % · {spec.seconds.toLocaleString(lang)} s
                </span>
                {score ? (
                  <>
                    <b>
                      {Math.round(score.damage)} {t("dégâts")}
                    </b>
                    <span>
                      {t("À 2,5 s")} · {Math.round(score.opening)} {t("dégâts")}
                    </span>
                    <span>
                      {t("Impacts")} {score.hits}/{score.fired}
                    </span>
                    <HeatPlot score={score} />
                    <span>
                      {t("Pic de chauffe")} {Math.round(score.peak)} %
                    </span>
                  </>
                ) : (
                  <div className="no-score">{t("Aucun essai")}</div>
                )}
                <em>
                  {score ? <RotateCcw size={15} /> : <Play size={15} />}
                  {score ? t("Rejouer") : t("Essayer")}
                </em>
              </button>
            );
          })}
        </div>
        <p>
          {finished
            ? t("Dernier essai par arme et variante. Aucun crédit dépensé.")
            : t("Relancer un essai annulera la manche en cours.")}{" "}
          {t("Le premier tir active la compétence.")} {assist} ·{" "}
          {t("Poursuite")} · {weapon} · {t("Arme avant le tir")}
        </p>
        {!finished && (
          <button className="engage" onClick={resume}>
            <Play size={16} />
            {t("Reprendre")} · {t(current.name)} ·{" "}
            {session.trial.remaining.toFixed(1)} s
          </button>
        )}
        {finished && (
          <small>
            {trialSeconds} s · {t("Tirs principaux uniquement")}
          </small>
        )}
      </section>
    </div>
  );
}
