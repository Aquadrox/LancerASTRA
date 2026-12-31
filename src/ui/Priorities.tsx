import { useState, useRef, type CSSProperties } from "react";
import {
  ChevronRight,
  Navigation,
  Package,
  Radio,
  ScanLine,
  Waypoints,
  X,
} from "lucide-react";
import { stars, type System } from "../flight/atlas";
import type { Legacy, Run } from "../flight/expedition";
import type { ShipState } from "../flight/model";
import { dockServices } from "../flight/services";
import { nextCourse } from "../flight/departure";
import { RoutePreview } from "./Departure";
import { priorities, type Focus, type Priority } from "../flight/priorities";
import { sectorText, useText } from "./language";
import "./priorities.css";

export function Priorities({
  ship,
  bank,
  run,
  selected,
  here,
  choose,
  close,
  logbook,
  journalKey,
}: {
  ship: ShipState;
  bank: Legacy;
  run?: Run;
  selected?: Focus;
  here: System;
  choose: (item: Priority) => void;
  close: () => void;
  logbook: () => void;
  journalKey: string;
}) {
  const t = useText();
  const list = useRef<HTMLDivElement>(null);
  const rows = priorities(ship, bank, run);
  const dock = dockServices(ship, bank);
  const suggested = dock && nextCourse(ship, bank, dock, run);
  const start = Math.max(
    0,
    rows.findIndex((row) => row.id === (selected ?? suggested?.id)),
  );
  const [focused, setFocused] = useState(start);
  const [hover, setHover] = useState<number>();
  const active = rows[hover ?? focused];
  return (
    <div
      className="priority-overlay"
      onClick={(e) => {
        if (e.currentTarget === e.target) close();
      }}
    >
      <section
        className="priorities"
        role="dialog"
        aria-modal="true"
        aria-labelledby="objective-heading"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.stopPropagation();
            return;
          }
          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
          e.preventDefault();
          e.stopPropagation();
          setHover(undefined);
          const items = Array.from(list.current!.querySelectorAll("button"));
          const i = items.findIndex((x) => x === document.activeElement);
          const next =
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? items.length - 1
                : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
                  items.length;
          items[next]?.focus();
        }}
      >
        <header>
          <div>
            <small>
              <Waypoints size={15} /> {t(stars[here].name)} ·{" "}
              {t("Vol en pause")}
            </small>
            <h2 id="objective-heading">{t("Changer d’objectif")}</h2>
          </div>
          <button onClick={close} aria-label={t("Fermer")}>
            <X size={20} />
          </button>
        </header>
        <div className="priority-list" ref={list}>
          {rows.map((row, i) => {
            const star = stars[row.target.star];
            const Icon =
              row.id === "freight"
                ? Package
                : row.id === "pact"
                  ? Radio
                  : ScanLine;
            return (
              <button
                key={row.id}
                style={{ "--star": star.color } as CSSProperties}
                autoFocus={i === start}
                onFocus={() => {
                  setHover(undefined);
                  setFocused(i);
                }}
                onMouseMove={() => setHover(i)}
                onMouseLeave={() => setHover(undefined)}
                aria-current={row.id === selected ? "true" : undefined}
                onClick={() => choose(row)}
              >
                <Icon size={21} />
                <span>
                  <small>
                    {t(row.kind)} · {t(star.name)}
                    {row.id === selected && (
                      <b>
                        <Navigation size={11} />
                        {t("Cap actif")}
                      </b>
                    )}
                  </small>
                  <strong>{t(row.title)}</strong>
                  <span>{sectorText(row.target.label, t)}</span>
                  {row.warning && <em>{t(row.warning)}</em>}
                </span>
                <span className="priority-range">
                  {row.ready
                    ? t("À portée")
                    : row.jumps
                      ? row.jumps + " " + t(row.jumps === 1 ? "saut" : "sauts")
                      : row.meters + " m"}
                </span>
                <ChevronRight size={16} />
              </button>
            );
          })}
        </div>
        {dock && active && !active.ready && (
          <RoutePreview ship={ship} bank={bank} course={active} />
        )}
        <footer>
          <span>
            ↑ ↓　{t("Entrée")} · {t("Tracer le cap")}
          </span>
          <button onClick={logbook}>
            <kbd>{journalKey}</kbd>
            {t("Journal de bord")}
          </button>
        </footer>
      </section>
    </div>
  );
}
