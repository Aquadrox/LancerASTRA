import { ArrowLeft, Play, RotateCcw, Shield } from "lucide-react";
import { useContext } from "react";
import { type EvasionSession, pulses, initialShield } from "../flight/evasion";
import { type PhaseMode, phaseModes } from "../flight/talents";
import { LanguageContext, useText } from "./language";

export function EvasionPanel({
  session,
  retry,
  resume,
  leave,
  menu,
  ability,
  strafe,
}: {
  session: EvasionSession;
  retry: (mode: PhaseMode) => void;
  resume: () => void;
  leave: () => void;
  menu: boolean;
  ability: string;
  strafe: string;
}) {
  const t = useText(),
    lang = useContext(LanguageContext);
  const { trial, finished, interrupted, scores } = session;
  return (
    <div className="veil">
      <section
        className="range-panel evasion-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t("Esquive laser")}
      >
        <div className="range-bar">
          <small>
            <Shield size={17} />
            {t("Esquive laser")} · Vanguard
          </small>
          <button onClick={leave}>
            <ArrowLeft size={16} />
            {t(menu ? "Menu principal" : "Retour au hangar")}
          </button>
        </div>
        <div className="range-bar">
          <h2>
            {t(
              !finished
                ? "Essai en pause"
                : interrupted
                  ? "Essai interrompu"
                  : "Bilan d’esquive",
            )}
          </h2>
          <small>
            {t("Bouclier initial")} · {initialShield}
          </small>
        </div>
        <div className="range-cards">
          {(["phase", "refract", "veil"] as const).map((mode) => {
            const spec = phaseModes[mode],
              score = scores.get(mode);
            return (
              <button
                key={mode}
                className="range-card"
                style={{ color: spec.color }}
                onClick={() => retry(mode)}
              >
                <strong>{t(spec.name)}</strong>
                <span>
                  {spec.seconds.toLocaleString(lang)} s ·{" "}
                  {spec.shield
                    ? "+" + spec.shield + " " + t("Bouclier")
                    : t(spec.disarmed ? "Armes suspendues" : "Armes actives")}
                </span>
                {score ? (
                  <>
                    <b>
                      {score.avoided}/{pulses} {t("sans dégâts")}
                    </b>
                    <div className="pulse-list">
                      {score.outcomes.map((outcome, n) => (
                        <span key={n} data-outcome={outcome}>
                          {n + 1} · {t(outcome)}
                        </span>
                      ))}
                    </div>
                    <span>
                      {t("Dégâts reçus")} · {Math.round(score.damage)}
                    </span>
                    <span>
                      {t("Bouclier")} +{Math.round(score.restored)} ·{" "}
                      {t("Annulés")} {Math.round(score.protectedDamage)}
                    </span>
                  </>
                ) : (
                  <div className="no-score">{t("Aucun essai")}</div>
                )}
                <em>
                  {score ? <RotateCcw size={15} /> : <Play size={15} />}
                  {t(score ? "Rejouer" : "Essayer")}
                </em>
              </button>
            );
          })}
        </div>
        <p>
          {finished
            ? t("Traversé signifie que le Déphasage a annulé le tir.")
            : t("Relancer un essai annulera la manche en cours.")}{" "}
          {strafe} · {t("Esquive")} · {ability} · {t("Protection unique")}
        </p>
        {!finished ? (
          <button className="engage" onClick={resume}>
            <Play size={16} />
            {t("Reprendre")} · {t(phaseModes[trial.mode].name)} ·{" "}
            {trial.remaining.toFixed(1)} s
          </button>
        ) : (
          <small>{t("Armes désactivées pour cet exercice gratuit")}</small>
        )}
      </section>
    </div>
  );
}
