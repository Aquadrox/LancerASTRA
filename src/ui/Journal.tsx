import { expressGoal, expressResult, expressFee } from "../flight/express";
import type { EscortRoute } from "../flight/escortRoutes";
import { useRouting, Itinerary, StationPlanner } from "./Itinerary";
import { PersonalLog } from "./PersonalLog";
import type { Action } from "../flight/model";
import type { Specialist } from "../flight/crew";
import { DepartureLink } from "./Departure";
import type { Departure } from "../flight/departure";
import { dockServices } from "../flight/services";
import { journalFocus, type Focus } from "../flight/priorities";
import { useText, sectorText, reputationText } from "./language";
import {
  Listing,
  Diplomacy,
  ContractDetail,
  type ContractProps,
} from "./Contracts";
import { book, briefs, offersAt, type PactID } from "../flight/pacts";
import { useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Radio,
  Orbit,
  MapPin,
  BookOpen,
  Satellite,
} from "lucide-react";
import {
  journal,
  jobs,
  stock,
  goal,
  station,
  portName,
  cargoGoal,
  type Goal,
  type updateJob,
} from "../flight/missions";
import {
  stars,
  discoveries,
  signals,
  surveyIndex,
  options,
  destinationText,
  type Job,
} from "../flight/atlas";

import { fleet, hangar, prices, type Craft } from "../flight/fleet";
import "./journal.css";
export function Journal({
  s,
  b,
  act,
  fly: navigate,
  close,
  quick,
  buy,
  board,
  suspended,
  onPact,
  dockKey,
  inBay,
  initialFocus,
  depart,
  followStory,
  binding,
}: ContractProps & {
  buy: (id: Craft) => void;
  board: (id: Craft) => void;
  act: (id: number, a: Parameters<typeof updateJob>[3]) => void;
  dockKey: string;
  depart: (row: Departure) => void;
  followStory: (id: Specialist) => void;
  binding: (action: Action) => string;
  inBay?: boolean;
  initialFocus?: Focus | "board" | "hangar";
  fly: (i: Goal, track?: number) => void;
  close: () => void;
  quick: (job: Job | "local" | "market") => void;
}) {
  const t = useText();
  const port = station(s),
    here = s.nav?.system ?? "khepri",
    j = journal(b),
    cargo = cargoGoal(s);
  const routing = useRouting(here, !!b.network?.passage, s.nav);
  const fly = (g: Goal, track?: number) =>
    navigate({ ...g, shortcut: routing.shortcut(g.star) }, track);
  const dispatch = s.express && expressGoal(s.express);
  const available = jobs
    .map((_, i) => i)
    .filter(
      (i) =>
        jobs[i].port === port && !j.active.includes(i) && !j.done.includes(i),
    );
  const log = book(b),
    active = log.active;
  const local = offersAt(b, port);
  const first =
    local.find((id) => briefs(b)[id].chapter) ??
    (!available.length ? local[0] : undefined);

  const services = port && dockServices(s, b);
  const delivery = services?.actions.find((a) => a.focus === "freight");
  const focus =
    initialFocus ?? services?.actions[0].focus ?? journalFocus(s, b);
  const [tab, set] = useState(
    port && focus === "hangar"
      ? 4
      : port && (focus === undefined || focus === "board")
        ? 0
        : 1,
  );
  const [pact, selectPact] = useState<PactID | undefined>(
    tab === 0 ? first : focus === "pact" ? active?.id : undefined,
  );
  const [escortPath, choosePath] = useState<EscortRoute>("direct");
  const show = (id: PactID | undefined) => {
    if (id !== pact) choosePath("direct");
    selectPact(id);
  };
  const [load, viewLoad] = useState<"cargo" | "dispatch" | undefined>(
    focus === "freight" ? "cargo" : undefined,
  );
  const freight = load === "cargo",
    showDispatch = !!dispatch && (load === "dispatch" || !cargo);
  const [craft, choose] = useState<Craft>(s.craft);
  const owned = hangar(b),
    item = fleet[craft],
    price = prices[craft];
  const purchase = port && stock[port].includes(craft) && price;
  const [selected, pick] = useState<number | undefined>(
    typeof focus === "number" ? focus : undefined,
  );
  const [cancel, confirm] = useState(false);
  const ids = [available, j.active, j.done][tab] ?? [];
  const id =
    selected !== undefined && ids.includes(selected)
      ? selected
      : tab === 1 && j.pin !== undefined
        ? j.pin
        : ids[0];
  const m =
      tab === 1 && ((freight && cargo) || (load === "dispatch" && dispatch))
        ? undefined
        : jobs[id],
    g = m && goal(b, m);
  const select = (i: number) => {
    confirm(false);
    viewLoad(undefined);
    show(undefined);
    pick(i);
  };
  const [report, read] = useState(0);
  const change = (i: number) => {
    const target =
      i === 1 ? (services?.actions[0].focus ?? journalFocus(s, b)) : undefined;
    viewLoad(target === "freight" ? "cargo" : undefined);
    show(
      i === 0
        ? first
        : i === 1 && (target === "pact" || target === undefined)
          ? active?.id
          : undefined,
    );
    set(i);
    read(0);
    pick(typeof target === "number" ? target : undefined);
    confirm(false);
  };
  const entry = log.history[report] ?? log.history[0];
  const blocked = !!s.courier?.escort;
  const star = stars[here];
  const extras = options(s, b).filter((o) =>
    ["take", "deliver", "delegate", "upgrade", "dock", "peace"].includes(o.job),
  );
  const contract =
    tab === 0
      ? (pact ?? (!available.length ? local[0] : undefined))
      : tab === 1 && active?.id === pact
        ? pact
        : undefined;
  return (
    <div
      className="expedition journal"
      style={{ "--accent": star.color } as CSSProperties}
    >
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={16} />
            {t(inBay ? "Retour au sas" : "Retour au vol")}
          </button>
          <small>
            <Orbit size={17} />
            {t(star.name)}　/　{port ? t(portName(port)) : t("En vol")}
          </small>
          <span>{b.credits} CR</span>
        </div>
        <div className="log-head">
          <h1>
            {t(
              tab === 4
                ? "Hangar"
                : port
                  ? "Panneau des missions"
                  : "Journal de bord",
            )}
          </h1>
          <span>
            {port && tab === 4
              ? stock[port].length +
                " " +
                t(
                  stock[port].length === 1
                    ? "modèle en vente"
                    : "modèles en vente",
                )
              : port && tab === 0
                ? available.length +
                  local.length +
                  " " +
                  t(
                    available.length + local.length === 1
                      ? "offre locale"
                      : "offres locales",
                  )
                : (b.scans?.length ?? 0) + " / 6 " + t("fréquences")}
          </span>
        </div>
        <nav>
          {[
            "Station",
            "En cours",
            "Terminées",
            "Découvertes",
            "Hangar",
            "Factions",
            "Équipage",
          ].map((label, i) => (
            <button
              key={i}
              disabled={(i === 0 || i === 4) && !port}
              aria-pressed={i === tab}
              onClick={() => change(i)}
            >
              {t(label)}{" "}
              <b>
                {
                  [
                    available.length + local.length,
                    j.active.length +
                      Number(!!dispatch) +
                      Number(!!cargo && s.haul?.kind !== "sealed") +
                      Number(!!active) +
                      Number(!!s.courier && !s.courier.mandate) +
                      Number(!!b.network?.convoy),
                    j.done.length + log.history.length,
                    b.scans?.length ?? 0,
                    owned.length,
                  ][i]
                }
              </b>
            </button>
          ))}
        </nav>
        {tab === 2 && services && (
          <DepartureLink
            ship={s}
            bank={b}
            dock={services}
            run={suspended}
            choose={depart}
          />
        )}
        {tab === 6 ? (
          <PersonalLog
            ship={s}
            bank={b}
            run={suspended}
            binding={binding}
            follow={followStory}
          />
        ) : tab === 5 ? (
          <Diplomacy b={b} s={s} fly={navigate} onPact={onPact} />
        ) : tab === 4 && port ? (
          <div className="dispatch">
            <div className="requests">
              {[...new Set([...owned, ...stock[port]])].map((id) => (
                <button
                  key={id}
                  onClick={() => choose(id)}
                  aria-pressed={id === craft}
                >
                  <Orbit size={16} />
                  <span>
                    <small>{t(fleet[id].role)}</small>
                    {fleet[id].name}
                  </span>
                  <b>
                    {id === s.craft
                      ? t("À bord")
                      : owned.includes(id)
                        ? t("Acquis")
                        : prices[id] + " CR"}
                  </b>
                </button>
              ))}
            </div>
            <article className="dispatch-detail">
              <small>
                {item.code}　/　{t(item.role)}
              </small>
              <h2>{item.name}</h2>
              <p>{t(item.detail)}</p>
              <div className="legs">
                {item.speed} m/s · {t("Bouclier")} {item.shield} · {t("Soute")}{" "}
                {item.hold}
              </div>
              {owned.includes(craft) ? (
                <button
                  className="take-job"
                  disabled={
                    s.craft === craft ||
                    !!s.haul ||
                    !!cargo ||
                    (!s.nav && s.freight?.phase !== "offer")
                  }
                  onClick={() => board(craft)}
                >
                  {s.craft === craft
                    ? t("À bord")
                    : cargo || s.haul
                      ? t("Livre le fret avant de changer")
                      : !s.nav && s.freight?.phase !== "offer"
                        ? t("Amarre-toi avec") + " " + dockKey
                        : t("Piloter") + " · " + item.name}
                </button>
              ) : (
                purchase && (
                  <button
                    className="take-job"
                    disabled={b.credits < purchase}
                    onClick={() => buy(craft)}
                  >
                    {t("Acheter")} · {purchase} CR
                  </button>
                )
              )}
              <p>
                {t(
                  "Les coques achetées restent dans ta flotte. Le choix du vaisseau d’expédition se fait au chantier de Khepri.",
                )}
              </p>
            </article>
          </div>
        ) : tab === 3 ? (
          <div className="findings">
            <StationPlanner
              routing={routing}
              fly={fly}
              blocked={blocked}
              nav={s.nav}
            />
            {Object.entries(stars).map(([k, v]) => {
              const key = k as keyof typeof stars,
                found = b.scans?.includes(key);
              return (
                <article key={k}>
                  <small style={{ color: v.color }}>{t(v.name)}</small>
                  <h3>{t(found ? signals[key].name : "Fréquence inconnue")}</h3>
                  <p>{t(found ? discoveries[key].story : v.landscape)}</p>
                  {!found && <Itinerary routing={routing} to={key} compact />}
                  {!found && (
                    <button
                      disabled={blocked}
                      onClick={() =>
                        fly({
                          star: key,
                          index: surveyIndex,
                          label: signals[key].name,
                        })
                      }
                    >
                      {t("Tracer le cap")} <ArrowUpRight size={14} />
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="dispatch">
            <div className="requests" key={tab}>
              {tab === 0 &&
                local.map((k) => (
                  <Listing
                    key={k}
                    id={k}
                    b={b}
                    selected={contract === k}
                    path={contract === k ? escortPath : "direct"}
                    select={() => show(k)}
                  />
                ))}
              {tab === 1 && dispatch && s.express && (
                <button
                  disabled={blocked}
                  aria-pressed={load === "dispatch"}
                  onClick={() => {
                    if (!routing.alternative(dispatch.star)) fly(dispatch);
                    else {
                      viewLoad("dispatch");
                      show(undefined);
                      confirm(false);
                    }
                  }}
                >
                  <Satellite size={18} />
                  <span>
                    <small>
                      {t("Pli express")} · {t(stars[dispatch.star].name)}
                    </small>
                    {t(dispatch.label)}
                  </span>
                  <b>{expressResult(s.express)?.fee ?? expressFee} CR</b>
                  <ArrowUpRight size={16} />
                </button>
              )}
              {tab === 1 && active && (
                <Listing
                  id={active.id}
                  b={b}
                  selected={contract === active.id}
                  select={() => {
                    viewLoad(undefined);
                    show(active.id);
                    confirm(false);
                  }}
                />
              )}
              {tab === 2 &&
                log.history.map((x, i) => (
                  <button
                    className="log-report"
                    key={i}
                    aria-pressed={selected === undefined && report === i}
                    onClick={() => {
                      pick(undefined);
                      read(i);
                    }}
                  >
                    <BookOpen size={16} />
                    <span>
                      <small>{t(x.title)}</small>
                      {t(x.decision)}
                    </span>
                    <b>{x.pay} CR</b>
                  </button>
                ))}
              {tab === 1 && cargo && s.haul?.kind !== "sealed" && (
                <button
                  disabled={blocked}
                  aria-pressed={freight}
                  onClick={() => {
                    if (!delivery && !routing.alternative(cargo.star))
                      fly(cargo);
                    else {
                      viewLoad("cargo");
                      show(undefined);
                      confirm(false);
                    }
                  }}
                >
                  <Satellite size={18} />
                  <span>
                    <small>
                      {t(s.haul ? destinationText(s) : "Fret local")}
                    </small>
                    {sectorText(cargo.label, t)}
                  </span>
                  <ArrowUpRight size={16} />
                </button>
              )}
              {ids.map((i) => {
                const job = jobs[i];
                return (
                  <button
                    key={i}
                    onClick={() => select(i)}
                    aria-pressed={
                      !load &&
                      !contract &&
                      !(
                        tab === 2 &&
                        selected === undefined &&
                        log.history.length
                      ) &&
                      i === id
                    }
                  >
                    {tab === 2 ? (
                      <Check size={17} />
                    ) : j.pin === i ? (
                      <MapPin size={17} />
                    ) : (
                      <Radio size={17} />
                    )}
                    <span>
                      <small>{t(portName(job.port))}</small>
                      {t(job.title)}
                    </span>
                    <b>{job.fee} CR</b>
                  </button>
                );
              })}
              {tab === 0 && port === "mine" && (
                <button onClick={() => change(5)}>
                  {t("Accord d’Oris")}
                  <ArrowUpRight size={16} />
                </button>
              )}
              {tab === 0 && port && (!s.nav || extras.length > 0) && (
                <>
                  <small>{t("Services du quai")}</small>
                  {extras.map((o) => (
                    <button key={o.job} onClick={() => quick(o.job)}>
                      {sectorText(o.label, t)}
                      <ArrowUpRight size={16} />
                    </button>
                  ))}
                  {!s.nav && (
                    <button onClick={() => quick("market")}>
                      {t("Ouvrir le marché et les contrats")}{" "}
                      <ArrowUpRight size={16} />
                    </button>
                  )}
                  {!s.nav && s.freight?.phase === "offer" && (
                    <button onClick={() => quick("local")}>
                      {t("Accepter la livraison locale")}{" "}
                      <ArrowUpRight size={16} />
                    </button>
                  )}
                </>
              )}
              {tab === 1 && s.courier && !s.courier.mandate && (
                <p>
                  Mira · {blocked ? t("Escorte") : t("Transport")} ·{" "}
                  {s.courier.paused ? t("En attente") : t("En route")}
                </p>
              )}
              {tab === 1 && b.network?.convoy && (
                <p>
                  Tessa · {b.network.convoy.remaining} s ·{" "}
                  {b.network.convoy.paused ? t("En attente") : t("Vers Nacre")}
                </p>
              )}
            </div>
            {contract ? (
              <ContractDetail
                routing={routing}
                key={contract}
                id={contract}
                path={escortPath}
                choose={choosePath}
                active={tab === 1}
                b={b}
                s={s}
                suspended={suspended}
                onPact={(action) => {
                  onPact(action);
                  if (action.action === "resolve" || action.action === "drop")
                    change(2);
                }}
              />
            ) : tab === 2 &&
              selected === undefined &&
              log.history.length > 0 ? (
              <article className="dispatch-detail">
                <small>
                  {report === 0 ? t("Dernier rapport") : t(entry.title)} ·{" "}
                  {entry.pay} CR
                </small>
                <h2>{t(entry.decision)}</h2>
                <p>{t(entry.after)}</p>
                <strong>{reputationText(entry.delta, t)}</strong>
                <div className="log-actions">
                  {report === 0 && port && first && (
                    <button className="take-job" onClick={() => change(0)}>
                      {briefs(b)[first].chapter
                        ? t("Suite") + " · " + t(briefs(b)[first].title)
                        : t("Offres du quai")}
                    </button>
                  )}
                  <button className="take-job" onClick={() => change(5)}>
                    {t("Voir les factions")}
                  </button>
                </div>
              </article>
            ) : m && g ? (
              <article className="dispatch-detail">
                <small>
                  {tab === 2
                    ? t("Mission terminée")
                    : m.boss
                      ? t("Chasse")
                      : m.ship
                        ? t("Sauvetage")
                        : t("Exploration")}
                  　/　{m.fee} CR {m.ship && " + " + fleet[m.ship].name}
                </small>
                <h2>{t(m.title)}</h2>
                <p>{t(m.brief)}</p>
                {tab !== 2 && m.readings.length > 1 && (
                  <div className="survey-progress">
                    <small>
                      {t("Relevés")} ·{" "}
                      {m.readings.filter((k) => b.scans?.includes(k)).length}/
                      {m.readings.length}
                    </small>
                    {m.readings.map((k) => {
                      const done = b.scans?.includes(k);
                      return (
                        <span
                          key={k}
                          style={
                            { "--system": stars[k].color } as CSSProperties
                          }
                          aria-current={
                            !done && k === g.star ? "step" : undefined
                          }
                        >
                          {done ? <Check size={13} /> : <i />}
                          {t(stars[k].name)}
                        </span>
                      );
                    })}
                  </div>
                )}
                {tab !== 2 && (
                  <>
                    <Itinerary routing={routing} to={g.star} />
                    <strong>{sectorText(g.label, t)}</strong>
                    <div className="log-actions">
                      {tab === 0 ? (
                        <button
                          className="take-job"
                          onClick={() => {
                            act(id, "accept");
                            change(1);
                            select(id);
                          }}
                        >
                          {t("Accepter la mission")}
                        </button>
                      ) : (
                        <>
                          {g.returning && port === m.port ? (
                            <button
                              className="take-job"
                              onClick={() => {
                                act(id, "claim");
                                change(2);
                                select(id);
                              }}
                            >
                              {t("Réclamer")} · {m.fee} CR
                              {m.ship && " + " + fleet[m.ship].name}
                            </button>
                          ) : (
                            <button
                              className="take-job"
                              disabled={blocked}
                              onClick={() => {
                                fly(g, id);
                              }}
                            >
                              {t("Suivre et tracer le cap")}{" "}
                              <ArrowUpRight size={15} />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (cancel) {
                                act(id, "drop");
                                change(1);
                              } else confirm(true);
                            }}
                          >
                            {cancel
                              ? t("Confirmer l’abandon")
                              : t("Abandonner")}
                          </button>
                        </>
                      )}
                    </div>
                    {blocked && (
                      <small>
                        {t("Termine l’escorte avant de changer de cap.")}
                      </small>
                    )}
                  </>
                )}
              </article>
            ) : (
              <article className="dispatch-detail">
                <BookOpen size={24} />
                <h2>
                  {tab === 0
                    ? t("Offres consultées")
                    : tab === 1
                      ? cargo && !showDispatch
                        ? t(s.haul ? destinationText(s) : "Fret local")
                        : dispatch
                          ? t("Pli express")
                          : t("Vol libre")
                      : t("Aucun rapport")}
                </h2>
                {tab === 1 && dispatch && showDispatch ? (
                  <>
                    {here !== dispatch.star && (
                      <Itinerary routing={routing} to={dispatch.star} />
                    )}
                    <strong>{t(dispatch.label)}</strong>
                    <p>
                      {t("À 95 m, passe sous 35 m/s puis encaisse au sas.")}
                    </p>
                    <div className="log-actions">
                      <button
                        className="take-job"
                        disabled={blocked}
                        onClick={() => fly(dispatch)}
                      >
                        {t("Tracer le cap")} <ArrowUpRight size={15} />
                      </button>
                    </div>
                  </>
                ) : tab === 1 && cargo ? (
                  <>
                    <Itinerary routing={routing} to={cargo.star} />
                    <strong>{sectorText(cargo.label, t)}</strong>
                    {s.haul?.kind === "noria" && (
                      <p>
                        <kbd>{binding("berth")}</kbd>{" "}
                        {t(
                          "Livre au sas de la station. Pas de limite de temps.",
                        )}
                      </p>
                    )}
                    <div className="log-actions">
                      <button
                        className="take-job"
                        disabled={blocked}
                        onClick={() =>
                          delivery
                            ? quick(
                                delivery.job === "local" ? "local" : "deliver",
                              )
                            : fly(cargo)
                        }
                      >
                        {delivery
                          ? sectorText(delivery.label, t)
                          : t("Tracer le cap")}{" "}
                        <ArrowUpRight size={15} />
                      </button>
                    </div>
                  </>
                ) : (
                  <p>
                    {t(
                      "Approche une station à moins de 95 m et ralentis sous 35 m/s pour consulter ses offres. Les relevés scientifiques restent acquis, même avant d’accepter une mission.",
                    )}
                  </p>
                )}
              </article>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
