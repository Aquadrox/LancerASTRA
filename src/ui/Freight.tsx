import { TurnIndicator } from "./TurnIndicator";
import { ExpressHUD } from "./Express";
import { DockPrompt, DockLinks, type DockPanel } from "./Services";
import { useText, sectorText } from "./language";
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
  turn,
  toggleCruise,
  switchLane,
  laneKey,
  pulseKey,
  pulse,
  panel,
  squad,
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
  turn?: number;
  toggleCruise: () => void;
  switchLane: () => void;
  laneKey: string;
  pulseKey: string;
  pulse: () => void;
  panel?: DockPanel;
  squad: React.ReactNode;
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
  const t = useText();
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
        <small>
          {t("Secteur libre　/") + "　"}
          {ship.specs.name}
        </small>
        <strong>{t(ship.target.name)}</strong>
        <span>
          {turn !== undefined && !ready ? (
            <TurnIndicator degrees={turn} />
          ) : beacon ? (
            reading ? (
              t("Lecture possible en vol")
            ) : (
              t("Passe à moins de") + " " + scanRange + " m"
            )
          ) : ready ? (
            (f.detour ? t("Signal à portée") : t("À portée du quai")) +
            " · " +
            Math.round(ship.distance) +
            " m"
          ) : ship.distance <= ship.target.radius ? (
            t("Freine sous 35 m/s")
          ) : (
            t("Approche à") +
            " " +
            ship.target.radius +
            " " +
            t("m · Vitesse < 35 m/s")
          )}
        </span>
        {panel && <DockLinks panel={panel} />}
        {onRoute && (f.lane || canJoin(ship)) && (
          <button
            className="lane-toggle"
            onClick={switchLane}
            aria-pressed={!!f.lane}
          >
            <ChevronsRight size={16} />
            <kbd>{laneKey}</kbd>
            {f.lane
              ? t("Quitter la voie")
              : t("Voie rapide ·") + " " + laneSpeed + " m/s"}
          </button>
        )}
        {onRoute && !bank.laneMapped && (mission || f.scans !== undefined) && (
          <div className="lane-task">
            <b>
              Yuna · {scans}/{gates.length}
              {" " + t("anneaux")}
            </b>
            <span>
              {scans === gates.length
                ? t("À l’amarrage · +") + reward(f) + " CR"
                : !mission
                  ? t("Anneau manqué · Réessaie au retour")
                  : f.lane
                    ? t("Prime à l’arrivée · +") + reward(f) + " CR"
                    : t("Calibre la voie rapide · +") + reward(f) + " CR"}
            </span>
          </div>
        )}
        {survey && (
          <div className="echo-task">
            <b>
              {t("Lio · Archives ·")}{" "}
              {survey === "cache"
                ? t("Cache localisée")
                : (bank.survey ? 1 : 0) + t("/2 relevés")}
            </b>
            <button className="distress" onClick={divert}>
              <Radio size={16} />
              <kbd>{signal}</kbd>
              {f.echo
                ? t("Reprendre la route")
                : survey === "cache"
                  ? t("Rejoindre la cache")
                  : t("Suivre les balises")}
            </button>
            {beacon && !bank.survey && (
              <button onClick={nextBeacon}>
                <kbd>{cycle}</kbd>
                {t("Viser")}{" "}
                {t(echoes[otherEcho(beacon)].name.replace("Balise ", ""))}
              </button>
            )}
          </div>
        )}
        {ready && f.echo === "cache" && (
          <div className="archive-choice">
            <b>{t("Archives de l’Aurore · Choix définitif")}</b>
            <button onClick={act}>
              <kbd>{dock}</kbd>
              {t("Confier à Lio")} <strong>{t(archiveReward(bank))}</strong>
            </button>
            <button onClick={sellArchive}>
              <kbd>{pulseKey}</kbd>
              {t("Vendre") + " "}
              <strong>+{archivePay} CR</strong>
            </button>
          </div>
        )}
        {f.discovered && !f.salvaged && (
          <button className="distress" onClick={divert}>
            <Radio size={16} /> <kbd>{signal}</kbd>
            {f.detour ? t("Reprendre la route") : t("Suivre le signal")}
          </button>
        )}
      </div>
      {mission && f.lane && (
        <button className="lane-pulse" onClick={pulse} disabled={!windowOpen}>
          {f.armed ? (
            t("Impulsion armée")
          ) : (
            <>
              <kbd>{pulseKey}</kbd>
              {windowOpen
                ? t("Impulsion · +") + pulsePay + " CR"
                : t("Anneau à") + " " + Math.ceil(remaining(ship)) + " m"}
            </>
          )}
        </button>
      )}
      <div className="manifest">
        <div className="account">
          <Coins size={15} />
          {bank.credits} CR{" "}
          <span>
            {t("Soute") + " "}
            {count}/{ship.specs.hold}
          </span>
        </div>
        <ExpressHUD ship={ship} />
        {squad}
        {receipt && (
          <div className="paid">
            <CheckCircle2 size={16} />
            {sectorText(receipt, t)}
          </div>
        )}
        <div className="manifest-body">
          <small>
            <Package size={16} />
            {offer
              ? t("Contrat proposé")
              : f.phase === "trade"
                ? t("Lot personnel")
                : count
                  ? t("En soute")
                  : t("Vol libre")}
          </small>
          {f.phase === "free" ? (
            <>
              <strong>{t("Soute vide")}</strong>
              <span>{t("Accoste pour voir les contrats.")}</span>
            </>
          ) : (
            <>
              <strong>
                {t(origin.cargo)} × {count || origin.units}
              </strong>
              <div className="itinerary">
                {origin.short}
                <ArrowRight size={14} />
                {to.short}
                <b>+{cash || origin.reward} CR</b>
              </div>
              <div className="trust">
                {f.phase === "trade"
                  ? t("Bénéfice +") + (cash - f.order.paid) + " CR · "
                  : t(to.faction) + " "}
                {f.phase === "trade" ? to.short + " " : ""}+
                {Math.min(10 - trust, reputation(f) || 2)}
              </div>
            </>
          )}
        </div>
        {!count && !f.detour && (
          <div className="skip">
            <kbd>{cycle}</kbd>
            {offer ? t("Voyager à vide") : t("Revoir le contrat")}
          </div>
        )}
        <button className="board-link" onClick={atlas}>
          <kbd>{atlasKey}</kbd>
          {t("Carte stellaire")}
          <Radio size={16} />
        </button>
        <button className="board-link" onClick={open}>
          <kbd>{board}</kbd>
          {t("Marché et contrats")}
          <ChartNoAxesCombined size={17} />
        </button>
      </div>
      {ship.courier && (
        <button className="courier-hud" onClick={open}>
          Mira · {ports[ports[ship.courier.from].to].short} ·{" "}
          {ship.courier.paused ? t("En attente") : eta(ship.courier) + " s"} · +
          {ship.courier.fee} CR
        </button>
      )}
      {panel ? (
        <DockPrompt panel={panel} shortcut={dock} />
      ) : ready && f.echo === "cache" ? null : ready || reading ? (
        <button className="freight-prompt ready" onClick={act}>
          <kbd>{dock}</kbd>
          {t(beacon ? "Relever le signal" : "Fouiller l’épave")}
        </button>
      ) : f.lane ? (
        <div
          className="lane-progress"
          role="progressbar"
          aria-label={t("Trajet rapide")}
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
            t("Reprendre les commandes")
          ) : guided ? (
            t("Guidage actif")
          ) : (
            <>
              {t("Activer le guidage")}{" "}
              <span>{toggleGuide ? t("ou presser") : t("ou maintenir")}</span>{" "}
              <kbd>{assist}</kbd>
            </>
          )}
          <ChevronsRight size={14} />
        </button>
      )}
    </>
  );
}
