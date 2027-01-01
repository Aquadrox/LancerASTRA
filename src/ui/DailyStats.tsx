import { Crosshair, Orbit, RadioTower, ShieldAlert } from "lucide-react";
import { forbidden, type Report } from "../flight/expedition";
import { totals, type Attempt } from "../flight/gunnery";
import { useText } from "./language";
import "./daily.css";

function Accuracy({ hits, shots }: { hits: number; shots: number }) {
  const t = useText();
  if (!shots) return <td aria-label={t("Aucun tir")}>—</td>;
  const percent = Math.round((100 * hits) / shots);
  return (
    <td>
      {percent} %{" "}
      <span>
        {hits}/{shots}
      </span>
      <div className="precision-bar">
        <i style={{ width: percent + "%" }} />
      </div>
    </td>
  );
}

function FlightRow({
  attempt,
  previous,
}: {
  attempt: Attempt;
  previous?: boolean;
}) {
  const t = useText(),
    sum = totals(attempt.legs);
  return (
    <tr>
      <th scope="row">
        {t(previous ? "Essai précédent" : "Cet essai")}
        <div className="daily-legs">
          {attempt.legs.map((leg, i) => (
            <span key={i}>
              {leg.shadow && (
                <RadioTower aria-label={t("Spectre en combat")} size={13} />
              )}
              {leg.name} ·{" "}
              {leg.tech ? t(forbidden[leg.tech].name) : t("Sans tech")}
            </span>
          ))}
        </div>
      </th>
      <Accuracy shots={sum.manual} hits={sum.manualHits} />
      <Accuracy shots={sum.pursuit} hits={sum.pursuitHits} />
      <td>{Math.round(sum.damage)}</td>
      <td>{attempt.score}</td>
    </tr>
  );
}

export function DailyStats({ report }: { report: Report }) {
  const t = useText(),
    { legs, previous, path } = report.run;
  if (!legs?.length || legs.length !== path.length) return null;
  return (
    <div className="daily-stats">
      <table aria-label={t("Précision des armes principales")}>
        <thead>
          <tr>
            <th scope="col">{t("Route et technologie")}</th>
            <th scope="col">
              <Crosshair size={14} />
              {t("Tir manuel")}
            </th>
            <th scope="col">
              <Orbit size={14} />
              {t("Poursuite")}
            </th>
            <th scope="col">
              <ShieldAlert size={14} />
              {t("Dégâts reçus")}
            </th>
            <th scope="col">Pts</th>
          </tr>
        </thead>
        <tbody>
          <FlightRow attempt={{ legs, score: report.score ?? 0 }} />
          {previous && <FlightRow attempt={previous} previous />}
        </tbody>
      </table>
      <div className="daily-key">
        {t("Impacts / tirs hors missiles · Dégâts avant régénération")}
        {[...legs, ...(previous?.legs ?? [])].some((l) => l.shadow) && (
          <span>
            <RadioTower size={13} /> {t("Spectre en combat")}
          </span>
        )}
      </div>
    </div>
  );
}
