import { useState } from "react";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { outerTraffic } from "../flight/traffic";
import { Flag, Send, Timer, Navigation } from "lucide-react";
import {
  expressBonus,
  expressFee,
  expressGoal,
  expressResult,
  service,
} from "../flight/express";
import { portName, station, type Goal, type Port } from "../flight/missions";
import { stars } from "../flight/atlas";
import type { ShipState } from "../flight/model";
import { useText } from "./language";
import "./express.css";

const seconds = (n: number) => n.toFixed(2) + " s";
export function ExpressOffer({
  ship,
  act,
  best,
}: {
  ship: ShipState;
  act: (from?: Port) => void;
  best?: number;
}) {
  const t = useText(),
    here = station(ship),
    job = ship.express;
  const leg = job ? service(job.from) : here && service(here);
  if (!here || !leg || !ship.moored) return null;
  if (job) {
    const result = expressResult(job);
    if (here !== leg.to || !result) return null;
    return (
      <section className="bay-express">
        <Flag size={21} />
        <div>
          <strong>
            {t(result.win ? "Ibis battu" : "Pli livré")} ·{" "}
            {seconds(result.seconds)}
          </strong>
          <span>
            {t("Courrier Ibis")} · {leg.limit} s ·{" "}
            {result.win
              ? "+" + expressBonus + " CR " + t("inclus")
              : t("Prime expirée")}
          </span>
        </div>
        <button onClick={() => act()}>
          {t("Encaisser")} · +{result.fee} CR
        </button>
      </section>
    );
  }
  return (
    <section className="bay-express">
      <Send size={21} />
      <div>
        <strong>
          {t("Pli express")} → {t(portName(leg.to))}
        </strong>
        <span>
          {expressFee} CR · +{expressBonus} CR {t("si tu devances Ibis")} (
          {leg.limit} s)
        </span>
        {best !== undefined && (
          <span>
            {t("Record personnel")} · {seconds(best)}
          </span>
        )}
      </div>
      <button onClick={() => act(here)}>{t("Défier Ibis")}</button>
    </section>
  );
}

export function ExpressHUD({ ship }: { ship: ShipState }) {
  const t = useText(),
    job = ship.express;
  if (!job) return null;
  const leg = service(job.from)!,
    result = expressResult(job);
  const left = leg.limit - (ship.time - job.start),
    target = expressGoal(job);
  const ready = result && station(ship) === leg.to && result;
  const rival = !result && outerTraffic(ship).find((c) => c.rival);
  const gap = rival
    ? V.Distance(ship.pos, leg.b) - V.Distance(rival.pos, leg.b)
    : 0;
  return (
    <div
      className="express-clock"
      data-state={result?.win ? "win" : left <= 0 ? "late" : "race"}
    >
      <span>
        <Timer size={14} />{" "}
        {result
          ? t("Pli express") + " · " + seconds(result.seconds)
          : left > 0
            ? t("Ibis arrive dans") + " " + left.toFixed(1) + " s"
            : t("Pli express") + " · " + expressFee + " CR"}
      </span>
      <span>
        {ready
          ? t("Encaisser au sas") + " · +" + ready.fee + " CR"
          : t(target.label)}
      </span>
      {rival && (
        <span className="express-gap">
          {t(gap > 0 ? "Retard" : "Avance")} · {Math.round(Math.abs(gap))} m
        </span>
      )}
      {!result && left > 0 && <progress value={left} max={leg.limit} />}
    </div>
  );
}

export function ExpressRoute({
  ship,
  fly,
  drop,
}: {
  ship: ShipState;
  fly: (goal: Goal) => void;
  drop: () => void;
}) {
  const [armed, arm] = useState(false);
  const t = useText(),
    job = ship.express;
  if (!job) return null;
  const target = expressGoal(job);
  return (
    <div className="express-route">
      <strong>
        {t("Pli express")} · {t(stars[target.star].name)}
      </strong>
      <span>{t("À 95 m, passe sous 35 m/s puis encaisse au sas.")}</span>
      <button onClick={() => fly(target)}>
        <Navigation size={14} />
        {t(target.label)}
      </button>
      <button
        onClick={() => (armed ? drop() : arm(true))}
        onBlur={() => arm(false)}
      >
        {t(armed ? "Confirmer l’abandon" : "Abandonner le pli")}
      </button>
    </div>
  );
}
