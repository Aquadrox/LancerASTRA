import { ExpressOffer } from "./Express";
import type { Legacy } from "../flight/expedition";
import { station, portName, type Port } from "../flight/missions";
import {
  ArrowUpRight,
  PackageOpen,
  CircleCheck,
  BookOpen,
  Warehouse,
  Anchor,
  SkipForward,
} from "lucide-react";
import type { Consignment } from "../flight/berthCargo";
import { berthPose, berthSeconds, phases } from "../flight/berth";
import type { ShipState } from "../flight/model";
import { useText } from "./language";
import "./berth.css";

export function Berth({
  ship,
  time,
  cargo,
  express,
  best,
  transfer,
  payment,
  balance,
  showReturn,
  shortcut,
  journal,
  advance,
  service,
  close,
}: {
  ship: ShipState;
  time: number;
  cargo?: Consignment;
  payment?: number;
  balance: number;
  express: (from?: Port) => void;
  best: Legacy["expressBests"];
  transfer: (cargo: Consignment) => void;
  showReturn: () => void;
  shortcut: string;
  journal: string;
  advance: () => void;
  service: (page: "board" | "hangar") => void;
  close: () => void;
}) {
  const t = useText(),
    { nacre, phase } = berthPose(ship, time);
  const here = station(ship)!;
  const message =
    nacre && phase === 1
      ? "Portique en mouvement"
      : nacre && phase === 2
        ? "Approche du pont"
        : phases[phase];
  const loading = cargo?.action === "load";
  const ready = time === berthSeconds;
  const wing = ship.group?.members.length ?? 0;
  return (
    <div
      className="berth"
      data-phase={phase}
      data-port={
        here !== "forge" && here !== "outpost"
          ? here
          : nacre
            ? "nacre"
            : "khepri"
      }
    >
      <div className="bay-banner">
        <div>
          <small>
            <Anchor size={16} />{" "}
            {here !== "forge" && here !== "outpost"
              ? t(portName(here))
              : nacre
                ? "NACRE　/　02"
                : "KHEPRI　/　01"}
          </small>
          <strong aria-live="polite">{t(message)}</strong>
        </div>
        <div>
          <small>
            {ship.specs.code}　/　{ship.specs.name}
          </small>
          {wing > 0 && (
            <span>
              {t("Ailiers à l’extérieur")} · {wing}
            </span>
          )}
          <span>
            {t("Vol en pause")} · {balance} CR
          </span>
        </div>
      </div>
      <div className="bay-console">
        {ready &&
          payment === undefined &&
          (!cargo || cargo.action === "load" || ship.express) && (
            <ExpressOffer ship={ship} best={best?.[here]} act={express} />
          )}
        {payment !== undefined ? (
          <section className="bay-freight bay-paid" role="status">
            <CircleCheck size={20} />
            <strong>
              {t("Paiement reçu")} · +{payment} CR
            </strong>
            {loading && (
              <button onClick={showReturn}>{t("Voir le fret retour")}</button>
            )}
          </section>
        ) : (
          cargo && (
            <section className="bay-freight">
              <PackageOpen size={21} />
              <div>
                <strong>
                  {t(cargo.cargo)}
                  {cargo.count > 0 && " × " + cargo.count} → {cargo.destination}
                </strong>
                <span>
                  {t(loading ? "À l’arrivée" : "À encaisser")} · +
                  {cargo.fee + cargo.bonus} CR
                  {cargo.bonus > 0 &&
                    cargo.fee > 0 &&
                    " · Yuna +" + cargo.bonus + " CR " + t("inclus")}
                </span>
              </div>
              <button
                onClick={(e) => {
                  if (e.detail < 2) transfer(cargo);
                }}
              >
                {t(
                  loading
                    ? "Charger et décoller"
                    : cargo.action === "sell"
                      ? "Vendre le lot"
                      : cargo.action === "calibrate"
                        ? "Encaisser la prime"
                        : "Livrer la cargaison",
                )}
              </button>
            </section>
          )
        )}
        {!ready && (
          <progress
            aria-label={t("Amarrage")}
            max={berthSeconds}
            value={time}
          />
        )}
        <div>
          <button onClick={() => service("board")}>
            <BookOpen size={16} />
            <kbd aria-hidden="true">{journal}</kbd>
            {t("Missions")}
          </button>
          <button onClick={() => service("hangar")}>
            <Warehouse size={16} />
            {t("Hangar")}
          </button>
          {!ready && (
            <button onClick={advance}>
              <SkipForward size={16} />
              <kbd aria-hidden="true">{shortcut}</kbd>
              {t("Passer")}
            </button>
          )}
          <button onClick={close}>
            <kbd aria-hidden="true">{ready ? shortcut : t("Échap")}</kbd>
            {t(ready ? "Décoller" : "Retour au vol")}
            <ArrowUpRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
