import {
  radioOffer,
  linkProgress,
  linkSeconds,
  rescueFee,
} from "../flight/noria";
import { alertKind, arrivalBanner } from "../flight/alerts";
import { noriaFreight } from "../flight/berthCargo";
import { banks, rechargeLoss } from "../flight/mist";
import { EchoCompass } from "./EchoCompass";
import type { PassageSignal } from "../flight/passage";
import { TurnIndicator } from "./TurnIndicator";
import { approachLight } from "../flight/berth";
import { ExpressHUD, ExpressRoute } from "./Express";
import { line } from "../flight/express";
import { outerTraffic } from "../flight/traffic";
import type { Goal } from "../flight/missions";
import { houses } from "../flight/pacts";
import { threatened } from "../flight/blockade";
import { DockPrompt, DockLinks, type DockPanel } from "./Services";
import {
  inspection,
  approaching,
  canSkirt,
  scanRadius,
} from "../flight/inspection";
import type { Bypass } from "../flight/bypass";
import { useText, sectorText } from "./language";
import {
  ArrowLeft,
  Orbit,
  Navigation,
  Radio,
  ArrowRight,
  ChevronsRight,
  Route,
} from "lucide-react";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { useState, type CSSProperties } from "react";
import {
  stars,
  hiddenGate,
  isOutpost,
  route,
  sites,
  courseIndex,
  nextTarget,
  resonanceEffects,
  nearbySignal,
  signals,
  surveyIndex,
  secretIndex,
  noria,
  noriaIndex,
  discoveries,
  secret,
  targets,
  network,
  war,
  technology,
  options,
  price,
  destinationText,
  restricted,
  hostilePatrol,
  canAnswer,
  radioRange,
  objective,
  cargo,
  type System,
  type Job,
} from "../flight/atlas";
import {
  cruiseLimit,
  wingTypes,
  layouts,
  spacings,
  type Spacing,
  type Layout,
} from "../flight/formation";
import { orders, type Order } from "../flight/escort";
import { market, ports } from "../flight/freight";
import { eta } from "../flight/convoy";
import { skills, insurance } from "../flight/talents";
import type { ShipState } from "../flight/model";
import type { Legacy } from "../flight/expedition";
import { rescueDial, capsuleCount } from "../flight/pacts";
import "./atlas.css";
type Props = {
  ship: ShipState;
  bank: Legacy;
  select: (i: number) => void;
  close: () => void;
};
const position = {
  khepri: [50, 22],
  oris: [84, 22],
  lyr: [16, 22],
  voile: [84, 67],
  umbra: [50, 67],
  solis: [16, 67],
};
const systems = Object.keys(stars) as System[];
const edges = systems.flatMap((from) =>
  sites[from].flatMap(({ to, worm }) => {
    if (!to || systems.indexOf(from) >= systems.indexOf(to)) return [];
    const [x, y] = position[from],
      [u, v] = position[to];
    const bend = from === "voile" && to === "solis";
    return [
      {
        from,
        to,
        worm,
        path: `M${x} ${y} ` + (bend ? "C84 108 16 108 " : "L") + u + " " + v,
      },
    ];
  }),
);

