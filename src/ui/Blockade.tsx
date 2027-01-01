import { Crosshair, Radio, RadioTower, X } from "lucide-react";
import { network } from "../flight/atlas";
import { patrolImpact } from "../flight/blockade";
import { interceptSeconds } from "../flight/combat";
import type { Legacy } from "../flight/expedition";
import { reputationText, useText } from "./language";
import "./blockade.css";

export function Blockade({
  bank,
  busy,
  signal,
  close,
  jam,
  engage,
}: {
  bank: Legacy;
  busy: boolean;
  signal: string;
  close: () => void;
  jam: () => void;
  engage: () => void;
}) {
  const t = useText(),
    job = network(bank).convoy!;
  const impact = (lost: boolean) =>
    reputationText(patrolImpact(bank, lost).delta, t);
  return (
    <div className="blockade">
      <section role="dialog" aria-modal="true" aria-labelledby="call">
        <header>
          <Radio size={18} /> ORIS　/　TESSA{" "}
          <button onClick={close} aria-label={t("Retour au vol")}>
            <X size={20} />
          </button>
        </header>
        <h1 id="call">{t("Sauver le convoi")}</h1>
        <p>
          {t("6 minerais en danger")}　·　{t("Nacre dans")} {job.remaining}{" "}
          s　·　{t("Vol en pause")}
        </p>
        <div className="responses">
          <article>
            <h2>
              <RadioTower size={20} />
              {t("Brouillage")}
            </h2>
            <p>
              {t(
                "Reste à moins de 155 m de Tessa pendant 8 s avant le portail.",
              )}
            </p>
            <strong>{t("90 CR à l’arrivée")}</strong>
            <span>{t("Réputations inchangées")}</span>
            <p>{t("Trop loin ou trop tard, le fret reste menacé.")}</p>
            <button onClick={jam}>
              <kbd>{signal}</kbd> {t("Couvrir Tessa")}
            </button>
          </article>
          <article>
            <h2>
              <Crosshair size={20} />
              {t("Interception")}
            </h2>
            <p>
              {t("Détruis Vesper et ses deux ailiers en moins de")}{" "}
              {interceptSeconds} s.
            </p>
            <strong>{t("120 CR à l’arrivée")}</strong>
            <span>{impact(false)}</span>
            <p>
              {busy ? (
                t("Termine l’expédition suspendue pour pouvoir intervenir.")
              ) : (
                <>
                  {t("Échec ou abandon · Fret saisi, Oris affaiblie")}
                  <br />
                  {impact(true)}
                </>
              )}
            </p>
            <button disabled={busy} onClick={engage}>
              {t("Intercepter la patrouille")}
            </button>
          </article>
        </div>
        <button onClick={close} className="later">
          {t("Échap · Reprendre le vol sans intervenir")}
        </button>
      </section>
    </div>
  );
}
