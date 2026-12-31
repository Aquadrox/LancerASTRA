import { useText, translate } from "./language";
import { Package, Check, ChevronsLeft, ChevronsRight } from "lucide-react";
import {
  offer,
  toggleParcel,
  fee,
  boundary,
  offset,
  clearOfScan,
  type Scan,
} from "../flight/pax";
import type { ShipState } from "../flight/model";
import type { Run, Legacy } from "../flight/expedition";
import "./customs.css";

export function Contract({
  run,
  bank,
  store,
  strafe,
}: {
  run: Run;
  bank: Legacy;
  store: (r: Run) => void;
  strafe: string;
}) {
  const t = useText();
  const stage = offer(run, bank);
  if (!stage) return null;
  const active = !!run.passage;
  return (
    <div className={"pax-offer" + (active ? " loaded" : "")}>
      <Package size={23} />
      <div>
        <strong>
          Pax · {stage === 1 ? t("Colis clandestin") : t("Second passage")} · +
          {fee(stage)}
          {" " + t("CR à l’extraction")}
        </strong>
        <span>
          {active
            ? t === translate
              ? `After jumping, strafe ${boundary(stage)} m with ${strafe}. If caught, you only lose the bonus.`
              : `Au saut, décale-toi de ${boundary(stage)} m avec ${strafe}. En cas de saisie, seule la prime est perdue.`
            : stage === 1
              ? t(
                  "Facultatif · Évite le contrôle au départ, sur l’une ou l’autre route.",
                )
              : t(
                  "Garde tes 90 CR à extraire ou risque cette prime sur un contrôle plus large.",
                )}
        </span>
      </div>
      <button
        aria-pressed={active}
        onClick={() => store(toggleParcel(run, bank))}
      >
        {active && <Check size={16} />}
        {active
          ? stage === 1
            ? t("Retirer le colis")
            : t("Garder la prime simple")
          : stage === 1
            ? t("Charger le colis")
            : t("Doubler la prime")}
      </button>
    </div>
  );
}

export function Customs({
  ship,
  scan,
  warning,
  left,
  right,
}: {
  ship: ShipState;
  scan: Scan;
  warning: string;
  left: string;
  right: string;
}) {
  const t = useText();
  const safe = clearOfScan(ship, scan);
  const distance = offset(ship, scan);
  const limit = boundary(scan.stage);
  const marker = 50 + Math.max(-48, Math.min(48, (distance / limit) * 28));
  return (
    <div className={"customs" + (safe ? " clear" : "")} role="status">
      <div>
        <b>{scan.storm ? t("Onde ionique") : t("Pax · Contrôle")}</b>
        <time>{(Math.ceil(10 * scan.remaining) / 10).toFixed(1)} s</time>
      </div>
      <div className="scan-line">
        <i style={{ left: marker + "%" }} />
      </div>
      <div>
        <kbd>{left}</kbd>
        <ChevronsLeft size={14} />
        <strong>
          {safe
            ? t("Reste hors zone")
            : t("Décale-toi de") +
              " " +
              Math.ceil(limit - Math.abs(distance)) +
              " m"}
        </strong>
        <ChevronsRight size={14} />
        <kbd>{right}</kbd>
      </div>
      {warning && <div className="scan-warning">{warning}</div>}
    </div>
  );
}
