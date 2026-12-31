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
  const stage = offer(run, bank);
  if (!stage) return null;
  const active = !!run.passage;
  return (
    <div className={"pax-offer" + (active ? " loaded" : "")}>
      <Package size={23} />
      <div>
        <strong>
          Pax · {stage === 1 ? "Colis clandestin" : "Second passage"} · +
          {fee(stage)} CR à l’extraction
        </strong>
        <span>
          {active
            ? `Au saut, décale-toi de ${boundary(stage)} m avec ${strafe}. En cas de saisie, seule la prime est perdue.`
            : stage === 1
              ? "Facultatif · Évite le contrôle au départ, sur l’une ou l’autre route."
              : "Garde tes 90 CR à extraire ou risque cette prime sur un contrôle plus large."}
        </span>
      </div>
      <button
        aria-pressed={active}
        onClick={() => store(toggleParcel(run, bank))}
      >
        {active && <Check size={16} />}
        {active
          ? stage === 1
            ? "Retirer le colis"
            : "Garder la prime simple"
          : stage === 1
            ? "Charger le colis"
            : "Doubler la prime"}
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
  const safe = clearOfScan(ship, scan);
  const distance = offset(ship, scan);
  const limit = boundary(scan.stage);
  const marker = 50 + Math.max(-48, Math.min(48, (distance / limit) * 28));
  return (
    <div className={"customs" + (safe ? " clear" : "")} role="status">
      <div>
        <b>{scan.storm ? "Onde ionique" : "Pax · Contrôle"}</b>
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
            ? "Reste hors zone"
            : "Décale-toi de " + Math.ceil(limit - Math.abs(distance)) + " m"}
        </strong>
        <ChevronsRight size={14} />
        <kbd>{right}</kbd>
      </div>
      {warning && <div className="scan-warning">{warning}</div>}
    </div>
  );
}
