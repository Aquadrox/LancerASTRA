import {
  ArrowUpRight,
  BookOpen,
  Warehouse,
  Anchor,
  SkipForward,
} from "lucide-react";
import { berthPose, berthSeconds, phases } from "../flight/berth";
import type { ShipState } from "../flight/model";
import { useText } from "./language";
import "./berth.css";

export function Berth({
  ship,
  time,
  shortcut,
  journal,
  advance,
  service,
  close,
}: {
  ship: ShipState;
  time: number;
  shortcut: string;
  journal: string;
  advance: () => void;
  service: (page: "board" | "hangar") => void;
  close: () => void;
}) {
  const t = useText(),
    phase = berthPose(ship, time).phase;
  const ready = time === berthSeconds;
  const wing = ship.group?.members.length ?? 0;
  return (
    <div className="berth" data-phase={phase}>
      <div className="bay-banner">
        <div>
          <small>
            <Anchor size={16} /> KHEPRI　/　01
          </small>
          <strong aria-live="polite">{t(phases[phase])}</strong>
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
          <span>{t("Vol en pause")}</span>
        </div>
      </div>
      <div className="bay-console">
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
