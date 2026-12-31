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
  route,
  waypoint,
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
  fly,
  close,
  quick,
  buy,
  board,
  suspended,
  onPact,
}: ContractProps & {
  buy: (id: Craft) => void;
  board: (id: Craft) => void;
  act: (id: number, a: Parameters<typeof updateJob>[3]) => void;
  fly: (i: number, track?: number) => void;
  close: () => void;
  quick: (job: Job | "local" | "market") => void;
}) {
  const port = station(s),
    here = s.nav?.system ?? "khepri",
    j = journal(b),
    cargo = cargoGoal(s);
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

  const [tab, set] = useState(
    !active &&
      port &&
      !j.active.some((i) => jobs[i].port === port && goal(b, jobs[i]).returning)
      ? 0
      : 1,
  );
  const [pact, show] = useState<PactID | undefined>(
    tab === 1 ? active?.id : first,
  );
  const [craft, choose] = useState<Craft>(s.craft);
  const owned = hangar(b),
    item = fleet[craft],
    price = prices[craft];
  const purchase = port && stock[port].includes(craft) && price;
  const [selected, pick] = useState<number>();
  const [cancel, confirm] = useState(false);
  const ids = [available, j.active, j.done][tab] ?? [];
  const id =
    selected !== undefined && ids.includes(selected)
      ? selected
      : tab === 1 && j.pin !== undefined
        ? j.pin
        : ids[0];
  const m = jobs[id],
    g = m && goal(b, m);
  const select = (i: number) => {
    confirm(false);
    show(undefined);
    pick(i);
  };
  const change = (i: number) => {
    show(i === 0 ? first : i === 1 ? active?.id : undefined);
    set(i);
    pick(undefined);
    confirm(false);
  };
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
      lang="fr"
      className="expedition journal"
      style={{ "--accent": star.color } as CSSProperties}
    >
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={16} />
            Retour au vol
          </button>
          <small>
            <Orbit size={17} />
            {star.name}　/　{port ? portName(port) : "En vol"}
          </small>
          <span>{b.credits} CR</span>
        </div>
        <div className="log-head">
          <h1>{port ? "Panneau des missions" : "Journal de bord"}</h1>
          <span>{b.scans?.length ?? 0} / 6 fréquences</span>
        </div>
        <nav>
          {[
            "Station",
            "En cours",
            "Terminées",
            "Découvertes",
            "Hangar",
            "Factions",
          ].map((t, i) => (
            <button
              key={i}
              disabled={(i === 0 || i === 4) && !port}
              aria-pressed={i === tab}
              onClick={() => change(i)}
            >
              {t}{" "}
              <b>
                {
                  [
                    available.length + local.length,
                    j.active.length +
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
        {tab === 5 ? (
          <Diplomacy b={b} s={s} fly={fly} />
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
                    <small>{fleet[id].role}</small>
                    {fleet[id].name}
                  </span>
                  <b>
                    {id === s.craft
                      ? "À bord"
                      : owned.includes(id)
                        ? "Acquis"
                        : prices[id] + " CR"}
                  </b>
                </button>
              ))}
            </div>
            <article className="dispatch-detail">
              <small>
                {item.code}　/　{item.role}
              </small>
              <h2>{item.name}</h2>
              <p>{item.detail}</p>
              <div className="legs">
                {item.speed} m/s · Bouclier {item.shield} · Soute {item.hold}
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
                    ? "À bord"
                    : cargo || s.haul
                      ? "Livre le fret avant de changer"
                      : !s.nav && s.freight?.phase !== "offer"
                        ? "Amarre-toi avec F"
                        : "Piloter · " + item.name}
                </button>
              ) : (
                purchase && (
                  <button
                    className="take-job"
                    disabled={b.credits < purchase}
                    onClick={() => buy(craft)}
                  >
                    Acheter · {purchase} CR
                  </button>
                )
              )}
              <p>
                Les coques achetées restent dans ta flotte. Le choix du vaisseau
                d’expédition se fait au chantier de Khepri.
              </p>
            </article>
          </div>
        ) : tab === 3 ? (
          <div className="findings">
            {Object.entries(stars).map(([k, v]) => {
              const key = k as keyof typeof stars,
                found = b.scans?.includes(key);
              return (
                <article key={k}>
                  <small style={{ color: v.color }}>{v.name}</small>
                  <h3>{found ? signals[key].name : "Fréquence inconnue"}</h3>
                  <p>{found ? discoveries[key].story : v.landscape}</p>
                  {!found && (
                    <button
                      disabled={blocked}
                      onClick={() =>
                        fly(
                          waypoint(here, {
                            star: key,
                            index: surveyIndex,
                            label: "",
                          }),
                        )
                      }
                    >
                      Tracer le cap <ArrowUpRight size={14} />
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
                    select={() => show(k)}
                  />
                ))}
              {tab === 1 && active && (
                <Listing
                  id={active.id}
                  b={b}
                  selected={contract === active.id}
                  select={() => show(active.id)}
                />
              )}
              {tab === 2 &&
                log.history.map((x, i) => (
                  <article className="log-report" key={i}>
                    <small>
                      {x.title} · {x.pay} CR
                    </small>
                    <h3>{x.decision}</h3>
                    <p>{x.after}</p>
                    <small>{x.delta}</small>
                  </article>
                ))}
              {tab === 1 && cargo && s.haul?.kind !== "sealed" && (
                <button
                  disabled={blocked}
                  onClick={() =>
                    fly(
                      here === "khepri" && !s.haul ? -1 : waypoint(here, cargo),
                    )
                  }
                >
                  <Satellite size={18} />
                  <span>
                    <small>{s.haul ? destinationText(s) : "Fret local"}</small>
                    {cargo.label}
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
                      <small>{portName(job.port)}</small>
                      {job.title}
                    </span>
                    <b>{job.fee} CR</b>
                  </button>
                );
              })}
              {tab === 0 && port && (
                <>
                  <small>Services du quai</small>
                  {extras.map((o) => (
                    <button key={o.job} onClick={() => quick(o.job)}>
                      {o.label}
                      <ArrowUpRight size={16} />
                    </button>
                  ))}
                  {!s.nav && (
                    <button onClick={() => quick("market")}>
                      Ouvrir le marché et les contrats{" "}
                      <ArrowUpRight size={16} />
                    </button>
                  )}
                  {!s.nav && s.freight?.phase === "offer" && (
                    <button onClick={() => quick("local")}>
                      Accepter la livraison locale <ArrowUpRight size={16} />
                    </button>
                  )}
                </>
              )}
              {tab === 1 && s.courier && !s.courier.mandate && (
                <p>
                  Mira · {blocked ? "Escorte" : "Transport"} ·{" "}
                  {s.courier.paused ? "En attente" : "En route"}
                </p>
              )}
              {tab === 1 && b.network?.convoy && (
                <p>
                  Tessa · {b.network.convoy.remaining} s ·{" "}
                  {b.network.convoy.paused ? "En attente" : "Vers Nacre"}
                </p>
              )}
            </div>
            {contract ? (
              <ContractDetail
                key={contract}
                id={contract}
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
                <small>Dernier rapport · {log.history[0].pay} CR</small>
                <h2>{log.history[0].decision}</h2>
                <p>{log.history[0].after}</p>
                <strong>{log.history[0].delta}</strong>
                <div className="log-actions">
                  {port && first && (
                    <button className="take-job" onClick={() => change(0)}>
                      {briefs(b)[first].chapter
                        ? "Suite · " + briefs(b)[first].title
                        : "Offres du quai"}
                    </button>
                  )}
                  <button className="take-job" onClick={() => change(5)}>
                    Voir les factions
                  </button>
                </div>
              </article>
            ) : m && g ? (
              <article className="dispatch-detail">
                <small>
                  {tab === 2
                    ? "Mission terminée"
                    : m.boss
                      ? "Chasse"
                      : m.ship
                        ? "Sauvetage"
                        : "Exploration"}
                  　/　{m.fee} CR {m.ship && " + " + fleet[m.ship].name}
                </small>
                <h2>{m.title}</h2>
                <p>{m.brief}</p>
                {tab !== 2 && (
                  <>
                    <div className="legs">
                      {route(here, g.star)
                        .map((i) => stars[i].name)
                        .join("　→　")}
                    </div>
                    <strong>{g.label}</strong>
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
                          Accepter la mission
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
                              Réclamer · {m.fee} CR
                              {m.ship && " + " + fleet[m.ship].name}
                            </button>
                          ) : (
                            <button
                              className="take-job"
                              disabled={blocked}
                              onClick={() => {
                                act(id, "pin");
                                fly(waypoint(here, g), id);
                              }}
                            >
                              Suivre et tracer le cap <ArrowUpRight size={15} />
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
                            {cancel ? "Confirmer l’abandon" : "Abandonner"}
                          </button>
                        </>
                      )}
                    </div>
                    {blocked && (
                      <small>Termine l’escorte avant de changer de cap.</small>
                    )}
                  </>
                )}
              </article>
            ) : (
              <article className="dispatch-detail">
                <BookOpen size={24} />
                <h2>
                  {tab === 0
                    ? "Offres consultées"
                    : tab === 1
                      ? "Vol libre"
                      : "Aucun rapport"}
                </h2>
                <p>
                  Approche une station à moins de 95 m et ralentis sous 35 m/s
                  pour consulter ses offres. Les relevés scientifiques restent
                  acquis, même avant d’accepter une mission.
                </p>
              </article>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
