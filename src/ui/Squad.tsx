import { ChevronsDown, Check, Navigation2, TriangleAlert } from "lucide-react";
import {
  canRally,
  gateApproach,
  gateExit,
  wingTypes,
  wingDistance,
  lateDistance,
  rallyLimit,
} from "../flight/formation";
import type { ShipState } from "../flight/model";
import { useText } from "./language";
import "./squad.css";

export function Squad({
  ship: s,
  rally,
  shortcut,
  bypass,
}: {
  ship: ShipState;
  rally: () => void;
  shortcut: string;
  bypass: boolean;
}) {
  const t = useText();
  const group = s.group;
  if (!group) return null;
  const { members, berth } = group;
  const n = members.length;
  const distances = members.map((w) => Math.round(wingDistance(s, w)));
  const far = Math.max(...distances);
  const late = far > lateDistance;
  const shipName = wingTypes[distances.indexOf(far)].name;
  const atGate = gateApproach(s);
  const exiting = gateExit(s);
  const ready = berth?.count ?? members.filter((w) => w.ready).length;
  const full = ready === n;
  const compact = atGate || exiting || group.rallyUntil;
  const status = berth
    ? t("À quai")
    : atGate
      ? t("Prêts au saut")
      : exiting
        ? t("Sortie de saut")
        : group.rallyUntil
          ? t("Ralliement")
          : "";
  const label = status
    ? status + " · " + ready + "/" + n
    : n +
      " " +
      t("en formation ·") +
      " " +
      (members.some((w) => w.avoiding)
        ? t("Évitement")
        : bypass
          ? t("File")
          : t(group.layout));
  const enabled = canRally(s);
  const action = t(group.rallyUntil ? "Annuler" : "Rappeler");
  const Icon = late
    ? TriangleAlert
    : full && (compact || berth)
      ? Check
      : group.rallyUntil
        ? ChevronsDown
        : Navigation2;
  return (
    <div
      className="squad"
      data-state={
        late ? "late" : group.rallyUntil ? "rally" : full ? "ready" : "moving"
      }
    >
      <div className="squad-state">
        <Icon size={14} aria-hidden="true" />
        {label}
        <span className="squad-positions" aria-hidden="true">
          {members.map((w, i) => (
            <i
              key={i}
              data-role={
                distances[i] > lateDistance
                  ? "late"
                  : w.ready
                    ? "ready"
                    : "moving"
              }
            />
          ))}
        </span>
      </div>
      {late && (
        <div className="squad-late">
          {t("Retard")} · {shipName} · {far} m
        </div>
      )}
      {enabled && (
        <button
          className="squad-call"
          onClick={rally}
          aria-pressed={!!group.rallyUntil}
          title={t("Rappeler l’escouade")}
        >
          <kbd>{shortcut}</kbd>
          {action}
          <span>
            {group.rallyUntil
              ? rallyLimit +
                " m/s · " +
                Math.ceil(group.rallyUntil - s.time) +
                " s"
              : group.sync
                ? t("Vitesse liée")
                : ""}
          </span>
        </button>
      )}
    </div>
  );
}
