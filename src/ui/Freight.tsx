import {
  canJoin,
  canCalibrate,
  gates,
  pulseReady,
  pulsePay,
  reward,
  remaining,
  laneSpeed,
} from "../flight/lane";
import {
  archivePay,
  archiveReward,
  canRead,
  echoes,
  nextEcho,
  otherEcho,
  scanRange,
} from "../flight/echo";
import { wingStatus } from "../flight/formation";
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
  toggleGuide,
  assist,
  guided,
  cruise,
  toggleCruise,
  switchLane,
  laneKey,
  pulseKey,
  pulse,
  receipt,
  board,
  atlas,
  atlasKey,
  signal,
  open,
  divert,
  nextBeacon,
  sellArchive,
  act,
}: {
  ship: ShipState;
  bank: Legacy;
  cycle: string;
  dock: string;
  toggleGuide?: boolean;
  assist: string;
  guided: boolean;
  cruise: boolean;
  toggleCruise: () => void;
  switchLane: () => void;
  laneKey: string;
  pulseKey: string;
  pulse: () => void;
  receipt: string;
  board: string;
  atlas: () => void;
  atlasKey: string;
  signal: string;
  open: () => void;
  divert: () => void;
  nextBeacon: () => void;
  sellArchive: () => void;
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
  const beacon = f.echo && f.echo !== "cache" ? f.echo : undefined;
  const survey = nextEcho(ship, bank);
  const reading = canRead(ship);
  const onRoute = !f.detour && !offer;
  const mission = canCalibrate(ship, bank),
    scans = f.scans ?? 0;
  const windowOpen = pulseReady(ship);
  const progress = Math.max(
    0,
    100 * (1 - ship.distance / Math.abs(to.pos.z - origin.pos.z)),
  );
  return (
    <>
      <div className="objective">
        <small>Secteur libre　/　{ship.specs.name}</small>
        <strong>{ship.target.name}</strong>
        <span>
          {beacon
            ? reading
              ? "Lecture possible en vol"
              : "Passe à moins de " + scanRange + " m"
            : ready
              ? (f.detour ? "Signal à portée" : "À portée du quai") +
                " · " +
                Math.round(ship.distance) +
                " m"
              : ship.distance <= ship.target.radius
                ? "Freine sous 35 m/s"
                : "Approche à " + ship.target.radius + " m · Vitesse < 35 m/s"}
        </span>
        {onRoute && (f.lane || canJoin(ship)) && (
          <button
            className="lane-toggle"
            onClick={switchLane}
            aria-pressed={!!f.lane}
          >
            <ChevronsRight size={16} />
            <kbd>{laneKey}</kbd>
            {f.lane ? "Quitter la voie" : "Voie rapide · " + laneSpeed + " m/s"}
          </button>
        )}
        {onRoute && !bank.laneMapped && (mission || f.scans !== undefined) && (
          <div className="lane-task">
            <b>
              Yuna · {scans}/{gates.length} anneaux
            </b>
            <span>
              {scans === gates.length
                ? "À l’amarrage · +" + reward(f) + " CR"
                : !mission
                  ? "Anneau manqué · Réessaie au retour"
                  : f.lane
                    ? "Prime à l’arrivée · +" + reward(f) + " CR"
                    : "Calibre la voie rapide · +" + reward(f) + " CR"}
            </span>
          </div>
        )}
        {survey && (
          <div className="echo-task">
            <b>
              Lio · Archives ·{" "}
              {survey === "cache"
                ? "Cache localisée"
                : (bank.survey ? 1 : 0) + "/2 relevés"}
            </b>
            <button className="distress" onClick={divert}>
              <Radio size={16} />
              <kbd>{signal}</kbd>
              {f.echo
                ? "Reprendre la route"
                : survey === "cache"
                  ? "Rejoindre la cache"
                  : "Suivre les balises"}
            </button>
            {beacon && !bank.survey && (
              <button onClick={nextBeacon}>
                <kbd>{cycle}</kbd>Viser{" "}
                {echoes[otherEcho(beacon)].name.replace("Balise ", "")}
              </button>
            )}
          </div>
        )}
        {ready && f.echo === "cache" && (
          <div className="archive-choice">
            <b>Archives de l’Aurore · Choix définitif</b>
            <button onClick={act}>
              <kbd>{dock}</kbd>Confier à Lio{" "}
              <strong>{archiveReward(bank)}</strong>
            </button>
            <button onClick={sellArchive}>
              <kbd>{pulseKey}</kbd>Vendre <strong>+{archivePay} CR</strong>
            </button>
          </div>
        )}
        {f.discovered && !f.salvaged && (
          <button className="distress" onClick={divert}>
            <Radio size={16} /> <kbd>{signal}</kbd>
            {f.detour ? "Reprendre la route" : "Suivre le signal"}
          </button>
        )}
      </div>
      {mission && f.lane && (
        <button className="lane-pulse" onClick={pulse} disabled={!windowOpen}>
          {f.armed ? (
            "Impulsion armée"
          ) : (
            <>
              <kbd>{pulseKey}</kbd>
              {windowOpen
                ? "Impulsion · +" + pulsePay + " CR"
                : "Anneau à " + Math.ceil(remaining(ship)) + " m"}
            </>
          )}
        </button>
      )}
      <div className="manifest">
        <div className="account">
          <Coins size={15} />
          {bank.credits} CR{" "}
          <span>
            Soute {count}/{ship.specs.hold}
          </span>
        </div>
        {ship.group && <div className="skip">{wingStatus(ship)}</div>}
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
        <button className="board-link" onClick={atlas}>
          <kbd>{atlasKey}</kbd>Carte stellaire
          <Radio size={16} />
        </button>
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
      {ready && f.echo === "cache" ? null : ready || reading ? (
        <button className="freight-prompt ready" onClick={act}>
          <kbd>{dock}</kbd>
          {beacon
            ? "Relever le signal"
            : f.detour
              ? "Fouiller l’épave"
              : offer
                ? "Accepter et charger"
                : f.phase === "trade"
                  ? "Vendre le lot"
                  : count
                    ? "Livrer la cargaison"
                    : "S’amarrer"}
        </button>
      ) : f.lane ? (
        <div
          className="lane-progress"
          role="progressbar"
          aria-label="Trajet rapide"
          aria-valuenow={Math.round(progress)}
        >
          <i style={{ width: progress + "%" }} />
        </div>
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
              Activer le guidage{" "}
              <span>{toggleGuide ? "ou presser" : "ou maintenir"}</span>{" "}
              <kbd>{assist}</kbd>
            </>
          )}
          <ChevronsRight size={14} />
        </button>
      )}
    </>
  );
}
