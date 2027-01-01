import { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  MapPin,
  Radio,
  Shield,
  ScanLine,
  Route,
  Package,
  LockKeyhole,
} from "lucide-react";
import type { Action, ShipState } from "../flight/model";
import type { Legacy, Run } from "../flight/expedition";
import { roster, type Specialist } from "../flight/crew";
import { personal, stories } from "../flight/personal";
import { route, stars } from "../flight/atlas";
import { useText } from "./language";
import "./personal.css";

const icons = {
  yuna: Route,
  sol: Shield,
  lio: ScanLine,
  noor: Radio,
  pax: Package,
};
const actions = {
  market: "Ouvrir le marché et les contrats",
  dock: "Ouvrir le quai",
  lane: "Reprendre la liaison",
  signal: "Suivre le signal",
  port: "Tracer le cap",
};
export function PersonalLog({
  ship,
  bank,
  run,
  binding,
  follow,
}: {
  ship: ShipState;
  bank: Legacy;
  run?: Run;
  binding: (action: Action) => string;
  follow: (id: Specialist) => void;
}) {
  const t = useText();
  const entries = (Object.keys(stories) as Specialist[]).map((id) =>
    personal(ship, bank, id, run),
  );
  const [selected, pick] = useState<Specialist>(() =>
    ship.courier?.escort?.rescue
      ? "sol"
      : ship.freight?.detour
        ? "lio"
        : (
            entries.find((e) => e.state === "En cours") ??
            entries.find((e) => e.state !== "Mission terminée") ??
            entries[0]
          ).id,
  );
  const step = entries.find((e) => e.id === selected)!;
  const { progress, goal, state, shortcut } = step;
  const title = (label: string) => t(label).split(" · ")[1];
  const path = goal && ship.abroad ? route(ship.nav!.system, goal.star) : [];
  return (
    <div className="dispatch personal-log">
      <div className="requests">
        {entries.map((entry) => {
          const Icon = icons[entry.id];
          const Status =
            entry.state === "Mission terminée"
              ? CheckCircle2
              : entry.state === "Prérequis"
                ? LockKeyhole
                : entry.state
                  ? CircleDot
                  : undefined;
          return (
            <button
              key={entry.id}
              onClick={() => pick(entry.id)}
              aria-pressed={selected === entry.id}
            >
              <Icon size={18} aria-hidden="true" />
              <span>
                <strong>{roster[entry.id].name}</strong>
                <small>{title(entry.title)}</small>
              </span>
              {Status && <Status size={16} aria-label={t(entry.state!)} />}
            </button>
          );
        })}
      </div>
      <article className="dispatch-detail" aria-live="polite">
        <div className="story-phase">
          <small>{t(state ?? "À découvrir")}</small>
          {step.prize && <b>{t(step.prize)}</b>}
        </div>
        <h2>{title(step.title)}</h2>
        <small className="story-place">
          <MapPin size={14} aria-hidden="true" />
          {t(step.place)}
          {step.seconds !== undefined && <b>{step.seconds} s</b>}
        </small>
        {path.length > 0 && (
          <p>{path.map((x) => t(stars[x].name)).join(" → ")}</p>
        )}
        {progress && (
          <div className="story-progress">
            {Array.from({ length: progress[1] }, (_, i) => (
              <i className={i < progress[0] ? "read" : ""} key={i} />
            ))}
            <small>
              {t(selected === "lio" ? "Balises" : "Anneaux")} ·{" "}
              {progress.join("/")}
            </small>
          </div>
        )}
        <p>{t(step.hint)}</p>
        {step.commands && (
          <div className="story-commands">
            {step.commands.map(([action, label, amount]) => (
              <span key={action}>
                <kbd>{binding(action)}</kbd>
                {t(label)}
                {amount ? " · " + amount + " CR" : ""}
              </span>
            ))}
          </div>
        )}
        <div className="log-actions">
          <button className="take-job" onClick={() => follow(step.id)}>
            {t(shortcut ? actions[shortcut] : "Reprendre le vol")}
            {shortcut && <ArrowUpRight size={16} />}
          </button>
        </div>
      </article>
    </div>
  );
}