function StarChart({
  passage,
  shortcut,
  here,
  destination,
  locked,
  plotRoute,
}: {
  passage?: boolean;
  shortcut?: boolean;
  here: System;
  destination?: System;
  locked: boolean;
  plotRoute: (i: number, destination: System) => void;
}) {
  const t = useText();
  const [preview, setPreview] = useState<System>();
  const chosen = locked ? undefined : (preview ?? destination);
  const usePassage = (id: System) =>
    !!passage && (id !== destination || !!shortcut);
  const path = chosen ? route(here, chosen, usePassage(chosen)) : [];
  const legs = path
    .slice(1)
    .map((to, i) => sites[path[i]].find((site) => site.to === to)!);
  const describe = (ids: System[]) =>
    ids.map((id) => t(stars[id].name)).join(" → ");
  return (
    <div className="chart-panel">
      <div className="star-chart">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {edges.map(({ from, to, worm, path: d }) => {
            if (worm && !passage) return null;
            const active = path.some(
              (id, i) =>
                (id === from && path[i + 1] === to) ||
                (id === to && path[i + 1] === from),
            );
            return (
              <path
                key={from + to}
                d={d}
                stroke={active ? "#ffb873" : worm ? "#ac81da" : "#66abd0"}
                strokeDasharray={worm ? "5 5" : undefined}
                vectorEffect="non-scaling-stroke"
                strokeWidth={active ? 3 : 1.5}
                opacity={active ? 1 : 0.7}
              />
            );
          })}
        </svg>
        {systems.map((id) => {
          const [x, y] = position[id],
            st = stars[id];
          return (
            <button
              key={id}
              style={
                {
                  left: x + "%",
                  top: y + "%",
                  "--star": st.color,
                } as CSSProperties
              }
              data-system={id}
              data-route={
                id === chosen ? "end" : path.includes(id) ? "via" : undefined
              }
              aria-label={t(st.name)}
              aria-description={
                id === here
                  ? t("Position actuelle")
                  : describe(route(here, id, usePassage(id)))
              }
              aria-current={id === here ? "location" : undefined}
              disabled={id === here || locked}
              onMouseEnter={() => {
                if (id !== here && !locked) setPreview(id);
              }}
              onMouseLeave={() => setPreview(undefined)}
              onFocus={() => setPreview(id)}
              onBlur={() => setPreview(undefined)}
              onClick={() =>
                plotRoute(courseIndex(here, id, usePassage(id)), id)
              }
            >
              <i />
              <strong>{t(st.name)}</strong>
              <span>
                {id === here ? t("Position actuelle") : t(st.landscape)}
              </span>
            </button>
          );
        })}
      </div>
      <div className="chart-itinerary" aria-live="polite">
        <Route size={17} />
        <div>
          {chosen && legs.length ? (
            <>
              <strong>{describe(path)}</strong>
              <span>
                {legs.length === 1
                  ? t("Saut direct")
                  : legs.length + " " + t("sauts")}{" "}
                ·{" "}
                {legs
                  .map((l) => t(l.worm ? "Trou de ver" : "Portail"))
                  .join(" → ")}
              </span>
            </>
          ) : locked ? (
            t(
              "Escorte en cours · Termine ou quitte l’escorte avant de changer de cap.",
            )
          ) : (
            t("Choisis un système pour tracer le cap")
          )}
        </div>
      </div>
    </div>
  );
}

