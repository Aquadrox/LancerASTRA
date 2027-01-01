import {
  Crosshair,
  ArrowLeft,
  ArrowRight,
  Navigation,
  Play,
  RotateCcw,
} from "lucide-react";
import { bearing } from "../flight/aim";
import type { ShipState, FlightInput } from "../flight/model";
import {
  accuracy,
  passes,
  passSeconds,
  type Pass,
  type PursuitSession,
  type PassScore,
} from "../flight/pursuit";
import { useText } from "./language";
import "./pursuit.css";

function ratio(hits: number, shots: number) {
  const percent = accuracy(hits, shots);
  return percent === undefined ? "—" : percent + " %";
}
export function PursuitHud({
  ship,
  input,
  assist,
}: {
  ship: ShipState;
  input: FlightInput;
  assist: string;
}) {
  const t = useText(),
    f = ship.fight!,
    trial = f.pursuit!,
    score = trial.score;
  const tracking = input.keys.has("assist"),
    coaching = trial.pass === 1;
  const { degrees } = bearing(ship, f.focus!);
  const follow = input.toggleGuide ? t("Appuie sur") : t("Maintiens");
  const release = input.toggleGuide ? t("Réappuie sur") : t("Relâche");
  const cue = !trial.ticks
    ? t("Tire pour commencer")
    : trial.closed
      ? t("Derniers impacts")
      : !coaching
        ? tracking
          ? t("Poursuite active")
          : t("Tir manuel")
        : tracking
          ? degrees > 10
            ? t("Laisse le nez pivoter")
            : Math.hypot(input.pointerX, input.pointerY) > 0.12
              ? t("Ramène le pointeur au centre")
              : release + " " + assist
          : f.hot
            ? t("Laisse refroidir les canons")
            : degrees > 36
              ? follow + " " + assist
              : score.recovered
                ? t("Reprise réussie")
                : score.handoff
                  ? t("Vise et tire sans poursuite")
                  : t("Suis la cible à la souris");
  return (
    <>
      <div className="objective range-hud pursuit-hud">
        <small>
          {trial.pass + 1}/3 · {t(passes[trial.pass])}
        </small>
        <strong>
          {trial.ticks
            ? trial.remaining.toFixed(1) + " s"
            : t("Suis l’intercepteur")}
        </strong>
        <span>
          {t("Tir manuel")} · {ratio(score.manualHits, score.manual)}
        </span>
        <br />
        {t("Poursuite")} · {ratio(score.pursuitHits, score.pursuit)}
      </div>
      <div
        className="flight-coach"
        data-rear={degrees > 90}
        data-tracking={tracking}
      >
        <div>
          <Crosshair size={16} />
          {cue}
        </div>
        {!trial.ticks ? (
          <span>
            {t("Clic gauche · Tir")} · {passSeconds} s
          </span>
        ) : (
          !trial.closed && (
            <span>
              {degrees > 90 ? t("Cible derrière") : t("Angle")} · {degrees}°
            </span>
          )
        )}
      </div>
    </>
  );
}

function Result({ score }: { score: PassScore }) {
  const t = useText();
  return (
    <>
      <span>{t("Tir manuel")}</span>
      <b>{ratio(score.manualHits, score.manual)}</b>
      <div className="pursuit-meter">
        <i
          style={{
            width: (accuracy(score.manualHits, score.manual) ?? 0) + "%",
          }}
        />
      </div>
      <span>
        {score.manual
          ? score.manualHits + " / " + score.manual + " " + t("tirs")
          : t("Aucun tir")}
      </span>
      <span>
        {t("Poursuite")} · {ratio(score.pursuitHits, score.pursuit)}
      </span>
      <em>
        {t(
          score.recovered
            ? "Reprise réussie"
            : score.handoff
              ? "Reprise sans impact"
              : score.followed
                ? "Poursuite seule"
                : "Sans poursuite",
        )}
      </em>
    </>
  );
}
export function PursuitPanel({
  session,
  leave,
  resume,
  retry,
  assist,
  toggle,
  menu,
}: {
  session: PursuitSession;
  leave: () => void;
  resume: () => void;
  retry: (pass: Pass) => void;
  assist: string;
  toggle: boolean;
  menu: boolean;
}) {
  const t = useText(),
    { finished, interrupted, scores, trial } = session;
  const before = scores[0],
    after = scores[2];
  const a = before && accuracy(before.manualHits, before.manual),
    b = after && accuracy(after.manualHits, after.manual);
  const next = trial.pass === 0 ? 1 : 2;
  return (
    <div className="veil">
      <section
        className="range-panel pursuit-panel"
        role="dialog"
        aria-label={t("Exercice de poursuite")}
        aria-modal="true"
      >
        <div className="range-bar">
          <small>
            <Navigation size={16} />
            {t("Poursuite")} · Vanguard
          </small>
          <button onClick={leave}>
            <ArrowLeft size={16} />
            {menu ? t("Menu principal") : t("Retour au hangar")}
          </button>
        </div>
        <h2>
          {t(
            !finished
              ? "Essai en pause"
              : interrupted
                ? "Essai interrompu"
                : "Bilan de poursuite",
          )}
        </h2>
        <div className="range-cards">
          {passes.map((label, k) => {
            const score = scores[k as Pass];
            return (
              <div
                key={label}
                className="range-card"
                data-current={trial.pass === k}
              >
                <strong>
                  {k + 1} · {t(label)}
                </strong>
                {score ? (
                  <Result score={score} />
                ) : (
                  <div className="no-score">
                    {trial.pass === k
                      ? trial.remaining.toFixed(1) + " s"
                      : t("À venir")}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {after && (
          <div className="pursuit-delta">
            {a !== undefined && b !== undefined
              ? t("Écart en manuel") +
                " · " +
                (b > a ? "+" : "") +
                (b - a) +
                " pts"
              : t("Tire en manuel aux passages 1 et 3 pour comparer.")}
          </div>
        )}
        <p>
          {toggle ? t("Appuie sur") : t("Maintiens")} <kbd>{assist}</kbd>{" "}
          {t("pour suivre la cible.")}{" "}
          {toggle ? t("Réappuie sur") : t("Relâche")} <kbd>{assist}</kbd>{" "}
          {t("puis touche la cible en manuel.")}
        </p>
        <div className="return-actions">
          {!finished ? (
            <button className="engage" onClick={resume}>
              <Play size={16} />
              {t("Reprendre")}
            </button>
          ) : (
            !interrupted &&
            !after && (
              <button className="engage" onClick={() => retry(next)}>
                {t(next === 1 ? "Passage avec conseils" : "Dernier passage")}
                <ArrowRight size={16} />
              </button>
            )
          )}
          <button
            className={interrupted ? "engage" : "choose-return"}
            onClick={() => retry(trial.pass)}
          >
            <RotateCcw size={16} />
            {t("Refaire ce passage")}
          </button>
          {after && (
            <button className="engage" onClick={() => retry(0)}>
              {t("Nouvelle série")}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
