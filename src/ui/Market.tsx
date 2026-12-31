import { busy, rescuePay } from "../flight/rescue";
import {
  echoes,
  nextEcho,
  finished,
  archivePay,
  archiveReward,
} from "../flight/echo";
import { bonus } from "../flight/escort";
import { fleet, hangar, type Craft } from "../flight/fleet";
import {
  canEscort,
  contract,
  eta,
  routePosition,
  duration,
} from "../flight/convoy";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Truck,
  Box,
  Coins,
  Handshake,
  Minus,
  Plus,
  Radio,
  Satellite,
  ShieldCheck,
  Warehouse,
  Zap,
} from "lucide-react";
import {
  discount,
  market,
  portIds,
  ports,
  quote,
  rank,
  units,
  payment,
  rates,
} from "../flight/freight";
import type { ShipState } from "../flight/model";
import type { Legacy } from "../flight/expedition";
import "./market.css";

function radioMessage(ship: ShipState, bank: Legacy) {
  const f = ship.freight!,
    survey = nextEcho(ship, bank);
  if (survey) {
    const located = survey === "cache";
    return {
      title: "Lio · Échos de l’Aurore",
      message: located
        ? `Cache localisée. Confie les archives à Lio (${archiveReward(bank)}) ou vends-les pour ${archivePay} CR.`
        : "Relève les signaux d’Ambre et d’Azur pour retrouver les archives de Lio. " +
          (bank.survey
            ? "Un relevé obtenu."
            : "Commence par la balise de ton choix."),
      action: f.echo
        ? "Quitter le détour"
        : located
          ? "Rejoindre la cache"
          : "Suivre les balises",
    };
  }
  if (finished(bank))
    return {
      title: "Archives récupérées",
      message:
        bank.survey === "rubis"
          ? "Lio a reçu les archives."
          : "Les archives ont été vendues.",
    };
  if (f.salvaged)
    return {
      title: "Aurore · Signal résolu",
      message: "Le transpondeur de l’épave s’est éteint.",
    };
  if (f.discovered)
    return {
      title: "Signal de détresse",
      message:
        "Un signal provient du champ d’astéroïdes. Le fret reste à bord pendant le détour.",
      action: f.detour ? "Reprendre la route" : "Suivre le signal",
    };
  return {
    title: "Veille radio",
    message:
      "Les capteurs écoutent les fréquences de secours. Tu peux quitter le couloir à tout moment.",
  };
}
function Course({ ship, bank }: { ship: ShipState; bank: Legacy }) {
  const f = ship.freight!,
    reverse = f.from === "nacre";
  const progress = Math.max(
    0,
    Math.min(1, (ship.pos.z - ports.khepri.pos.z) / 1964),
  );
  const plot = (z: number) => 88 + (reverse ? 1 - z : z) * 624;
  const x = plot(progress);
  const marker = (z: number) => plot((z - ports.khepri.pos.z) / 1964);
  const cacheX = marker(echoes.cache.pos.z);
  const survey = nextEcho(ship, bank);
  const y = 104 + Math.max(-30, Math.min(24, ship.pos.x * 0.06));
  const other = ship.courier
    ? (routePosition(ship.courier).z - ports.khepri.pos.z) / 1964
    : 0;
  return (
    <svg
      className="course"
      viewBox="0 0 800 144"
      aria-label="Position sur la liaison"
      role="img"
    >
      <defs>
        <radialGradient id="sunset" cx=".23" cy=".2" r=".81">
          <stop stopColor="#ffe9ba" />
          <stop offset=".38" stopColor="#ff9d59" />
          <stop offset=".68" stopColor="#a3473a" />
          <stop offset=".84" stopColor="#432936" />
          <stop offset="1" stopColor="#130f22" />
        </radialGradient>
        <radialGradient id="ocean" cx=".85" cy=".2" r=".85">
          <stop stopColor="#caffff" />
          <stop offset=".3" stopColor="#54d8ff" />
          <stop offset=".74" stopColor="#245092" />
          <stop offset="1" stopColor="#08152c" />
        </radialGradient>
        <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" fill="none" stroke="#92caff" opacity=".14" />
        </pattern>
      </defs>
      <rect width="800" height="144" fill="url(#grid)" />
      {Array.from({ length: 64 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 139) % 800}
          cy={(i * i * 23) % 143}
          r={i % 3 === 0 ? 1 : 0.6}
          fill="#b9edff"
          opacity=".45"
        />
      ))}
      <path
        d="M88 104H712"
        stroke="#6bdeed"
        strokeDasharray="5 6"
        opacity=".65"
      />
      <path d={"M88 104L" + x + " " + y} stroke="#8affdd" strokeWidth="2" />
      {[0, 1].map((i) => {
        const ice = Boolean(i) === reverse;
        return (
          <g
            transform={"translate(" + (88 + 624 * i) + " 76) rotate(-21)"}
            key={i}
          >
            <circle
              r="54"
              stroke="#c0ebff"
              opacity=".32"
              strokeDasharray="22 6"
              fill="none"
            />
            <circle
              r="36"
              fill={ice ? "url(#ocean)" : "url(#sunset)"}
              stroke={ice ? "#82edff" : "#ffb981"}
            />
            <path
              d="M-36 0C-91 8 -49 21 3 19S91 7 36 0"
              fill="none"
              stroke={ice ? "#b0e8ff" : "#ffc884"}
              strokeWidth={ice ? 1 : 4}
              opacity=".82"
            />
          </g>
        );
      })}
      {survey && f.echo && (
        <g>
          {(["ambre", "azur"] as const).map((id) => {
            const site = echoes[id],
              cx = marker(site.pos.z);
            const read = bank.survey === id || survey === "cache";
            return (
              <g key={id} stroke={site.color}>
                {read && (
                  <path
                    d={`M${cx} 85L${cacheX} 59`}
                    strokeDasharray="4 3"
                    fill="none"
                  />
                )}
                <circle
                  cx={cx}
                  cy={85}
                  r="6"
                  fill={read ? site.color : "#071023"}
                  strokeWidth="2"
                />
                {f.echo === id && <circle cx={cx} cy={85} r="11" fill="none" />}
              </g>
            );
          })}
          {survey === "cache" && (
            <path
              transform={`translate(${cacheX} 59)`}
              d="M0 -8L8 0 0 8 -8 0Z"
              fill="#e1aeff"
            />
          )}
        </g>
      )}
      {ship.courier && (
        <g
          transform={
            "translate(" + (88 + (reverse ? 1 - other : other) * 624) + " 126)"
          }
        >
          <rect x="-12" y="-7" width="24" height="14" fill="#72f8c6" />
          <path d="M-5 -7V7 M5 -7V7" stroke="#092639" strokeWidth="3" />
        </g>
      )}
      <g transform={"translate(" + x + " " + y + ")"}>
        <circle r="16" stroke="#91fff2" fill="#01304e" />
        <path d="M11 0L-8 -8L-4 0L-8 8Z" fill="#b7ffea" />
      </g>
    </svg>
  );
}
type Props = {
  ship: ShipState;
  bank: Legacy;
  close: () => void;
  act: () => void;
  buy: (n: number) => void;
  signal: () => void;
  order: () => void;
  escort: () => void;
  cancel: () => void;
  board: (craft: Craft) => void;
};
export function Market({
  ship,
  bank,
  close,
  act,
  buy,
  signal,
  order,
  escort,
  cancel,
  board,
}: Props) {
  const f = ship.freight!,
    origin = ports[f.from],
    dest = ports[origin.to];
  const { max, buy: cost, sell, margin, stock } = quote(ship, bank);
  const [requested, set] = useState<number>();
  const n = Math.max(1, Math.min(requested ?? max, max));
  const job = ship.courier;
  const assignment = job ?? contract(ship, bank);
  const a = ports[assignment.from];
  const pointsLeft = 10 - market(bank, origin.to).trust;
  const count = units(f),
    ready = ship.dockable && !f.detour;
  const cash = payment(f);
  const radio = radioMessage(ship, bank);
  const trade = f.phase === "trade";
  return (
    <div lang="fr" className="expedition board">
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={17} />
            Retour au vol
          </button>
          {ready && f.phase === "offer" ? (
            <div
              className="dock-fleet"
              role="group"
              aria-label="Changer de vaisseau dans ce secteur"
            >
              {hangar(bank).map((id) => (
                <button
                  key={id}
                  aria-pressed={id === ship.craft}
                  aria-label={fleet[id].name + " · Soute " + fleet[id].hold}
                  title={
                    fleet[id].role +
                    " · " +
                    fleet[id].speed +
                    " m/s · Soute " +
                    fleet[id].hold
                  }
                  onClick={() => board(id)}
                >
                  {fleet[id].name} <Box size={14} /> {fleet[id].hold}
                </button>
              ))}
            </div>
          ) : (
            <span className="board-manifest">
              <Box size={17} /> {ship.specs.name} · Soute {count}/
              {ship.specs.hold}
            </span>
          )}
          <small>
            <Coins size={18} />
            {bank.credits} CR
          </small>
        </div>
        <div className="board-head">
          <h1>Marché orbital</h1>
          <small>
            <Satellite size={16} />{" "}
            {ready
              ? "À quai · " + ship.target.name
              : "En vol · " + Math.round(ship.distance) + " m"}
          </small>
        </div>
        <div className="route-map">
          <Course ship={ship} bank={bank} />
          {f.echo ? (
            <div className="route-label survey-map">
              <small>
                Triangulation ·{" "}
                {bank.survey === "localisée" ? 2 : bank.survey ? 1 : 0}/2
              </small>
              <strong>{ship.target.name}</strong>
            </div>
          ) : (
            <div className="route-label">
              <small>
                {origin.short} <ArrowRight size={17} /> {dest.short}
              </small>
              <strong>{origin.cargo}</strong>
              <span>
                1 964 m　/　{Math.round(1964 / ship.specs.speed)} s à vitesse de
                croisière
              </span>
            </div>
          )}
        </div>
        <div className="deals">
          {job?.escort ? (
            <>
              <div className="deal contract">
                <small>
                  <ShieldCheck size={18} /> Mission · Escorte
                </small>
                <h2>Mira · {job.escort.integrity} % de coque</h2>
                <p>
                  {busy(job.escort)
                    ? "Iris récupère la pilote. Couvre Mira seul pendant le transfert."
                    : job.escort.rescue?.phase === "à bord"
                      ? "Pilote à bord. La prime de Sol est incluse si Mira arrive."
                      : job.escort.rescue?.phase === "appel"
                        ? "Sol signale une capsule. En vol, envoie Iris la secourir ou garde ton escorte."
                        : "Protège le cargo jusqu’à destination. Les pirates visent Mira."}
                </p>
                <div className="amount">
                  <span>
                    {job.mandate ? "Arbitrage à quai" : "Prime totale"}
                  </span>
                  {!job.mandate && (
                    <strong>
                      +
                      {job.fee +
                        bonus +
                        (job.escort.rescue?.phase === "à bord"
                          ? rescuePay
                          : 0)}{" "}
                      CR
                    </strong>
                  )}
                </div>
                <button className="engage" onClick={close}>
                  Reprendre l’escorte
                </button>
              </div>
              <div className="deal spot">
                <small>Retour au commerce</small>
                {job.mandate ? (
                  <>
                    <h2>Contrat de protection</h2>
                    <p>
                      Le paiement dépend de ta décision au quai. Pour renoncer,
                      ouvre le journal en vol. Ton employeur perdra un point de
                      confiance.
                    </p>
                  </>
                ) : (
                  <>
                    <h2>Laisser Mira finir seule</h2>
                    <p>
                      Le cargo poursuit sa livraison en voie sûre. Tu renonces
                      au bonus de {bonus} CR et à la réputation.
                      {(busy(job.escort) ||
                        job.escort.rescue?.phase === "à bord") &&
                        " Tu perds aussi la prime de Sol."}
                    </p>
                    <button className="engage" onClick={cancel}>
                      Quitter l’escorte · Garder {job.fee} CR à l’arrivée
                    </button>
                  </>
                )}
              </div>
            </>
          ) : f.phase === "offer" && !f.echo ? (
            <>
              <div className="deal contract">
                <small>
                  <Handshake size={18} />
                  Contrat · Sans avance
                </small>
                <h2>Fret de {origin.short}</h2>
                <p>
                  {origin.units} unités fournies au départ. Livraison aux{" "}
                  {origin.to === "nacre"
                    ? "Forges de Nacre"
                    : "quais de la Ligue"}
                  .
                </p>
                <div className="amount">
                  <span>Prime garantie</span>
                  <strong>+{origin.reward} CR</strong>
                </div>
                <div className="orderline">
                  <span>Réputation · {dest.short}</span>
                  <b>+{Math.min(2, pointsLeft)}</b>
                </div>
                <button className="engage" disabled={!ready} onClick={act}>
                  {ready ? "Accepter et charger" : "Rejoins le quai"}
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="deal spot">
                <small>
                  <Boxes size={18} />
                  Commerce libre · Stock {stock}
                </small>
                <div className="amount">
                  <h2>Ton propre lot</h2>
                  <strong>
                    Gain {margin >= 0 ? "+" : ""}
                    {n * margin} CR
                  </strong>
                </div>
                <div className="orderline">
                  <span>
                    Achat {cost} → Revente {sell} CR / unité
                  </span>
                  <span>
                    {dest.short} +{Math.min(1, pointsLeft)}
                  </span>
                </div>
                <div className="quantity">
                  <button
                    aria-label="Retirer une unité"
                    disabled={n <= 1}
                    onClick={() => set(n - 1)}
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={Math.max(1, max)}
                    aria-label="Quantité à acheter"
                    value={n}
                    disabled={max < 2}
                    onChange={(e) => set(+e.currentTarget.value)}
                  />
                  <button
                    aria-label="Ajouter une unité"
                    disabled={n >= max}
                    onClick={() => set(n + 1)}
                  >
                    <Plus size={16} />
                  </button>
                  <button disabled={!max} onClick={() => set(undefined)}>
                    Max · {max}
                  </button>
                </div>
                <div className="orderline">
                  <span>
                    {n} × {cost} CR
                  </span>
                  <span>
                    {max
                      ? "Vente garantie · " + n * sell + " CR"
                      : stock
                        ? "Il manque " + (cost - bank.credits) + " CR"
                        : "Stock épuisé"}
                  </span>
                </div>
                <button
                  className="engage"
                  disabled={!ready || !max}
                  onClick={() => buy(n)}
                >
                  {!ready
                    ? "Rejoins le quai"
                    : !max
                      ? "Achat indisponible"
                      : "Acheter " + n + " et partir · " + n * cost + " CR"}
                  <ArrowRight size={16} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="deal contract">
                <small>
                  <Warehouse size={18} />
                  {trade
                    ? "Lot personnel"
                    : count
                      ? "Contrat en cours"
                      : "Vol libre"}
                </small>
                <h2>{count ? origin.cargo + " × " + count : "Soute vide"}</h2>
                <p>
                  {trade
                    ? "Mise de " +
                      f.order.paid +
                      " CR. Bénéfice garanti de " +
                      (cash - f.order.paid) +
                      " CR."
                    : count
                      ? "Livraison garantie · Réputation " +
                        dest.short +
                        " +" +
                        Math.min(2, pointsLeft)
                      : "Accoste à destination pour charger un lot."}
                </p>
                <div className="amount">
                  <span>{dest.name}</span>
                  <strong>{cash ? "+" + cash + " CR" : "À vide"}</strong>
                </div>
                <button className="engage" onClick={ready ? act : close}>
                  {!ready
                    ? "Reprendre le vol"
                    : trade
                      ? "Vendre le lot"
                      : count
                        ? "Livrer la cargaison"
                        : "S’amarrer"}
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="deal spot">
                <small>
                  <Radio size={18} />
                  Capteurs
                </small>
                <h2>{radio.title}</h2>
                <p>{radio.message}</p>
                {radio.action && (
                  <button className="engage" onClick={signal}>
                    {radio.action}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        {!!bank.deliveries && (
          <div className="courier-row">
            <Truck size={23} />
            <div>
              <strong>Mira · Cormoran</strong>
              <span>
                {a.short} → {ports[a.to].short} · {assignment.units} unités
              </span>
            </div>
            <div className="courier-status">
              <strong>
                {job ? (job.paused ? "En attente" : "En route") : "À quai"} ·{" "}
                {job ? eta(job) : duration} s
              </strong>
              {job ? (
                <progress
                  aria-label="Progression du cargo"
                  value={job.elapsed}
                  max={duration}
                />
              ) : (
                <span>Sans avance · +{assignment.fee} CR</span>
              )}
            </div>
            {canEscort(ship, bank) && (
              <button
                className="escort-start"
                onClick={escort}
                title="Mission de combat avec un ailier · Risque de perdre la prime de Mira"
              >
                Escorter · +{bonus} CR
              </button>
            )}
            {job?.escort ? (
              <strong>
                Iris · {busy(job.escort) ? "Sauvetage" : job.escort.order}
              </strong>
            ) : (
              <button onClick={order} disabled={!assignment.units}>
                {job
                  ? job.paused
                    ? "Relancer le cargo"
                    : "Mettre en attente"
                  : assignment.units
                    ? "Déléguer la livraison"
                    : "Stock épuisé"}
              </button>
            )}
          </div>
        )}
        <div className="factions">
          {portIds.map((id) => {
            const p = ports[id],
              m = market(bank, id),
              d = discount(m.trust);
            const Icon = id === "khepri" ? ShieldCheck : Zap;
            return (
              <div key={id}>
                <Icon size={22} />
                <div>
                  <strong>{p.faction}</strong>
                  <span>
                    {rank(m.trust)} · {m.trust}/10 ·{" "}
                    {d < 0
                      ? "+3 CR / unité"
                      : d
                        ? "−" + d + " CR / unité"
                        : "−2 CR dès 2 pts"}
                  </span>
                </div>
                <div>
                  <strong>{rates(bank, id).buy} CR / u</strong>
                  <span>{m.stock} en stock</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
