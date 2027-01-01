import {
  ArrowUpRight,
  Check,
  Shield,
  RadioTower,
  Handshake,
} from "lucide-react";
import { useState } from "react";
import { network, type Network } from "../flight/atlas";
import {
  pledge,
  premium,
  rival,
  reconcile,
  sides,
  type Side,
} from "../flight/accord";
import { accordLock } from "../flight/diplomacy";
import { houses, signed } from "../flight/pacts";
import { cargoGoal, station, type Goal } from "../flight/missions";
import type { ContractProps } from "./Contracts";
import { useText } from "./language";
import "./accord.css";

function Ranks({ before, after }: { before: Network; after: Network }) {
  const t = useText();
  return (
    <div className="rank-shift" aria-live="polite">
      {sides.map((side) => (
        <span key={side}>
          {t(houses[side][0])} {signed(before[side])} →{" "}
          <b data-loss={after[side] < before[side]}>{signed(after[side])}</b>
        </span>
      ))}
    </div>
  );
}

export function AccordPanel({
  s,
  b,
  fly,
  onPact,
  mine,
}: ContractProps & { fly: (g: Goal) => void; mine: Goal }) {
  const t = useText(),
    n = network(b),
    active = n.accord?.side,
    atMine = station(s) === "mine",
    lock = accordLock(s, b);
  const [chosen, select] = useState<Side>();
  const passenger = s.haul?.kind === "delegation";
  const side = active ?? chosen;
  const preview = side && !active ? pledge(n, side) : undefined;
  const destination = passenger ? cargoGoal(s) : mine;
  return (
    <div role="region" className="accord" aria-label={t("Accord d’Oris")}>
      <div className="accord-title">
        <Handshake size={19} />
        <h2>{t("Accord d’Oris")}</h2>
        <small>{active ? t("Signé") : t("Facultatif")}</small>
      </div>
      {!active && (
        <p>
          {t(
            "Qui doit passer en premier au blocus ? Compare les primes par livraison avant de signer.",
          )}
        </p>
      )}
      <div className="accord-options">
        {sides.map((h) => {
          const Icon = h === "watch" ? Shield : RadioTower;
          if (active && active !== h) return null;
          return (
            <button
              type="button"
              key={h}
              disabled={!!active}
              aria-pressed={side === h}
              onClick={() => select(h)}
              data-side={h}
            >
              <strong>
                <Icon size={16} />
                {t(houses[h][0])}
                {h === side && <Check size={15} />}
              </strong>
              <span>
                {t(h === "watch" ? "Minerai" : "Secours")}{" "}
                {signed(premium(h, h))} CR
              </span>
              <span>
                {t(h === "watch" ? "Secours" : "Minerai")}{" "}
                {signed(premium(h, rival(h)))} CR
              </span>
            </button>
          );
        })}
      </div>
      {preview && (
        <>
          <Ranks before={n} after={preview} />
          <p>
            {t(
              chosen === "watch"
                ? preview.watch >= 2
                  ? "Scanner et Tessa disponibles."
                  : "Scanner et Tessa au rang +2."
                : preview.rebels >= 2
                  ? "Sauf-conduit et brouilleur actifs."
                  : "Sauf-conduit et brouilleur au rang +2.",
            )}{" "}
            {t(
              preview.watch < 0
                ? "Minerai bloqué sous zéro. Livre des cellules pour rouvrir la mine."
                : "Sous zéro, les contrats renouvelables de la faction ferment.",
            )}{" "}
            {t("Pour rompre l’accord, conduis la délégation d’Oris à Lyr.")}
          </p>
        </>
      )}
      {active && (
        <>
          <p>
            {t(
              passenger
                ? "Délégation à bord. Confirme la paix à l’observatoire de Lyr."
                : "Conduis les délégués d’Oris à Lyr pour lever l’accord et les écarts de prix.",
            )}{" "}
            {t("À l’arrivée, trêve de 90 s et retour au moins au rang neutre.")}
          </p>
          <Ranks before={n} after={reconcile(n)} />
        </>
      )}
      {passenger && station(s) === "ice" ? (
        <p>{t("Reprends le vol pour accueillir la délégation.")}</p>
      ) : (!atMine || passenger) && destination ? (
        <button
          className="take-job"
          disabled={!!s.courier?.escort}
          onClick={() => fly(destination)}
        >
          {t("Cap sur")} {t(destination.label)} <ArrowUpRight size={15} />
        </button>
      ) : lock ? (
        <p role="status">{t(lock)}</p>
      ) : active ? (
        <button
          className="take-job"
          onClick={(event) => {
            if (event.detail <= 1) onPact({ action: "mediate" });
          }}
        >
          {t("Embarquer la délégation")} <ArrowUpRight size={15} />
        </button>
      ) : (
        chosen && (
          <button
            className="take-job"
            onClick={() => onPact({ action: "pledge", side: chosen })}
          >
            {t(
              chosen === "watch"
                ? "Signer avec les Veilleurs"
                : "Signer avec les Déliés",
            )}
          </button>
        )
      )}
    </div>
  );
}
