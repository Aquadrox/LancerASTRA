import { eta } from "../flight/convoy";
import {
  Package,
  ArrowRight,
  ChevronsRight,
  Coins,
  CheckCircle2,
  Radio,
  ChartNoAxesCombined,
} from "lucide-react";
import { ports, payment, units, reputation, market } from "../flight/freight";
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
  cruise,
  toggleCruise,
  receipt,
  board,
  signal,
  open,
  divert,
  act,
}: {
  ship: ShipState;
  bank: Legacy;
  cycle: string;
  dock: string;
  assist: string;
  guided: boolean;
  cruise: boolean;
  toggleCruise: () => void;
  receipt: string;
  board: string;
  signal: string;
  open: () => void;
  divert: () => void;
  act: () => void;
}) {
  const f = ship.freight!,
    origin = ports[f.from],
    to = ports[origin.to];
  const offer = f.phase === "offer",
    ready = ship.dockable;
  const count = units(f),
    cash = payment(f),
    trust = market(bank, origin.to).trust;
  return (
    <>
      <div className="objective">
        <small>Secteur libre　/　{ship.specs.name}</small>
        <strong>{ship.target.name}</strong>
        <span>
          {ready
            ? (f.detour ? "Signal à portée" : "À portée du quai") +
              " · " +
              Math.round(ship.distance) +
              " m"
            : ship.distance <= ship.target.radius
              ? "Freine sous 35 m/s"
              : "Approche à " + ship.target.radius + " m · Vitesse < 35 m/s"}
        </span>
        {f.discovered && !f.salvaged && (
          <button className="distress" onClick={divert}>
            <Radio size={16} /> <kbd>{signal}</kbd>
            {f.detour ? "Reprendre la route" : "Suivre le signal"}
          </button>
        )}
      </div>
      <div className="manifest">
        <div className="account">
          <Coins size={15} />
          {bank.credits} CR{" "}
          <span>
            Soute {count}/{ship.specs.hold}
          </span>
        </div>
        {receipt && (
          <div className="paid">
            <CheckCircle2 size={16} />
            {receipt}
          </div>
        )}
        <div className="manifest-body">
          <small>
            <Package size={16} />
            {offer
              ? "Contrat proposé"
              : f.phase === "trade"
                ? "Lot personnel"
                : count
                  ? "En soute"
                  : "Vol libre"}
          </small>
          {f.phase === "free" ? (
            <>
              <strong>Soute vide</strong>
              <span>Accoste pour voir les contrats.</span>
            </>
          ) : (
            <>
              <strong>
                {origin.cargo} × {count || origin.units}
              </strong>
              <div className="itinerary">
                {origin.short}
                <ArrowRight size={14} />
                {to.short}
                <b>+{cash || origin.reward} CR</b>
              </div>
              <div className="trust">
                {f.phase === "trade"
                  ? "Bénéfice +" + (cash - f.order.paid) + " CR · "
                  : to.faction + " "}
                {f.phase === "trade" ? to.short + " " : ""}+
                {Math.min(10 - trust, reputation(f) || 2)}
              </div>
            </>
          )}
        </div>
        {!count && !f.detour && (
          <div className="skip">
            <kbd>{cycle}</kbd>
            {offer ? "Voyager à vide" : "Revoir le contrat"}
          </div>
        )}
        <button className="board-link" onClick={open}>
          <kbd>{board}</kbd>Marché et contrats
          <ChartNoAxesCombined size={17} />
        </button>
      </div>
      {ship.courier && (
        <button className="courier-hud" onClick={open}>
          Mira · {ports[ports[ship.courier.from].to].short} ·{" "}
          {ship.courier.paused ? "En attente" : eta(ship.courier) + " s"} · +
          {ship.courier.fee} CR
        </button>
      )}
      {ready ? (
        <button className="freight-prompt ready" onClick={act}>
          <kbd>{dock}</kbd>
          {f.detour
            ? "Fouiller l’épave"
            : offer
              ? "Accepter et charger"
              : f.phase === "trade"
                ? "Vendre le lot"
                : count
                  ? "Livrer la cargaison"
                  : "S’amarrer"}
        </button>
      ) : (
        <button
          className="freight-prompt cruise"
          onClick={toggleCruise}
          aria-pressed={cruise}
          disabled={guided && !cruise}
        >
          {cruise ? (
            "Reprendre les commandes"
          ) : guided ? (
            "Guidage actif"
          ) : (
            <>
              Activer le guidage <span>ou maintenir</span> <kbd>{assist}</kbd>
            </>
          )}
          <ChevronsRight size={14} />
        </button>
      )}
    </>
  );
}
