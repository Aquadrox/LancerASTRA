import {
  Package,
  ArrowRight,
  ChevronsRight,
  Coins,
  CheckCircle2,
} from "lucide-react";
import { ports } from "../flight/freight";
import type { ShipState } from "../flight/model";
import type { Legacy } from "../flight/expedition";
import "./freight.css";

export function FreightHUD({
  ship,
  bank,
  cycle,
  dock,
  assist,
  guided,
  receipt,
}: {
  ship: ShipState;
  bank: Legacy;
  cycle: string;
  dock: string;
  assist: string;
  guided: boolean;
  receipt: number;
}) {
  const f = ship.freight!;
  const port = ports[f.from];
  const offer = f.phase === "offer",
    loaded = f.phase === "loaded";
  const near = ship.distance <= ship.target.radius;
  const ready = ship.dockable;
  return (
    <>
      <div className="objective">
        <small>Secteur libre　/　{ship.specs.name}</small>
        <strong>{ship.target.name}</strong>
        <span>
          {ready
            ? "À portée du quai · " + Math.round(ship.distance) + " m"
            : near
              ? "Freine sous 35 m/s"
              : "Approche à 102 m · Vitesse < 35 m/s"}
        </span>
      </div>
      <div className="manifest">
        <div className="account">
          <Coins size={15} />
          {bank.credits} CR{" "}
          <span>
            {bank.deliveries ?? 0} livraison
            {(bank.deliveries ?? 0) > 1 ? "s" : ""}
          </span>
        </div>
        {receipt > 0 && (
          <div className="paid">
            <CheckCircle2 size={16} />
            Livraison effectuée · +{receipt} CR
          </div>
        )}
        <div className="manifest-body">
          <small>
            <Package size={16} />
            {offer ? "Contrat proposé" : loaded ? "En soute" : "Vol libre"}
          </small>
          {f.phase === "free" ? (
            <>
              <strong>Soute vide</strong>
              <span>Accoste pour voir les contrats.</span>
            </>
          ) : (
            <>
              <strong>
                {port.cargo} × {port.units}
              </strong>
              <div className="itinerary">
                {f.from === "khepri" ? "Khepri" : "Nacre"}
                <ArrowRight size={14} />
                {f.from === "khepri" ? "Nacre" : "Khepri"}
                <b>+{port.reward} CR</b>
              </div>
            </>
          )}
        </div>
        {!loaded && (
          <div className="skip">
            <kbd>{cycle}</kbd>
            {offer ? "Voyager à vide" : "Revoir le contrat"}
          </div>
        )}
      </div>
      <div className={"freight-prompt" + (ready ? " ready" : "")}>
        {ready ? (
          <>
            <kbd>{dock}</kbd>{" "}
            {offer
              ? "Accepter et charger"
              : loaded
                ? "Livrer la cargaison"
                : "S’amarrer"}
          </>
        ) : (
          <>
            <kbd>{assist}</kbd>{" "}
            {guided ? "Guidage actif" : "Maintenir pour le guidage"}
            <ChevronsRight size={14} />
          </>
        )}
      </div>
    </>
  );
}
