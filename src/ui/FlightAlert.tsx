import { bearing } from "../flight/aim";
import type { CSSProperties } from "react";
import { ScanLine, Crosshair, ShieldAlert, TriangleAlert } from "lucide-react";
import { alertKind, arrivalBanner, horizon } from "../flight/alerts";
import type { ShipState } from "../flight/model";
import { arrivalDelay, volleyDelay } from "../flight/manta";
import { beamCharge } from "../flight/combat";
import { stars } from "../flight/atlas";
import { Customs } from "./Customs";
import { combatText, useText } from "./language";
import "./alerts.css";

export function FlightAlert({
  ship: s,
  left,
  right,
  brake,
  bypass,
  cruising,
  obstacle,
}: {
  ship: ShipState;
  left: string;
  right: string;
  brake: string;
  bypass: boolean;
  cruising: boolean;
  obstacle?: ShipState["pos"];
}) {
  const t = useText();
  const f = s.fight;
  const kind = alertKind(s);
  if (kind === "stop" && cruising) return null;
  const side =
    obstacle && (kind === "near" || kind === "collision")
      ? t(bearing(s, { pos: obstacle }).label)
      : undefined;
  const seconds = (time: number) =>
    (Math.ceil(time * 10) / 10).toFixed(1) + " s";
  let text = "",
    fraction: number | undefined;
  switch (kind) {
    case "arrival":
      fraction = (f!.arrival!.at - f!.time) / arrivalDelay;
      text =
        t(
          f!.nadir === "escort"
            ? "Drone dans"
            : f!.nadir === "laser"
              ? "Retour de Nadir dans"
              : f!.nadir
                ? "Nadir dans"
                : "Manta dans",
        ) +
        " " +
        seconds(f!.arrival!.at - f!.time);
      break;
    case "manta":
      fraction = (f!.volley!.fireAt - f!.time) / volleyDelay;
      text =
        t("Salve dans") +
        " " +
        seconds(f!.volley!.fireAt - f!.time) +
        " · " +
        left +
        " / " +
        right;
      break;
    case "charge":
      fraction = f!.beam!.charge / beamCharge;
      text =
        t("Laser dans") +
        " " +
        seconds(f!.beam!.charge) +
        " · " +
        (f?.canInterrupt(s) ? t("Clic droit") : left + " / " + right);
      break;
    case "beam":
      text = t(
        f?.activePhase
          ? "Laser · Protection active"
          : "Laser actif · Écarte-toi",
      );
      break;
    case "volley":
      if (f!.sector?.level === 4 && f!.focus?.boss) {
        const boss = f!.focus;
        fraction = Math.max(0, boss.shot / 1.2);
        text =
          t(boss.hp <= boss.max / 2 ? "Tir en croix" : "Tir en éventail") +
          " · " +
          left +
          " / " +
          right;
        break;
      }
      text = f!.sector?.janus
        ? t("Double salve ·") + " " + left + " / " + right
        : t("Salve imminente · Évite les tirs");
      break;
    case "collision":
      fraction = s.contact / horizon;
      text =
        t("Impact possible") +
        " · " +
        seconds(s.contact) +
        " · " +
        brake +
        " " +
        t("Freiner");
      break;
    case "impact":
      text = t("Impact");
      break;
    case "hull":
      text = t("Coque critique") + " · " + Math.ceil(s.hull) + " %";
      break;
    case "stop":
      text = t(
        bypass
          ? "Guidage coupé · Détour disponible"
          : "Guidage coupé · Contourne l’obstacle",
      );
      break;
    case "near":
      text = t("Proximité") + " · " + Math.max(0, Math.round(s.nearest)) + " m";
      break;
    case "message":
      text = combatText(f!.message, t);
      if (
        f!.evasion?.jamming &&
        f!.message === "Salve en vol" &&
        (f!.skillUsed || f!.mods?.jammer === "silence")
      )
        text += " · " + left + " / " + right;
      break;
  }
  if (f?.scan && f.scan.cleared === undefined)
    return (
      <Customs
        warning={text}
        ship={s}
        scan={f.scan}
        left={left}
        right={right}
      />
    );
  if (!kind) {
    const system = arrivalBanner(s);
    if (!system) return null;
    const star = stars[system];
    return (
      <div
        className="jump-flash"
        data-system={system}
        style={{ "--star": star.color } as CSSProperties}
      >
        <strong>{t(star.name)}</strong>
        <small>{t(star.landscape)}</small>
      </div>
    );
  }
  const Icon =
    kind === "hull"
      ? ShieldAlert
      : kind === "near"
        ? ScanLine
        : kind === "manta" ||
            kind === "arrival" ||
            kind === "charge" ||
            kind === "beam" ||
            kind === "volley"
          ? Crosshair
          : TriangleAlert;
  return (
    <div
      className={
        "notice flight-alert" +
        (kind === "near" || kind === "message" ? "" : " danger")
      }
      data-kind={kind}
      data-protected={
        !!f?.activePhase && (kind === "beam" || kind === "charge")
      }
    >
      {kind !== "message" && <Icon size={17} aria-hidden="true" />}
      <span>
        {side && <b className="obstacle-side">{side}</b>}
        {text}
      </span>
      {fraction !== undefined && (
        <i style={{ transform: "scaleX(" + Math.min(1, fraction) + ")" }} />
      )}
    </div>
  );
}
