import {
  Magnet,
  RadioTower,
  ArrowLeft,
  Play,
  RotateCcw,
  Shield,
  HeartPulse,
} from "lucide-react";
import { useContext } from "react";
import {
  type EvasionSession,
  type DefenseMode,
  siphonStart,
  jamSeconds,
  pulses,
  initialShield,
  damaged,
} from "../flight/evasion";
import {
  siphonModes,
  masteries,
  jamModes,
  repairModes,
  phaseModes,
} from "../flight/talents";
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
  retry: (mode: DefenseMode) => void;
  resume: () => void;
  leave: () => void;
  menu: boolean;
  ability: string;
  strafe: string;
}) {
  const t = useText(),
    lang = useContext(LanguageContext);
  const { trial, finished, interrupted, scores } = session;
  const supply = trial.supplying,
    repair = trial.repairing,
    jam = trial.jamming;
  const title = t(
    supply
      ? "Siphon sous le feu"
      : jam
        ? "Brouillage de Manta"
        : repair
          ? "Réparation sous le feu"
          : "Esquive laser",
  );
  const variants = {
    ...phaseModes,
    ...repairModes,
    ...jamModes,
    ...siphonModes,
  };
  const options = supply
    ? masteries.salvage.options
    : jam
      ? masteries.jam.options
      : repair
        ? masteries.repair.options
        : masteries.phase.options;
  return (
    <div className="veil">
      <section
        className="range-panel evasion-panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="range-bar">
          <small>
            {supply ? (
              <Magnet size={17} />
            ) : jam ? (
              <RadioTower size={17} />
            ) : repair ? (
              <HeartPulse size={17} />
            ) : (
              <Shield size={17} />
            )}
            {title} · Vanguard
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
                  : supply
                    ? "Bilan du Siphon"
                    : jam
                      ? "Bilan de brouillage"
                      : repair
                        ? "Bilan de réparation"
                        : "Bilan d’esquive",
            )}
          </h2>
          <small>
            {supply
              ? t("Départ") +
                " · " +
                t("Bouclier") +
                " " +
                siphonStart.shield +
                " · Missiles " +
                siphonStart.missiles
              : repair
                ? t("Départ") +
                  " · " +
                  t("Coque") +
                  " " +
                  damaged.hull +
                  " · " +
                  t("Bouclier") +
                  " " +
                  damaged.shield
                : t("Bouclier initial") + " · " + initialShield}
          </small>
        </div>
        <div className="range-cards">
          {options.map((mode) => {
            const spec = variants[mode],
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
                  {"missiles" in spec ? (
                    t("Bouclier") +
                    " +" +
                    spec.shield +
                    " · Missiles +" +
                    spec.missiles
                  ) : "delay" in spec ? (
                    spec.delay ? (
                      t("Tirs retardés") + " · " + spec.delay + " s"
                    ) : (
                      t("Purge") + " · " + spec.seconds + " s"
                    )
                  ) : "hull" in spec ? (
                    spec.seconds ? (
                      t("Sur six secondes")
                    ) : (
                      t("Immédiate")
                    )
                  ) : (
                    <>
                      {spec.seconds.toLocaleString(lang)} s ·{" "}
                      {spec.shield
                        ? "+" + spec.shield + " " + t("Bouclier")
                        : t(
                            spec.disarmed
                              ? "Armes suspendues"
                              : "Armes actives",
                          )}
                    </>
                  )}
                </span>
                {jam && score ? (
                  <>
                    <b>
                      {t("Dégâts reçus")} · {Math.round(score.damage)}
                    </b>
                    <div className="salvo-timeline" aria-hidden="true">
                      {score.launches.map((time) => (
                        <i
                          key={time}
                          style={{ left: (100 * time) / jamSeconds + "%" }}
                        />
                      ))}
                    </div>
                    <span>
                      {t("Salves tirées")} · {score.salvos}
                    </span>
                    <span>
                      {t("Tirs dissipés")} · {score.cleared}
                    </span>
                    <span>
                      {t("Coque")} {Math.ceil(score.hullLeft)} · {t("Bouclier")}{" "}
                      {Math.ceil(score.shieldLeft)}
                    </span>
                  </>
                ) : score ? (
                  <>
                    {supply ? (
                      <b>
                        {t("Dégâts reçus")} · {Math.round(score.damage)}
                      </b>
                    ) : repair ? (
                      <b>
                        {t("Coque finale")} · {Math.ceil(score.hullLeft)} %
                      </b>
                    ) : (
                      <b>
                        {score.avoided}/{pulses} {t("sans dégâts")}
                      </b>
                    )}
                    <div className="pulse-list">
                      {score.outcomes.map((outcome, n) => (
                        <span key={n} data-outcome={outcome}>
                          {n + 1} ·{" "}
                          {t(outcome === "Interrompu" ? "Coupé" : outcome)}
                        </span>
                      ))}
                    </div>
                    {supply ? (
                      <>
                        <span>
                          {t("Coque")} {Math.ceil(score.hullLeft)} ·{" "}
                          {t("Bouclier")} {Math.ceil(score.shieldLeft)}
                        </span>
                        <span>
                          {t("Missiles tirés")} ·{" "}
                          {score.supplied
                            ? score.launched + "/" + score.supplied
                            : "—"}
                        </span>
                        <span>
                          {t("Bouclier récupéré")} · +
                          {Math.round(score.restored)}
                        </span>
                      </>
                    ) : repair ? (
                      <>
                        <span>
                          {t("Coque")} +{Math.round(score.rebuilt)} ·{" "}
                          {t("Bouclier")} +{Math.round(score.restored)}
                        </span>
                        <span>
                          {t("Bouclier final")} · {Math.ceil(score.shieldLeft)}{" "}
                          %
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {t("Dégâts reçus")} · {Math.round(score.damage)}
                        </span>
                        <span>
                          {t("Bouclier")} +{Math.round(score.restored)} ·{" "}
                          {t("Annulés")} {Math.round(score.protectedDamage)}
                        </span>
                      </>
                    )}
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
          {interrupted
            ? t("Coque détruite. Le dernier essai complet est conservé.")
            : finished
              ? t(
                  supply
                    ? "Un impact pendant la visée interrompt le laser."
                    : jam
                      ? "Un trait par salve. Chaque salve contient cinq tirs."
                      : repair
                        ? "Les gains indiquent les points réellement restaurés."
                        : "Traversé signifie que le Déphasage a annulé le tir.",
                )
              : t("Relancer un essai annulera la manche en cours.")}{" "}
          {strafe} · {t("Esquive")} · {ability} ·{" "}
          {t(
            supply
              ? "Siphon"
              : jam
                ? "Brouiller une fois"
                : repair
                  ? "Réparer une fois"
                  : "Protection unique",
          )}
        </p>
        {!finished ? (
          <button className="engage" onClick={resume}>
            <Play size={16} />
            {t("Reprendre")} · {t(variants[trial.mode].name)} ·{" "}
            {trial.remaining.toFixed(1)} s
          </button>
        ) : (
          <small>
            {t(
              supply
                ? "Clic droit · Missile après verrouillage"
                : "Armes désactivées pour cet exercice gratuit",
            )}
          </small>
        )}
      </section>
    </div>
  );
}
