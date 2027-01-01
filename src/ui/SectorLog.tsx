import type { Run, Sector } from "../flight/expedition";
import { threat } from "../flight/risk";
import { useText } from "./language";
import "./sector-log.css";

export function Threat({ sector, hull }: { sector: Sector; hull: number }) {
  const t = useText(),
    level = threat(sector, hull);
  return (
    <span className="threat" data-level={level}>
      {t("Menace")} {level}/5
      <span aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} data-lit={n <= level} />
        ))}
      </span>
    </span>
  );
}

function points(value: number) {
  if (value < 1e-6) return "0";
  return value < 0.1 ? "<0.1" : Number(value.toFixed(1)).toString();
}

export function SectorLog({ run }: { run: Run }) {
  const t = useText();
  if (!run.path.some((s) => s.log)) return null;
  const worst = Math.max(...run.path.map((s) => s.log?.damage ?? 0));
  const partial = run.path.some((s) => s.log?.damage === undefined);
  return (
    <div className="sector-log">
      <table>
        <caption>{t("Coque par secteur")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("Secteur")}</th>
            <th scope="col">{t("Durée")}</th>
            <th scope="col">{t("Dégâts")}</th>
            <th scope="col">{t("Réparations")}</th>
          </tr>
        </thead>
        <tbody>
          {run.path.map(({ name, log }, n) => {
            const { seconds, damage, repaired } = log ?? {};
            return (
              <tr key={n} data-worst={worst > 0 && damage === worst}>
                <th scope="row">
                  <span>0{n + 1}</span>
                  {name}
                </th>
                <td>
                  {seconds === undefined ? "—" : seconds.toFixed(1) + " s"}
                </td>
                <td>
                  <div className="hull-loss">
                    {damage !== undefined && (
                      <div aria-hidden="true">
                        <i
                          style={{
                            width: (100 * damage) / Math.max(100, worst) + "%",
                          }}
                        />
                      </div>
                    )}
                    {damage === undefined ? "—" : points(damage)}
                  </div>
                </td>
                <td>{repaired === undefined ? "—" : points(repaired)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {partial && (
        <div>{t("— Mesure indisponible sur cette ancienne sauvegarde")}</div>
      )}
    </div>
  );
}
