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
import type { CSSProperties } from "react";
import {
  stars,
  nextTarget,
  resonanceEffects,
  nearbySignal,
  signals,
  surveyIndex,
  secretIndex,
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
  radioRange,
  objective,
  cargo,
  type System,
  type Job,
} from "../flight/atlas";
import {
  cruiseLimit,
  wingStatus,
  wingTypes,
  layouts,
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
  khepri: [50, 25],
  oris: [84, 25],
  lyr: [16, 25],
  voile: [84, 74],
  umbra: [50, 74],
  solis: [16, 74],
};
export function Atlas({
  ship: s,
  bank: b,
  select,
  close,
  group,
  sync,
  order,
  mira,
  tessa,
}: Props & {
  sync: () => void;
  group: (count: number, layout: Layout) => void;
  order: (order: Order) => void;
  mira: () => void;
  tessa: () => void;
}) {
  const n = network(b),
    here = s.nav?.system ?? "khepri",
    star = stars[here],
    raid = s.courier?.escort;
  const list = targets(
    s.nav ?? { system: here, index: 0, seed: n.seed },
    !!n.clue,
  );
  const tech = technology(b);
  const size = s.group?.members.length ?? 0,
    layout = s.group?.layout ?? "Auto";
  return (
    <div lang="fr" className="expedition atlas">
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={17} />
            Retour au vol
          </button>
          <small>
            <Orbit size={18} />
            Carte stellaire
          </small>
          <span>{b.credits} CR</span>
        </div>
        <div className="atlas-grid">
          <div className="star-chart">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M16 74 V25 H84 V74" stroke="#75dcfb" />
              <path
                d="M16 74 C16 104 84 104 84 74 M50 74 V25 M50 74 H84"
                stroke="#d88aff"
                strokeDasharray="2 2"
              />
            </svg>
            {(Object.keys(stars) as System[]).map((id) => {
              const [x, y] = position[id],
                st = stars[id],
                i = list.findIndex((l) => l.to === id);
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
                  aria-current={id === here ? "location" : undefined}
                  disabled={i < 0 || !!raid}
                  onClick={() => select(i)}
                >
                  <i />
                  <strong>{st.name}</strong>
                  <span>
                    {id === here ? "Position actuelle" : st.landscape}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="atlas-local">
            <small style={{ color: star.color }}>{star.landscape}</small>
            <h1>{star.name}</h1>
            <p>
              {raid
                ? "Escorte en cours · Termine ou quitte l’escorte avant de changer de cap."
                : star.info}
            </p>
            {!raid &&
              list.map((p, i) => (
                <button
                  className="waypoint"
                  key={p.name}
                  onClick={() => select(i)}
                  aria-pressed={i === s.nav?.index}
                >
                  {p.to ? <Route size={16} /> : <Radio size={16} />} {p.name}
                  <span>{Math.round(V.Distance(s.pos, p.pos))} m</span>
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
                  ? signals[here].name + " ✓"
                  : "Fréquence inconnue"}{" "}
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
                  {secret(n.seed).name}
                  <span>Signal déchiffré</span>
                </button>
              )}
            {here === "khepri" && !s.haul && !raid && (
              <button className="waypoint" onClick={() => select(-1)}>
                Liaison Khepri – Nacre{" "}
                <span>
                  {s.freight?.detour
                    ? "Détour"
                    : cargo(s)
                      ? "Reprendre le fret"
                      : "Marché local"}
                </span>
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
        <div className="atlas-info">
          <div>
            <small>Trafic · {war(n)}</small>
            <p>
              Khepri · {market(b, "khepri").stock} cellules　/　Oris · {n.ore}{" "}
              minerais {n.supply ? "" : "· Pénurie de cellules"}　/　Nacre ·{" "}
              {market(b, "nacre").stock} alliages
            </p>
            <p>
              Veilleurs {n.watch} · Déliés {n.rebels}　/　Minerai vers Nacre ·{" "}
              {price(n)} CR
            </p>
            {restricted(n) && (
              <p>
                {n.rebels >= 2
                  ? "Sauf-conduit actif · Tessa peut passer"
                  : "Patrouille à Oris · Livre les secours du Voile à Umbra"}
              </p>
            )}
            <details>
              <summary>Technologies et alliances · rang 2</summary>
              <p>
                Ligue {market(b, "khepri").trust} · Bouclier +1/s{" "}
                {tech.shield ? "✓" : ""}　/　Forges {market(b, "nacre").trust} ·
                Refroidissement +20 % {tech.coolant ? "✓" : ""}
              </p>
              <p>
                Veilleurs · Scanner 180 m {tech.scanner ? "✓" : ""}　/　Déliés ·
                Brouilleur de Tessa {tech.stealth ? "✓" : ""}
              </p>
              <p>
                Les cellules et le minerai renforcent Oris. Trois points
                protègent la route. Les secours favorisent les Déliés et leur
                retirent le motif de saisir le fret de Tessa.
              </p>
            </details>
            <p>
              {n.prototype
                ? "Spectre disponible au hangar"
                : n.plans
                  ? "Plans récupérés · Rejoins la station Khepri"
                  : n.clue
                    ? "Signal déchiffré · Épave repérée à Oris"
                    : "Signal inconnu · Examine la balise du Voile"}
            </p>
          </div>
          <div className="atlas-controls">
            <small>
              Escouade ·{" "}
              {size ? size + " ailier" + (size > 1 ? "s" : "") : "Vol solo"}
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
                      {l}
                    </button>
                  ))}
                </div>
                <div>
                  <button aria-pressed={!!s.group?.sync} onClick={sync}>
                    Lier · {cruiseLimit(s.group!)} m/s
                  </button>
                </div>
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
                      {o}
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
              {raid ? "Escorte" : s.courier.paused ? "Reprendre" : "Suspendre"}
            </button>
          )}
          {n.convoy && (
            <button onClick={tessa}>
              Tessa · Nacre · {n.convoy.remaining} s ·{" "}
              {n.convoy.intercepted ? "Saisie prévue" : n.convoy.fee + " CR"} ·{" "}
              {n.convoy.paused ? "Reprendre" : "Suspendre"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
export function Navigator({
  ship: s,
  bank: b,
  select,
  close,
  receipt,
  decision,
  interactPact,
  silence,
  dock,
  assist,
  signal,
  answer,
  guide,
  cruise,
  act,
  toggle,
  run,
  tab,
  atlasKey,
}: Props & {
  receipt: string;
  decision?: string;
  interactPact: () => void;
  dock: string;
  assist: string;
  signal: string;
  answer: () => void;
  guide: boolean;
  cruise: boolean;
  act: (job?: Job) => void;
  toggle: () => void;
  silence: () => void;
  run: boolean;
  tab: string;
  atlasKey: string;
}) {
  const nav = s.nav!,
    st = stars[nav.system],
    p = objective(nav),
    n = network(b),
    ready = p.to ? s.distance <= p.radius : s.dockable;
  const dial = rescueDial(s, b);
  const effect = nearbySignal(s);
  const range = radioRange(s, n),
    job = n.convoy;
  const choices = options(s, b).filter((o) => !run || o.job !== "hunt"),
    gate = !!p.to;
  const arrival = nav.arrival !== undefined && s.time - nav.arrival < 2.6;
  const prompt = dial
    ? "Trois signaux · Vise la bande claire"
    : p.action === "signal"
      ? b.scans?.includes(nav.system)
        ? discoveries[nav.system].story
        : ready
          ? "Signal stable · Analyse disponible"
          : "Signal instable · Approche pour analyser"
      : p.action === "hunt"
        ? b.sentinel
          ? "La Couronne est libre"
          : cargo(s)
            ? "Vide ta soute pour entrer"
            : run
              ? "Termine l’expédition en cours"
              : "Zénith · Chasseur de la Couronne · Retour à Solis"
        : p.action === "secret"
          ? "Archive des glaces · EX-08"
          : p.action === "rift"
            ? cargo(s)
              ? "Vide ta soute pour entrer"
              : run
                ? "Reprendre l’expédition en cours"
                : s.specs.name +
                  " · " +
                  (b.equipped ? skills[b.equipped].name : "Sans compétence") +
                  " · Retour ici · Assurance " +
                  insurance(b) +
                  " %"
            : p.action === "mine" && n.watch < 0
              ? "Quai fermé · Livre des cellules de Khepri"
              : p.action === "mine"
                ? "Veilleurs +" +
                  n.watch +
                  " · " +
                  n.ore +
                  " minerais · " +
                  (n.refinery
                    ? "Extracteur actif"
                    : n.watch >= 2
                      ? "Extracteur · 160 CR"
                      : "Licence à +2")
                : p.action === "refuge"
                  ? "Déliés " +
                    n.rebels +
                    " · Secours au Voile · Sauf-conduit à +2"
                  : p.action === "scan"
                    ? n.clue
                      ? "Signal localisé à Oris"
                      : "Transmission chiffrée"
                    : p.action === "wreck" && n.plans
                      ? "Plans à rapporter à Khepri"
                      : "";
  return (
    <>
      {arrival && (
        <div
          className="jump-flash"
          style={{ "--star": st.color } as CSSProperties}
        >
          <strong>{st.name}</strong>
          <small>{st.landscape}</small>
        </div>
      )}
      <div className="objective voyager" style={{ borderColor: st.color }}>
        <small style={{ color: st.color }}>
          {st.name}　/　{st.landscape}
        </small>
        <strong>{p.name}</strong>
        <span>
          {gate
            ? "Traverse le centre ou active à 90 m"
            : ready
              ? "À portée"
              : s.distance < s.reach
                ? "Freine sous 35 m/s"
                : "Approche à " + s.reach + " m · Vitesse < 35 m/s"}
        </span>
        {prompt && <p>{prompt}</p>}
        {effect && (
          <p style={{ color: "#ffdc8c" }}>{resonanceEffects[effect]}</p>
        )}
        {nav.system === "oris" && restricted(n) && n.rebels < 2 && (
          <p>Blocus · Patrouille des Déliés</p>
        )}
        {job &&
          Number.isFinite(range) &&
          !job.paused &&
          (job.cover === undefined
            ? job.remaining >= 26 &&
              range <= 240 && (
                <button className="distress" onClick={answer}>
                  <kbd>{signal}</kbd>Tessa · Couvrir 8 s · +30 CR
                </button>
              )
            : job.cover < 8 && (
                <p style={{ color: range <= 155 ? "#79ffcb" : "#ffd283" }}>
                  Tessa · {Math.round(range)} m / 155 m · {job.cover}/8 s<br />
                  {job.remaining - 18 < 8 - job.cover
                    ? "Fenêtre manquée"
                    : "Reste près du cargo"}
                </p>
              ))}
        {ready &&
          choices.slice(decision ? 0 : 1).map((o) => (
            <button className="distress" key={o.job} onClick={() => act(o.job)}>
              {o.label}
            </button>
          ))}
      </div>
      <div className="manifest voyager">
        <div className="account">
          {b.credits} CR<span>{s.specs.name}</span>
        </div>
        {receipt && <div className="paid">{receipt}</div>}
        {s.haul?.kind === "sealed" ? (
          <div className={"customs-scan " + (s.customs ? "scanning" : "")}>
            <strong>
              {s.haul.trace >= 1
                ? "Identifié · demi-prime"
                : s.customs
                  ? "Contrôle douanier"
                  : "Fret clandestin × 6"}{" "}
              · {Math.floor(s.haul.trace * 100)} %
            </strong>
            <progress
              value={s.haul.trace}
              max={1}
              aria-label="Signature détectée"
            />
            <span>
              {s.haul.trace >= 1
                ? "Ligue −1 à la livraison"
                : "Sous 72 m/s pour éviter le scan"}
            </span>
            <button
              className="board-link"
              onClick={silence}
              aria-pressed={s.haul.quiet}
            >
              {s.haul.quiet
                ? "Mode furtif · 62 m/s ✓"
                : "Activer le mode furtif"}
            </button>
          </div>
        ) : (
          cargo(s) > 0 && (
            <div className="skip">
              {s.haul
                ? destinationText(s) + " · +" + s.haul.fee + " CR"
                : "Fret → " + ports[ports[s.freight!.from].to].short}
            </div>
          )
        )}
        <button className="board-link" onClick={close}>
          <kbd>{atlasKey}</kbd>Carte stellaire
          <Orbit size={16} />
        </button>
        <button
          className="board-link"
          onClick={() => select(nextTarget(nav, b))}
        >
          <kbd>{tab}</kbd>Changer de cap
          <ArrowRight size={16} />
        </button>
        {s.group && (
          <div className="skip">
            {s.group.members.length} en formation · {wingStatus(s)}
          </div>
        )}
      </div>
      {dial ? (
        <button
          className="rescue-sync freight-prompt ready"
          aria-label="Synchroniser"
          aria-description={dock + " · " + dial.count + " capsules récupérées"}
          onClick={interactPact}
          data-hit={dial.hit && !dial.cooldown}
        >
          <span>
            <strong>
              Capsules · {dial.count}/{capsuleCount}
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
              ? "Raté · Zone élargie"
              : "Capsule récupérée"
            : dial.hit
              ? "Synchroniser maintenant"
              : "Vise la bande claire"}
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
            ? decision
            : gate
              ? "Traverser vers " + stars[p.to!].name
              : choices[0]?.job === "rift" && run
                ? "Reprendre l’expédition"
                : (choices[0]?.label ?? "Choisir une destination")}
        </button>
      ) : (
        <button
          className="freight-prompt cruise"
          onClick={toggle}
          disabled={guide && !cruise}
        >
          {cruise ? (
            "Reprendre les commandes"
          ) : guide ? (
            "Guidage actif"
          ) : (
            <>
              Activer le guidage <kbd>{assist}</kbd>
            </>
          )}
          <ChevronsRight size={14} />
        </button>
      )}
    </>
  );
}
