import { useText } from "./language";
import { busy, rescuePay } from "../flight/rescue";
import {
  echoes,
  nextEcho,
  finished,
  archivePay,
  archiveReward,
} from "../flight/echo";
import { itinerary } from "../flight/escortRoutes";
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

function radioMessage(
  ship: ShipState,
  bank: Legacy,
  t: ReturnType<typeof useText>,
) {
  const f = ship.freight!,
    survey = nextEcho(ship, bank);
  if (survey) {
    const located = survey === "cache";
    return {
      title: t("Lio · Échos de l’Aurore"),
      message: located
        ? t("Cache localisée. Confie les archives à Lio") +
          " (" +
          t(archiveReward(bank)) +
          ") " +
          t("ou vends-les pour") +
          " " +
          archivePay +
          " CR."
        : t(
            "Relève les signaux d’Ambre et d’Azur pour retrouver les archives de Lio.",
          ) +
          " " +
          (bank.survey
            ? t("Un relevé obtenu.")
            : t("Commence par la balise de ton choix.")),
      action: f.echo
        ? t("Quitter le détour")
        : located
          ? t("Rejoindre la cache")
          : t("Suivre les balises"),
    };
  }
  if (finished(bank))
    return {
      title: t("Archives récupérées"),
      message:
        bank.survey === "rubis"
          ? t("Lio a reçu les archives.")
          : t("Les archives ont été vendues."),
    };
  if (f.salvaged)
    return {
      title: t("Aurore · Signal résolu"),
      message: t("Le transpondeur de l’épave s’est éteint."),
    };
  if (f.discovered)
    return {
      title: t("Signal de détresse"),
      message: t(
        "Un signal provient du champ d’astéroïdes. Le fret reste à bord pendant le détour.",
      ),
      action: f.detour ? t("Reprendre la route") : t("Suivre le signal"),
    };
  return {
    title: t("Veille radio"),
    message: t(
      "Les capteurs écoutent les fréquences de secours. Tu peux quitter le couloir à tout moment.",
    ),
  };
}
function Course({ ship, bank }: { ship: ShipState; bank: Legacy }) {
  const t = useText();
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
  const arc = ship.courier?.escort?.route === "aurore";
  const y =
    104 +
    Math.max(arc ? -65 : -30, Math.min(24, ship.pos.x * (arc ? 0.21 : 0.06)));
  const other = ship.courier
    ? (routePosition(ship.courier).z - ports.khepri.pos.z) / 1964
    : 0;
  return (
    <svg
      className="course"
      viewBox="0 0 800 144"
      aria-label={t("Position sur la liaison")}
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
      {arc ? (
        <path
          d="M88 104 C244 104 244 53 400 53 S556 104 712 104"
          stroke="#ffc269"
          strokeWidth="2.5"
          fill="none"
        />
      ) : (
        <path d={"M88 104L" + x + " " + y} stroke="#8affdd" strokeWidth="2" />
      )}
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
            "translate(" +
            plot(other) +
            " " +
            (arc ? 117 - 51 * Math.sin(other * Math.PI) ** 2 : 126) +
            ")"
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
  const t = useText();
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
  const radio = radioMessage(ship, bank, t);
  const trade = f.phase === "trade";
  return (
    <div className="expedition board">
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={17} />
            {t("Retour au vol")}
          </button>
          {ready && f.phase === "offer" ? (
            <div
              className="dock-fleet"
              role="group"
              aria-label={t("Changer de vaisseau dans ce secteur")}
            >
              {hangar(bank).map((id) => (
                <button
                  key={id}
                  aria-pressed={id === ship.craft}
                  aria-label={
                    fleet[id].name + " " + t("· Soute") + " " + fleet[id].hold
                  }
                  title={
                    t(fleet[id].role) +
                    " · " +
                    fleet[id].speed +
                    " " +
                    t("m/s · Soute") +
                    " " +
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
              <Box size={17} /> {ship.specs.name}
              {" " + t("· Soute") + " "}
              {count}/{ship.specs.hold}
            </span>
          )}
          <small>
            <Coins size={18} />
            {bank.credits} CR
          </small>
        </div>
        <div className="board-head">
          <h1>{t("Marché orbital")}</h1>
          <small>
            <Satellite size={16} />{" "}
            {ready
              ? t("À quai ·") + " " + t(ship.target.name)
              : t("En vol ·") + " " + Math.round(ship.distance) + " m"}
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
              <strong>{t(ship.target.name)}</strong>
            </div>
          ) : (
            <div
              className={
                job?.escort && job.mandate
                  ? "route-label survey-map"
                  : "route-label"
              }
            >
              <small>
                {origin.short} <ArrowRight size={17} /> {dest.short}
              </small>
              {job?.escort && job.mandate ? (
                <>
                  <strong>{t(itinerary(job.escort).name)}</strong>
                  <span>
                    Mira · {eta(job)} s · {itinerary(job.escort).waves.length}{" "}
                    {t("vagues")}
                  </span>
                </>
              ) : (
                <>
                  <strong>{t(origin.cargo)}</strong>
                  <span>
                    1 964 m　/　{Math.round(1964 / ship.specs.speed)}
                    {" " + t("s à vitesse de croisière")}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        <div className="deals">
          {job?.escort ? (
            <>
              <div className="deal contract">
                <small>
                  <ShieldCheck size={18} />
                  {" " + t("Mission · Escorte")}
                </small>
                <h2>
                  Mira · {job.escort.integrity}
                  {" " + t("% de coque")}
                </h2>
                <p>
                  {busy(job.escort)
                    ? t(
                        "Iris récupère la pilote. Couvre Mira seul pendant le transfert.",
                      )
                    : job.escort.rescue?.phase === "à bord"
                      ? t(
                          "Pilote à bord. La prime de Sol est incluse si Mira arrive.",
                        )
                      : job.escort.rescue?.phase === "appel"
                        ? t(
                            "Sol signale une capsule. En vol, envoie Iris la secourir ou garde ton escorte.",
                          )
                        : t(
                            "Protège le cargo jusqu’à destination. Les pirates visent Mira.",
                          )}
                </p>
                <div className="amount">
                  <span>
                    {job.mandate ? t("Arbitrage à quai") : t("Prime totale")}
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
                  {t("Reprendre l’escorte")}
                </button>
              </div>
              <div className="deal spot">
                <small>{t("Retour au commerce")}</small>
                {job.mandate ? (
                  <>
                    <h2>{t("Contrat de protection")}</h2>
                    <p>
                      {t(
                        "Le paiement dépend de ta décision au quai. Pour renoncer, ouvre le journal en vol. Ton employeur perdra un point de confiance.",
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <h2>{t("Laisser Mira finir seule")}</h2>
                    <p>
                      {t(
                        "Le cargo poursuit sa livraison en voie sûre. Tu renonces au bonus de",
                      ) + " "}
                      {bonus}
                      {" " + t("CR et à la réputation.")}
                      {(busy(job.escort) ||
                        job.escort.rescue?.phase === "à bord") &&
                        " " + t("Tu perds aussi la prime de Sol.")}
                    </p>
                    <button className="engage" onClick={cancel}>
                      {t("Quitter l’escorte · Garder") + " "}
                      {job.fee}
                      {" " + t("CR à l’arrivée")}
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
                  {t("Contrat · Sans avance")}
                </small>
                <h2>
                  {t("Fret de") + " "}
                  {origin.short}
                </h2>
                <p>
                  {origin.units}
                  {" " + t("unités fournies au départ. Livraison aux")}{" "}
                  {origin.to === "nacre"
                    ? t("Forges de Nacre")
                    : t("quais de la Ligue")}
                  .
                </p>
                <div className="amount">
                  <span>{t("Prime garantie")}</span>
                  <strong>+{origin.reward} CR</strong>
                </div>
                <div className="orderline">
                  <span>
                    {t("Réputation ·") + " "}
                    {dest.short}
                  </span>
                  <b>+{Math.min(2, pointsLeft)}</b>
                </div>
                <button className="engage" disabled={!ready} onClick={act}>
                  {ready ? t("Accepter et charger") : t("Rejoins le quai")}
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="deal spot">
                <small>
                  <Boxes size={18} />
                  {t("Commerce libre · Stock") + " "}
                  {stock}
                </small>
                <div className="amount">
                  <h2>{t("Ton propre lot")}</h2>
                  <strong>
                    {t("Gain") + " "}
                    {margin >= 0 ? "+" : ""}
                    {n * margin} CR
                  </strong>
                </div>
                <div className="orderline">
                  <span>
                    {t("Achat") + " "}
                    {cost}
                    {" " + t("→ Revente") + " "}
                    {sell}
                    {" " + t("CR / unité")}
                  </span>
                  <span>
                    {dest.short} +{Math.min(1, pointsLeft)}
                  </span>
                </div>
                <div className="quantity">
                  <button
                    aria-label={t("Retirer une unité")}
                    disabled={n <= 1}
                    onClick={() => set(n - 1)}
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={Math.max(1, max)}
                    aria-label={t("Quantité à acheter")}
                    value={n}
                    disabled={max < 2}
                    onChange={(e) => set(+e.currentTarget.value)}
                  />
                  <button
                    aria-label={t("Ajouter une unité")}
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
                      ? t("Vente garantie ·") + " " + n * sell + " CR"
                      : stock
                        ? t("Il manque") + " " + (cost - bank.credits) + " CR"
                        : t("Stock épuisé")}
                  </span>
                </div>
                <button
                  className="engage"
                  disabled={!ready || !max}
                  onClick={() => buy(n)}
                >
                  {!ready
                    ? t("Rejoins le quai")
                    : !max
                      ? t("Achat indisponible")
                      : t("Acheter") +
                        " " +
                        n +
                        " " +
                        t("et partir ·") +
                        " " +
                        n * cost +
                        " CR"}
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
                    ? t("Lot personnel")
                    : count
                      ? t("Contrat en cours")
                      : t("Vol libre")}
                </small>
                <h2>
                  {count ? t(origin.cargo) + " × " + count : t("Soute vide")}
                </h2>
                <p>
                  {trade
                    ? t("Mise de") +
                      " " +
                      f.order.paid +
                      " " +
                      t("CR. Bénéfice garanti de") +
                      " " +
                      (cash - f.order.paid) +
                      " CR."
                    : count
                      ? t("Livraison garantie · Réputation") +
                        " " +
                        dest.short +
                        " +" +
                        Math.min(2, pointsLeft)
                      : t("Accoste à destination pour charger un lot.")}
                </p>
                <div className="amount">
                  <span>{t(dest.name)}</span>
                  <strong>{cash ? "+" + cash + " CR" : t("À vide")}</strong>
                </div>
                <button className="engage" onClick={ready ? act : close}>
                  {!ready
                    ? t("Reprendre le vol")
                    : trade
                      ? t("Vendre le lot")
                      : count
                        ? t("Livrer la cargaison")
                        : t("S’amarrer")}
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="deal spot">
                <small>
                  <Radio size={18} />
                  {t("Capteurs")}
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
                {a.short} → {ports[a.to].short} · {assignment.units}
                {" " + t("unités")}
              </span>
            </div>
            <div className="courier-status">
              <strong>
                {job
                  ? job.paused
                    ? t("En attente")
                    : t("En route")
                  : t("À quai")}{" "}
                · {job ? eta(job) : duration} s
              </strong>
              {job ? (
                <progress
                  aria-label={t("Progression du cargo")}
                  value={job.elapsed}
                  max={itinerary(job.escort).duration}
                />
              ) : (
                <span>
                  {t("Sans avance · +")}
                  {assignment.fee} CR
                </span>
              )}
            </div>
            {canEscort(ship, bank) && (
              <button
                className="escort-start"
                onClick={escort}
                title={t(
                  "Mission de combat avec un ailier · Risque de perdre la prime de Mira",
                )}
              >
                {t("Escorter · +")}
                {bonus} CR
              </button>
            )}
            {job?.escort ? (
              <strong>
                Iris · {busy(job.escort) ? t("Sauvetage") : t(job.escort.order)}
              </strong>
            ) : (
              <button onClick={order} disabled={!assignment.units}>
                {job
                  ? job.paused
                    ? t("Relancer le cargo")
                    : t("Mettre en attente")
                  : assignment.units
                    ? t("Déléguer la livraison")
                    : t("Stock épuisé")}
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
                  <strong>{t(p.faction)}</strong>
                  <span>
                    {t(rank(m.trust))} · {m.trust}/10 ·{" "}
                    {d < 0
                      ? t("+3 CR / unité")
                      : d
                        ? "−" + d + " " + t("CR / unité")
                        : t("−2 CR dès 2 pts")}
                  </span>
                </div>
                <div>
                  <strong>{rates(bank, id).buy} CR / u</strong>
                  <span>
                    {m.stock}
                    {" " + t("en stock")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
