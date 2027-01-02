import {
  ArrowUpRight,
  BookOpen,
  Warehouse,
  PackageCheck,
  FileCheck2,
  Scale,
} from "lucide-react";
import type { Consignment } from "../flight/berthCargo";
import type { DockServices, Service } from "../flight/services";
import { useText, sectorText } from "./language";
import "./services.css";

export type DockPanel = DockServices & {
  activateService: (action: Service) => void;
  departure: React.ReactNode;
  berth: () => void;
  berthKey: string;
};

function ServiceText({ action }: { action: Service }) {
  const t = useText();
  const Icon =
    action.job === "report"
      ? FileCheck2
      : action.job === "pact"
        ? Scale
        : action.focus === "freight"
          ? PackageCheck
          : ArrowUpRight;
  return (
    <>
      <Icon size={16} aria-hidden="true" />
      <span>
        {action.title && <small>{t(action.title)}</small>}
        <span>{sectorText(action.label, t)}</span>
      </span>
      {action.pay !== undefined && <b>+{action.pay} CR</b>}
    </>
  );
}

export function DockPrompt({
  panel,
  shortcut,
}: {
  panel: DockPanel;
  shortcut: string;
}) {
  const primary = panel.actions[0];
  return (
    <button
      key={primary.job + String(primary.focus) + primary.label}
      className="freight-prompt ready dock-prompt"
      onClick={() => panel.activateService(primary)}
    >
      <kbd>{shortcut}</kbd>
      <ServiceText action={primary} />
    </button>
  );
}

export function DockLinks({
  panel,
  shipment,
}: {
  panel: DockPanel;
  shipment?: Consignment;
}) {
  const t = useText();
  return (
    <div className="dock-links" role="group" aria-label={t("Services du quai")}>
      {panel.actions.slice(1).map((a) => {
        const link = a.job === "board" || a.job === "hangar";
        const Icon = a.job === "board" ? BookOpen : Warehouse;
        return (
          <button
            key={a.job + String(a.focus)}
            className={
              link ? "dock-link" : a.focus !== undefined ? "dock-task" : ""
            }
            onClick={() => panel.activateService(a)}
          >
            {link ? (
              <>
                <Icon size={15} aria-hidden="true" />
                {t(a.job === "board" ? "Missions" : a.label)}
              </>
            ) : (
              <ServiceText action={a} />
            )}
          </button>
        );
      })}
      {panel.port && (
        <button
          className="berth-link"
          data-noria={shipment?.action}
          onClick={panel.berth}
        >
          <kbd aria-hidden="true">{panel.berthKey}</kbd>
          {shipment ? (
            <span>
              {t("Entrer au sas")}
              <small>
                {t(
                  shipment.action === "deliver"
                    ? "Livrer pour Noria"
                    : "Fret de Noria",
                )}{" "}
                · +{shipment.fee} CR
              </small>
            </span>
          ) : (
            t(panel.port === "forge" ? "Accoster à Nacre" : "Entrer au sas")
          )}
        </button>
      )}
      {panel.departure}
    </div>
  );
}