// X/Z plan in metres. Only plot contacts already known to the pilot.
// The list remains available to select neighbouring or overlapping sites.
function LocalChart({
  ship,
  contacts,
  select,
}: {
  ship: ShipState;
  contacts: ReturnType<typeof targets>;
  select: (i: number) => void;
}) {
  const t = useText();
  const [hover, setHover] = useState<number>();
  const focus = contacts.find(
    ({ index }) => index === (hover ?? ship.nav?.index),
  );
  const leg = line(ship.nav?.system ?? "khepri");
  const veil = ship.nav?.system === "voile";
  const [zoom, setZoom] = useState(false);
  const scale = zoom ? 43 : 430;
  const x = (p: V) => 50 + (p.x - (zoom ? ship.pos.x : 0)) / scale;
  const y = (p: V) => 50 - (p.z - (zoom ? ship.pos.z : 0)) / scale;
  const place = (p: V) => ({ left: x(p) + "%", top: y(p) + "%" });
  return (
    <div className="chart-panel">
      <div className="local-chart">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {veil && (
            <g className="mist-banks" fill="#c081ff">
              {banks.map(({ center, rx, rz }, i) => (
                <g key={i}>
                  <ellipse
                    cx={x(center)}
                    cy={y(center)}
                    rx={rx / scale}
                    ry={rz / scale}
                    fillOpacity=".2"
                    stroke="#cd93ff"
                    strokeOpacity=".65"
                    strokeDasharray="3 3"
                    vectorEffect="non-scaling-stroke"
                  />
                  <ellipse
                    cx={x(center)}
                    cy={y(center)}
                    rx={(rx * 0.54) / scale}
                    ry={(rz * 0.54) / scale}
                    fillOpacity=".3"
                  />
                </g>
              ))}
            </g>
          )}
          <line
            className="cargo-path"
            x1={x(leg.a)}
            y1={y(leg.a)}
            x2={x(leg.b)}
            y2={y(leg.b)}
          />
          {focus && (
            <line
              x1={x(ship.pos)}
              y1={y(ship.pos)}
              x2={x(focus.site.pos)}
              y2={y(focus.site.pos)}
              stroke="#7cf9ff"
              strokeDasharray="4 5"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {outerTraffic(ship).map((c, i) => (
          <i
            key={i}
            className={
              "cargo-contact" + (c.noria ? " noria" : c.rival ? " rival" : "")
            }
            style={place(c.pos)}
            aria-label={c.noria ? "Noria" : c.rival ? "Ibis" : t("Cargo civil")}
          />
        ))}
        {veil && <span className="mist-label">◌ {t("Brume ionisée")}</span>}
        <span className="cargo-label">
          ◆ {t("Ligne de fret")}
          {veil && ship.noriaInService && <b>● Noria</b>}
        </span>
        {contacts
          .filter(({ site }) =>
            [x(site.pos), y(site.pos)].every((c) => c >= 0 && c <= 100),
          )
          .map(({ site, index }) => (
            <button
              type="button"
              className={
                index === noriaIndex
                  ? "noria-pin"
                  : site.worm
                    ? "fold"
                    : site.to
                      ? "gateway"
                      : "local-pin"
              }
              key={index}
              style={place(site.pos)}
              aria-label={
                t("Changer de cap") + " · " + sectorText(site.name, t)
              }
              title={sectorText(site.name, t)}
              aria-pressed={index === ship.nav?.index}
              onFocus={() => setHover(index)}
              onBlur={() => setHover(undefined)}
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(undefined)}
              onClick={() => select(index)}
            >
              {site.to ? <Orbit size={17} /> : <Radio size={16} />}
            </button>
          ))}
        <button
          className="zoom-map"
          onClick={() => setZoom(!zoom)}
          aria-pressed={zoom}
        >
          ×10
        </button>
        <Navigation
          size={17}
          aria-label={t("Mon vaisseau")}
          style={{
            ...place(ship.pos),
            transform:
              "translate(-50%,-50%) rotate(" +
              (Math.atan2(ship.forward.x, ship.forward.z) - Math.PI / 4) +
              "rad)",
          }}
        />
      </div>
      <div className="chart-itinerary">
        <Navigation size={15} />
        <div>
          <strong>
            {focus
              ? sectorText(focus.site.name, t) +
                " · " +
                (V.Distance(ship.pos, focus.site.pos) / 1000).toFixed(1) +
                " km"
              : t("Mon vaisseau")}
          </strong>
          <span>
            {t(
              zoom
                ? "Vue du dessus · 500 m par carreau"
                : "Vue du dessus · 5 km par carreau",
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

export function Atlas({
  dropExpress,
  flyExpress,
  driveKey,
  ship: s,
  bank: b,
  select,
  close,
  group,
  spread,
  plotRoute,
  sync,
  order,
  mira,
  tessa,
}: Props & {
  dropExpress: () => void;
  flyExpress: (g: Goal) => void;
  driveKey: string;
  plotRoute: (index: number, destination: System) => void;
  sync: () => void;
  spread: (value: Spacing) => void;
  group: (count: number, layout: Layout) => void;
  order: (order: Order) => void;
  mira: () => void;
  tessa: () => void;
}) {
  const t = useText();
  const n = network(b),
    here = s.nav?.system ?? "khepri",
    star = stars[here],
    raid = s.courier?.escort;
  const [local, setLocal] = useState(false);
  const list = targets(
    s.nav ?? { system: here, index: 0, seed: n.seed },
    !!n.clue,
    n.passage,
  );
  if (here === "voile" && n.noria === "heard")
    list.push({ site: noria, index: noriaIndex });
  const tech = technology(b);
  const size = s.group?.members.length ?? 0,
    layout = s.group?.layout ?? "Auto";
  return (
    <div className="expedition atlas">
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={17} />
            {t("Retour au vol")}
          </button>
          <small>
            <Orbit size={18} />
            {t("Carte stellaire")}
          </small>
          <span>{b.credits} CR</span>
        </div>
        <div className="atlas-grid">
          <section className="chart-switch">
            {!raid && (
              <div role="group" aria-label={t("Carte stellaire")}>
                <button aria-pressed={!local} onClick={() => setLocal(false)}>
                  {t("Réseau")}
                </button>
                <button aria-pressed={local} onClick={() => setLocal(true)}>
                  {t("Radar local")}
                </button>
              </div>
            )}
            {local && !raid ? (
              <LocalChart
                ship={s}
                contacts={[
                  ...list,
                  {
                    site: b.scans?.includes(here)
                      ? signals[here]
                      : { ...signals[here], name: "Fréquence inconnue" },
                    index: surveyIndex,
                  },
                ]}
                select={select}
              />
            ) : (
              <StarChart
                passage={n.passage}
                shortcut={s.nav?.shortcut}
                here={here}
                destination={s.nav?.destination}
                locked={!!raid}
                plotRoute={plotRoute}
              />
            )}
          </section>
          <div className="atlas-local">
            <small style={{ color: star.color }}>{t(star.landscape)}</small>
            <h1>{t(star.name)}</h1>
            <p>{t(star.info)}</p>
            {!raid && (
              <ExpressRoute ship={s} fly={flyExpress} drop={dropExpress} />
            )}
            {!raid && (
              <p>
                <kbd>{driveKey}</kbd> {t("Moteur de voyage")} ·{" "}
                {t(
                  "Voyage guidé au-delà de 3 km · Charge de 10 s puis cap fixe.",
                )}
              </p>
            )}
            {!raid && hiddenGate(here) && !n.passage && (
              <p style={{ color: "#efbdff" }}>
                {t(
                  !b.scans?.includes(here)
                    ? "Parasites gravitationnels · Analyse la fréquence locale."
                    : here === "voile"
                      ? "Vers le Prisme, suis la flèche violette. Les barres se remplissent à l’approche."
                      : "Vers le port de l’Aube, suis la flèche violette. Les barres se remplissent à l’approche.",
                )}
              </p>
            )}
            {!raid &&
              list.map(({ site: p, index: i }) => (
                <button
                  className="waypoint"
                  key={p.name}
                  onClick={() => select(i)}
                  aria-pressed={i === s.nav?.index}
                >
                  {p.to ? <Route size={16} /> : <Radio size={16} />}{" "}
                  {sectorText(p.name, t)}
                  <span>
                    {V.Distance(s.pos, p.pos) > 1000
                      ? (V.Distance(s.pos, p.pos) / 1000).toFixed(1) + " km"
                      : Math.round(V.Distance(s.pos, p.pos)) + " m"}
                  </span>
                  <Navigation size={15} />
                </button>
              ))}
            {!raid && (
              <button
                className="waypoint survey"
                onClick={() => select(surveyIndex)}
                aria-pressed={s.nav?.index === surveyIndex}
              >
                <Radio size={16} />{" "}
                {b.scans?.includes(here)
                  ? t(signals[here].name) + " ✓"
                  : t("Fréquence inconnue")}{" "}
                <span>
                  {Math.round(V.Distance(s.pos, signals[here].pos))} m
                </span>
              </button>
            )}
            {!raid &&
              here === "lyr" &&
              b.scans?.includes("lyr") &&
              b.scans.length >= 2 &&
              !b.ships?.includes("astre") && (
                <button
                  className="waypoint survey"
                  onClick={() => select(secretIndex)}
                >
                  {t(secret(n.seed).name)}
                  <span>{t("Signal déchiffré")}</span>
                </button>
              )}
            {here === "khepri" && !s.haul && !raid && (
              <button className="waypoint" onClick={() => select(-1)}>
                {t("Liaison Khepri – Nacre")}{" "}
                <span>
                  {s.freight?.detour
                    ? t("Détour")
                    : cargo(s)
                      ? t("Reprendre le fret")
                      : t("Marché local")}
                </span>
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
        <div className="atlas-info">
          <div>
            <small>
              {t("Trafic ·") + " "}
              {t(war(n))}
            </small>
            <p>
              Khepri · {market(b, "khepri").stock}
              {" " + t("cellules　/　Oris ·") + " "}
              {n.ore} {t("minerais") + " "}
              {n.supply ? "" : t("· Pénurie de cellules")}　/　Nacre ·{" "}
              {market(b, "nacre").stock}
              {" " + t("alliages")}
            </p>
            <p>
              {t("Veilleurs") + " "}
              {n.watch}
              {" " + t("· Déliés") + " "}
              {n.rebels}
              {"　" + t("/　Minerai vers Nacre ·")} {price(n)} CR
            </p>
            {n.accord && (
              <p>
                {t("Accord d’Oris")} · {t(houses[n.accord.side][0])}
              </p>
            )}
            {restricted(n) && (
              <p>
                {n.convoy?.secured
                  ? t("Tessa à l’abri · 120 CR à l’arrivée")
                  : n.rebels >= 2
                    ? t("Sauf-conduit actif · Tessa peut passer")
                    : t(
                        "Patrouille à Oris · Livre les secours du Voile à Umbra",
                      )}
              </p>
            )}
            <details>
              <summary>{t("Technologies et alliances · rang 2")}</summary>
              <p>
                {t("Ligue") + " "}
                {market(b, "khepri").trust}
                {" " + t("· Bouclier +1/s")} {tech.shield ? "✓" : ""}
                {"　" + t("/　Forges") + " "}
                {market(b, "nacre").trust}
                {" " + t("· Refroidissement +20 %") + " "}
                {tech.coolant ? "✓" : ""}
              </p>
              <p>
                {t("Veilleurs · Scanner 180 m") + " "}
                {tech.scanner ? "✓" : ""}
                {"　" + t("/　Déliés · Brouilleur de Tessa") + " "}
                {tech.stealth ? "✓" : ""}
              </p>
              <p>
                {t(
                  "Les cellules et le minerai renforcent Oris. Trois points protègent la route. Les secours favorisent les Déliés et leur retirent le motif de saisir le fret de Tessa.",
                )}
              </p>
            </details>
            <p>
              {n.prototype
                ? t("Spectre disponible au hangar")
                : n.plans
                  ? t("Plans récupérés · Rejoins la station Khepri")
                  : n.clue
                    ? t("Signal déchiffré · Épave repérée à Oris")
                    : t("Signal inconnu · Examine la balise du Voile")}
            </p>
          </div>
          <div className="atlas-controls">
            <small>
              {t("Escouade ·")}{" "}
              {size
                ? size + " " + t(size > 1 ? "ailiers" : "ailier")
                : t("Vol solo")}
            </small>
            <div>
              {[0, 1, 2, 3].map((i) => (
                <button
                  key={i}
                  aria-pressed={size === i}
                  onClick={() => group(i, layout)}
                >
                  {i ? i : "Solo"}
                </button>
              ))}
              {!!size && (
                <button aria-pressed={!!s.group?.sync} onClick={sync}>
                  {t("Lier ·") + " "}
                  {cruiseLimit(s.group!)} m/s
                </button>
              )}
            </div>
            {!!size && (
              <>
                <div>
                  {layouts.map((l) => (
                    <button
                      key={l}
                      aria-pressed={layout === l}
                      onClick={() => group(size, l)}
                    >
                      {t(l)}
                    </button>
                  ))}
                </div>
                {!raid && (
                  <div
                    role="group"
                    aria-label={t("Espacement des ailiers")}
                    className="atlas-spacing"
                  >
                    <span>{t("Écart")}</span>
                    {spacings.map((spacing) => (
                      <button
                        key={spacing}
                        aria-pressed={
                          (s.group?.spacing ?? "Standard") === spacing
                        }
                        onClick={() => spread(spacing)}
                      >
                        {t(spacing)}
                      </button>
                    ))}
                  </div>
                )}
                <small>
                  {wingTypes
                    .slice(0, size)
                    .map((w) => w.name)
                    .join(" · ")}
                </small>
                <div>
                  {orders.map((o) => (
                    <button
                      key={o}
                      aria-pressed={(raid?.order ?? s.group?.order) === o}
                      onClick={() => order(o)}
                    >
                      {t(o)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="atlas-jobs">
          {s.courier && (
            <button disabled={!!raid} onClick={mira}>
              Mira · {ports[ports[s.courier.from].to].short} · {eta(s.courier)}{" "}
              s ·{" "}
              {raid
                ? t("Escorte")
                : s.courier.paused
                  ? t("Reprendre")
                  : t("Suspendre")}
            </button>
          )}
          {n.convoy && (
            <button onClick={tessa}>
              Tessa · Nacre · {n.convoy.remaining} s ·{" "}
              {n.convoy.intercepted ? t("Saisie prévue") : n.convoy.fee + " CR"}{" "}
              · {n.convoy.paused ? t("Reprendre") : t("Suspendre")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
export function Navigator({
  echo,
  ship: s,
  bank: b,
  select,
  close,
  panel,
  squad,
  receipt,
  decision,
  interactPact,
  silence,
  quietKey,
  avoidCustoms,
  dock,
  assist,
  signal,
  answer,
  noriaAction,
  guide,
  cruise,
  turn,
  bypass,
  bypassKey,
  act,
  toggle,
  run,
  tab,
  atlasKey,
}: Props & {
  echo?: PassageSignal;
  panel?: DockPanel;
  squad: React.ReactNode;
  receipt: string;
  decision?: string;
  interactPact: () => void;
  dock: string;
  assist: string;
  signal: string;
  answer: () => void;
  noriaAction: () => void;
  guide: boolean;
  cruise: boolean;
  turn?: number;
  bypass?: Bypass;
  bypassKey: string;
  act: (job?: Job) => void;
  toggle: () => void;
  silence: () => void;
  quietKey: string;
  avoidCustoms: () => void;
  run: boolean;
  tab: string;
  atlasKey: string;
}) {
  const t = useText();
  const nav = s.nav!,
    st = stars[nav.system],
    p = objective(nav),
    n = network(b),
    ready = p.to ? s.distance <= p.radius : s.dockable;
  const shipment = panel && noriaFreight(s, b);
  const greeting =
    nav.system === "voile" &&
    s.noriaGreetingAt !== undefined &&
    s.time - s.noriaGreetingAt < 7 &&
    !alertKind(s) &&
    !arrivalBanner(s);
  const helping = nav.index === noriaIndex;
  const linking = helping && nav.linkStarted !== undefined;
  const light = isOutpost(p) ? approachLight(s) : undefined;
  const cutter = inspection(s);
  const waypoint = bypass?.points[bypass.index];
  const dial = decision ? rescueDial(s, b) : undefined;
  const effect = nearbySignal(s);
  const loss =
    nav.system === "voile" && !effect
      ? Math.round(100 * rechargeLoss(s.pos))
      : 0;
  const range = radioRange(s, n),
    job = n.convoy;
  const choices = panel
      ? []
      : options(s, b).filter((o) => !run || o.job !== "hunt"),
    gate = !!p.to;
  const prompt = dial
    ? t("Trois signaux · Vise la bande claire")
    : p.action === "signal"
      ? b.scans?.includes(nav.system)
        ? t(discoveries[nav.system].story)
        : ready
          ? t("Signal stable · Analyse disponible")
          : t("Signal instable · Approche pour analyser")
      : p.action === "hunt"
        ? b.sentinel
          ? t("La Couronne est libre")
          : cargo(s)
            ? t("Vide ta soute pour entrer")
            : run
              ? t("Termine l’expédition en cours")
              : t("Zénith · Chasseur de la Couronne · Retour à Solis")
        : p.action === "secret"
          ? t("Archive des glaces · EX-08")
          : p.action === "rift"
            ? cargo(s)
              ? t("Vide ta soute pour entrer")
              : run
                ? t("Reprendre l’expédition en cours")
                : s.specs.name +
                  " · " +
                  (b.equipped
                    ? t(skills[b.equipped].name)
                    : t("Sans compétence")) +
                  " " +
                  t("· Retour ici · Assurance") +
                  " " +
                  insurance(b) +
                  " %"
            : p.action === "mine" && n.watch < 0
              ? t("Minerai bloqué · Livre des cellules de Khepri")
              : p.action === "mine"
                ? t("Veilleurs +") +
                  n.watch +
                  " · " +
                  n.ore +
                  " " +
                  t("minerais ·") +
                  " " +
                  (n.refinery
                    ? t("Extracteur actif")
                    : n.watch >= 2
                      ? t("Extracteur · 160 CR")
                      : t("Licence à +2"))
                : p.action === "refuge"
                  ? t("Déliés") +
                    " " +
                    n.rebels +
                    " " +
                    t("· Secours au Voile · Sauf-conduit à +2")
                  : p.action === "scan"
                    ? n.clue
                      ? t("Signal localisé à Oris")
                      : t("Transmission chiffrée")
                    : p.action === "wreck" && n.plans
                      ? t("Plans à rapporter à Khepri")
                      : "";
  return (
    <>
      <div className="objective voyager" style={{ borderColor: st.color }}>
        <small style={{ color: st.color }}>
          {t(st.name)}
          {"　/　"}
          {!helping && nav.destination
            ? t("Cap sur") + " " + t(stars[nav.destination].name)
            : t(st.landscape)}
        </small>
        <strong>{sectorText(p.name, t)}</strong>
        <span data-approach={light}>
          {waypoint && bypass ? (
            <b className="via">
              {t("Détour")} {bypass.index + 1}/{bypass.points.length} ·{" "}
              {Math.round(V.Distance(s.pos, waypoint))} m
            </b>
          ) : turn !== undefined && !ready && light !== "brake" ? (
            <TurnIndicator degrees={turn} />
          ) : gate ? (
            t("Traverse le centre ou active à 90 m")
          ) : ready ? (
            t("À portée")
          ) : light === "brake" && guide ? (
            t("Freinage…")
          ) : light === "brake" || s.distance < s.reach ? (
            t("Freine sous 35 m/s")
          ) : (
            t("Approche à") + " " + s.reach + " " + t("m · Vitesse < 35 m/s")
          )}
        </span>
        {echo && <EchoCompass signal={echo} />}
        {prompt && <p>{prompt}</p>}
        {loss > 0 && (
          <p className="mist-loss">
            {t("Brume · Recharge bouclier")} −{loss}%
          </p>
        )}
        {n.noria === "heard" && (helping || radioOffer(s)) && (
          <button className="distress noria-call" onClick={noriaAction}>
            <kbd>{signal}</kbd>
            <span>
              {helping ? t("Reprendre le cap") : t(noria.name)}
              <small>
                {helping
                  ? sectorText(
                      objective({ ...nav, index: nav.resumeIndex ?? 4 }).name,
                      t,
                    )
                  : t("Moteurs en panne") + " · +" + rescueFee + " CR"}
              </small>
            </span>
          </button>
        )}
        {greeting && !panel && (
          <p role="status" className="noria-radio">
            <b>
              <Radio size={14} /> Noria
            </b>
            {t(
              "Merci pour le dépannage. On a du fret pour toi aux deux quais.",
            )}
          </p>
        )}
        {effect && (
          <p style={{ color: "#ffdc8c" }}>{t(resonanceEffects[effect])}</p>
        )}
        {nav.system === "oris" && hostilePatrol(n) && (
          <p>{t("Blocus · Patrouille des Déliés")}</p>
        )}
        {job?.secured && Number.isFinite(range) && (
          <p>{t("Tessa à l’abri · 120 CR à l’arrivée")}</p>
        )}
        {job &&
          Number.isFinite(range) &&
          !job.paused &&
          (job.cover === undefined
            ? canAnswer(s, n) && (
                <button className="distress" onClick={answer}>
                  <kbd>{signal}</kbd>
                  {threatened(b)
                    ? t("Tessa · Choisir la riposte")
                    : t("Tessa · Couvrir 8 s · +30 CR")}
                </button>
              )
            : job.cover < 8 && (
                <p style={{ color: range <= 155 ? "#79ffcb" : "#ffd283" }}>
                  Tessa · {Math.round(range)} m / 155 m · {job.cover}/8 s<br />
                  {job.remaining - 18 < 8 - job.cover
                    ? t("Fenêtre manquée")
                    : t("Reste près du cargo")}
                </p>
              ))}
        {panel && <DockLinks panel={panel} shipment={shipment} />}
        {ready &&
          choices.slice(decision ? 0 : 1).map((o) => (
            <button className="distress" key={o.job} onClick={() => act(o.job)}>
              {sectorText(o.label, t)}
            </button>
          ))}
      </div>
      <div className="manifest voyager">
        <div className="account">
          {b.credits} CR<span>{s.specs.name}</span>
        </div>
        <ExpressHUD ship={s} />
        {receipt && <div className="paid">{sectorText(receipt, t)}</div>}
        {s.haul?.kind === "sealed" ? (
          <div className={"customs-scan " + (s.customs ? "scanning" : "")}>
            <strong>
              {s.haul.trace >= 1
                ? t("Identifié · demi-prime")
                : cutter
                  ? t(
                      cutter.inside
                        ? s.speed > 72
                          ? "Scan en cours"
                          : "Signature masquée"
                        : "Patrouille",
                    )
                  : s.customs
                    ? t("Contrôle douanier")
                    : t("Fret clandestin × 6")}{" "}
              · {Math.floor(s.haul.trace * 100)} %
            </strong>
            <progress
              value={s.haul.trace}
              max={1}
              aria-label={t("Signature détectée")}
            />
            <span>
              {s.haul.trace >= 1
                ? t("Ligue −1 à la livraison")
                : cutter
                  ? cutter.inside
                    ? t("Reste à 72 m/s ou moins")
                    : cutter.ahead < 0
                      ? t("Patrouille dépassée")
                      : t("Zone de scan à") +
                        " " +
                        Math.ceil(cutter.distance - scanRadius) +
                        " m"
                  : s.haul.watch
                    ? t("Aucune patrouille")
                    : t("Sous 72 m/s pour éviter le scan")}
            </span>
            <button
              className="board-link"
              onClick={silence}
              aria-pressed={s.haul.quiet}
            >
              <kbd aria-hidden="true">{quietKey}</kbd>
              {s.haul.quiet
                ? t("Mode furtif · 62 m/s ✓")
                : t("Activer le mode furtif")}
            </button>
            {cutter && !bypass && canSkirt(s, cutter) && (
              <button className="board-link evade" onClick={avoidCustoms}>
                <kbd aria-hidden="true">{bypassKey}</kbd>
                {t("Éviter la patrouille")}
              </button>
            )}
            {cutter && bypass?.customs && (
              <span className="skirting">
                {t(cruise ? "Détour en cours" : "Détour en attente")}
              </span>
            )}
            {cutter &&
              !cutter.inside &&
              approaching(s, cutter) &&
              !s.haul.quiet &&
              !bypass?.customs && (
                <span className="inspection-tip">
                  {t("Ralentis à 72 m/s avant la zone")}
                </span>
              )}
          </div>
        ) : (
          cargo(s) > 0 && (
            <div className="skip">
              {s.haul
                ? t(destinationText(s)) +
                  (s.haul.kind === "delegation"
                    ? ""
                    : " · +" + s.haul.fee + " CR")
                : t("Fret →") + " " + ports[ports[s.freight!.from].to].short}
            </div>
          )
        )}
        <button className="board-link" onClick={close}>
          <kbd>{atlasKey}</kbd>
          {t("Carte stellaire")}
          <Orbit size={16} />
        </button>
        <button
          className="board-link"
          onClick={() => select(nextTarget(nav, b))}
        >
          <kbd>{tab}</kbd>
          {t("Changer de cap")}
          <ArrowRight size={16} />
        </button>
        {squad}
      </div>
      {helping && ready ? (
        <button
          className="freight-prompt ready noria-link"
          disabled={linking}
          onClick={() => act()}
        >
          {linking ? (
            <>
              {t("Transfert en cours")} · {Math.floor(100 * linkProgress(s))} %
              <progress
                aria-label={t("Transfert en cours")}
                value={linkProgress(s)}
              />
            </>
          ) : (
            <>
              <kbd>{dock}</kbd>
              {t("Transférer de l’énergie")} · {linkSeconds} s
            </>
          )}
        </button>
      ) : panel ? (
        <DockPrompt panel={panel} shortcut={dock} />
      ) : dial ? (
        <button
          className="rescue-sync freight-prompt ready"
          aria-label={t("Synchroniser")}
          aria-description={
            dock + " · " + dial.count + " " + t("capsules récupérées")
          }
          onClick={interactPact}
          data-hit={dial.hit && !dial.cooldown}
        >
          <span>
            <strong>
              {t("Capsules")} · {dial.count}/{capsuleCount}
            </strong>
            <kbd>{dock}</kbd>
          </span>
          <span className="pulse-rail">
            <i
              style={{
                left: 50 - 100 * dial.half + "%",
                width: 200 * dial.half + "%",
              }}
            />
            <b style={{ left: dial.phase * 100 + "%" }} />
          </span>
          {dial.cooldown
            ? dial.retry
              ? t("Raté · Zone élargie")
              : t("Capsule récupérée")
            : dial.hit
              ? t("Synchroniser maintenant")
              : t("Vise la bande claire")}
        </button>
      ) : ready ? (
        <button
          className="freight-prompt ready"
          onClick={() =>
            decision
              ? interactPact()
              : gate || choices.length
                ? act(choices[0]?.job)
                : close()
          }
        >
          <kbd>{decision || gate || choices.length ? dock : atlasKey}</kbd>
          {decision
            ? t(decision)
            : gate
              ? t("Traverser vers") + " " + t(stars[p.to!].name)
              : choices[0]?.job === "rift" && run
                ? t("Reprendre l’expédition")
                : sectorText(choices[0]?.label ?? "Choisir une destination", t)}
        </button>
      ) : (
        <button
          className={
            "freight-prompt cruise" + (waypoint && !cruise ? " via" : "")
          }
          onClick={toggle}
          aria-pressed={cruise}
          disabled={!cruise && (guide || (s.waitingForBypass && !waypoint))}
        >
          {cruise ? (
            t("Reprendre les commandes")
          ) : guide ? (
            t("Guidage actif")
          ) : waypoint ? (
            <>
              <Route size={16} />
              {t("Contourner")} <kbd>{bypassKey}</kbd>
            </>
          ) : s.waitingForBypass ? (
            t(bypass ? "Passage bloqué · Pilotage manuel" : "Freinage…")
          ) : (
            <>
              {t("Activer le guidage") + " "}
              <kbd>{assist}</kbd>
            </>
          )}
          <ChevronsRight size={14} />
        </button>
      )}
    </>
  );
}
