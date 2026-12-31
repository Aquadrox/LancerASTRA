import { Contract } from "./Customs";
import { premium } from "../flight/pax";
import { Crew } from "./Crew";
import { aboard, roster } from "../flight/crew";
import { Workshop } from "./Workshop";
import { buyHull, hangar, craftOf, type Craft } from "../flight/fleet";
import { Dock } from "./Dock";
import { TalentStrip, Talents } from "./Talents";
import { skills, insurance } from "../flight/talents";
import { useState, useEffect, type CSSProperties } from "react";
import {
  CalendarDays,
  Users,
  Wrench,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Shuffle,
  Orbit,
  Shield,
  Snowflake,
  BatteryCharging,
  Rocket,
  Shell,
  HeartPulse,
  Zap,
  Activity,
  Coins,
  Diamond,
  Warehouse,
  Link2,
} from "lucide-react";
import {
  anomalies,
  dailyRun,
  utcDay,
  dailyPrize,
  dodgeBonus,
  scoreParts,
  dailyLength,
  flightLength,
  exposure,
  forbidden,
  threshold,
  switchTech,
  choose,
  createRun,
  depart,
  destinations,
  effects,
  modules,
  offers,
  relayReward,
  relic,
  strength,
  tiers,
  zones,
  type Card,
  type Run,
  type Legacy,
  type Report,
} from "../flight/expedition";
import "./expedition.css";

const tints = [
  "#cedbe4",
  "#7cecc2",
  "#6edaff",
  "#bd97ff",
  "#ffaf50",
  "#ff7287",
];
const glyphs = [
  Zap,
  Activity,
  HeartPulse,
  Shield,
  Snowflake,
  BatteryCharging,
  Rocket,
  Shell,
];
const tint = (color: string) => ({ "--tone": color }) as CSSProperties;
const roll = () => String(100000 + Math.floor(Math.random() * 900000));
type Props = {
  inspect: (id?: Craft, dx?: number, dy?: number) => void;
  abilityKey: string;
  assist: string;
  bank: Legacy;
  run?: Run;
  strafe: string;
  report?: Report;
  store: (run: Run) => void;
  invest: (bank: Legacy) => void;
  exit: () => void;
  settle: (lost: boolean) => void;
  again: () => void;
};
function Module({
  card,
  cards,
  equip,
}: {
  card: Card;
  cards: Card[];
  equip: () => void;
}) {
  const { id, tier } = card;
  const item = modules[id],
    Icon = glyphs[id];
  const linked = cards.some((c) => c.id === item.link);
  const combo = item.combo || modules[item.link].combo;
  return (
    <button className="gear" style={tint(tints[tier])} onClick={equip}>
      <small>
        {tiers[tier]} <span>{"◆".repeat(tier + 1)}</span>
      </small>
      <div className="schematic">
        <Icon size={42} />
      </div>
      <strong>{item.name}</strong>
      <div>
        +{strength(card)}
        {item.effect}
      </div>
      {relic(tier) && <div className="unique">{relic(tier)}</div>}
      <div className={linked ? "link paired" : "link"}>
        <Link2 size={16} />{" "}
        <span>
          {linked
            ? "Active " + combo
            : "Avec " + modules[item.link].name + " · " + combo}
        </span>
      </div>
      <b>
        Installer <ArrowRight size={17} />
      </b>
    </button>
  );
}
function Chart({
  run,
  store,
  bank,
}: {
  run: Run;
  bank: Legacy;
  store: Props["store"];
}) {
  const routes = destinations(run, bank);
  const charge = exposure(run);
  const hunted = charge >= threshold;
  return (
    <>
      <div className="starmap" aria-label="Progression dans la Fracture">
        {zones.slice(0, flightLength(run)).map((name, i) => {
          const cleared = i < run.path.length;
          return (
            <div
              key={name}
              className={
                cleared ? "visited" : i === run.path.length ? "current" : ""
              }
            >
              <i />
              <small>{cleared ? run.path[i].name : name}</small>
            </div>
          );
        })}
      </div>
      <div className={"blackbox" + (hunted ? " hunted" : "")}>
        <div>
          <small>
            Tech interdite · Corruption {run.corruption ?? 0} →{" "}
            {Math.min(charge, threshold)}/{threshold}
          </small>
          {hunted
            ? "Spectre au saut · +75 inclus · Retour à 0"
            : "À 3, le Spectre attaque · Sans tech −1"}
        </div>
        {(Object.keys(forbidden) as (keyof typeof forbidden)[]).map((key) => {
          const tech = forbidden[key];
          return (
            <button
              key={key}
              aria-pressed={run.tech === key}
              onClick={() => store(switchTech(run, key))}
            >
              <strong>
                {run.tech === key ? "Couper " : ""}
                {tech.name} · +{tech.cost}
              </strong>
              <span>{tech.effect}</span>
            </button>
          );
        })}
      </div>
      <div className="routegrid">
        {routes.map(
          (
            {
              name,
              danger,
              credits,
              anomaly,
              boss,
              count,
              angle,
              relay,
              archive,
              elite,
              wreck,
              shadow,
              storm,
            },
            index,
          ) => (
            <button
              key={name}
              className="routecard"
              style={tint(danger ? "#ff9861" : "#7ae4ff")}
              onClick={() => store(depart(run, index, bank))}
            >
              <div
                className="planet"
                style={{ transform: "rotate(" + angle + "rad)" }}
              />
              <div className="routebody">
                <small>
                  {danger ? "Danger élevé" : "Patrouille"}　/　+{credits}{" "}
                  {run.day ? "pts" : "CR"}
                </small>
                <strong>{name}</strong>
                <div>
                  {elite
                    ? (count === 2
                        ? "1 intercepteur"
                        : count - 1 + " intercepteurs") +
                      (shadow ? " + Spectre" : " + Lynx élite")
                    : count + " intercepteurs"}
                  {boss
                    ? run.path.length === 4
                      ? " + Gardien"
                      : " + Ravageur"
                    : ""}
                </div>
                {wreck && (
                  <div className="found">
                    Épave · {craftOf(wreck.craft).name} de {wreck.name} ·{" "}
                    {wreck.credits} CR
                  </div>
                )}
                {relay && (
                  <div className="found">
                    Noor · Journal du relais · {relayReward(bank)}
                  </div>
                )}
                {archive && (
                  <div className="found">
                    ⬡ Archive · {skills[archive].name}
                  </div>
                )}
                {storm && (
                  <div className="found">
                    Onde ionique · Esquive +{dodgeBonus} pts
                  </div>
                )}
                {elite && (
                  <div className="unique">
                    {shadow ? "Laser accéléré" : "Laser continu"}
                    {run.path.length + 1 < flightLength(run)
                      ? " · 1 choix rare ou mieux"
                      : ""}
                  </div>
                )}
                <div className="link">
                  {anomalies[anomaly]} · {effects[anomaly]}
                </div>
                <b>
                  Engager le saut <ArrowUpRight size={18} />
                </b>
              </div>
            </button>
          ),
        )}
      </div>
    </>
  );
}
function Hangar({
  team,
  atelier,
  dock,
  bank,
  open,
  seed,
  setSeed,
  store,
}: {
  team: () => void;
  atelier: () => void;
  dock: () => void;
  bank: Legacy;
  open: (id: number) => void;
  seed: string;
  setSeed: (v: string) => void;
  store: Props["store"];
}) {
  const seat = aboard(bank);
  const [today, setToday] = useState(utcDay());
  useEffect(() => {
    const timer = setInterval(() => setToday(utcDay()), 1000);
    return () => clearInterval(timer);
  }, []);
  const best = bank.records?.[today];
  return (
    <>
      <div className="bay">
        <div className="brief">
          <small>Expédition　 /　 05 secteurs</small>
          <h1>La Fracture</h1>
          <p>
            Choisis ta route, élimine les pirates et récupère leur noyau. Après
            chaque saut, rentre avec le butin ou pousse jusqu’au Gardien. En cas
            de destruction, tu gardes {insurance(bank)} % des crédits en soute.
          </p>
          <div className="seedline">
            <label>
              Graine{" "}
              <input
                aria-label="Graine"
                inputMode="numeric"
                value={seed}
                onChange={(e) =>
                  setSeed(e.target.value.replace(/\D/g, "").slice(0, 9))
                }
              />
            </label>
            <button
              aria-label="Nouvelle graine"
              onClick={() => setSeed(roll())}
            >
              <Shuffle size={17} />
            </button>
            <button
              disabled={!seed}
              className="engage"
              onClick={() => store(createRun(Number(seed), bank.craft, bank))}
            >
              Préparer le vol <ArrowRight size={18} />
            </button>
          </div>
        </div>
        <div className="bay-tools">
          <button className="fleet-open" onClick={dock}>
            <Rocket size={22} />
            <span>
              <small>
                {craftOf(bank.craft).code} · {craftOf(bank.craft).name}
              </small>
              Changer de vaisseau
            </span>
            <ArrowRight size={19} />
          </button>
          <button className="open-workshop" onClick={atelier}>
            <Wrench size={17} />
            Atelier
            <ArrowRight size={17} />
          </button>
          <button className="open-workshop" onClick={team}>
            <Users size={17} /> Équipage{seat && " · " + roster[seat].name}
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
      <button className="daily" onClick={() => store(dailyRun())}>
        <CalendarDays size={24} />
        <span>
          <strong>Défi du jour</strong>
          <small>{today} UTC</small>
        </span>
        <span>
          Vanguard de série · {dailyLength} noyaux{" "}
          <small>Routes + coque + vitesse + esquives</small>
        </span>
        <strong>
          {best
            ? "Record · " + best + " pts"
            : "Prime unique · " + dailyPrize + " CR"}
        </strong>
        <ArrowRight size={19} />
      </button>
      <div className="legacy">
        <small>
          <Warehouse size={18} /> Talents du pilote　/　Héritage
        </small>
        <span>
          {bank.extracts} extraction{bank.extracts === 1 ? "" : "s"}　·　
          {bank.wins} victoire{bank.wins === 1 ? "" : "s"}
        </span>
      </div>
      <TalentStrip bank={bank} open={open} />
    </>
  );
}
export function Expedition({
  strafe,
  inspect,
  abilityKey,
  assist,
  run,
  bank,
  report,
  store,
  exit,
  settle,
  invest,
  again,
}: Props) {
  const [confirm, setConfirm] = useState(false);
  const [seed, setSeed] = useState(roll);
  const [editing, edit] = useState<Craft>();
  const [crew, team] = useState(false);
  const [docked, dock] = useState(false);
  const [school, open] = useState<number | null>(null);
  useEffect(() => {
    if (school === null && !docked && !editing && !crew) return;
    const back = (event: KeyboardEvent) => {
      if (event.code !== "Escape") return;
      event.stopPropagation();
      if (editing) {
        edit(undefined);
        return;
      }
      team(false);
      dock(false);
      open(null);
    };
    document.addEventListener("keydown", back);
    return () => document.removeEventListener("keydown", back);
  }, [school, docked, editing, crew]);
  if (crew)
    return <Crew bank={bank} invest={invest} close={() => team(false)} />;
  if (editing)
    return (
      <Workshop
        bank={bank}
        initial={editing}
        close={() => {
          edit(undefined);
          dock(false);
        }}
        invest={invest}
      />
    );
  if (docked)
    return (
      <Dock
        buy={(id) => invest(buyHull(bank, id))}
        bank={bank}
        inspect={inspect}
        edit={edit}
        close={() => dock(false)}
        select={(craft) => {
          if (!hangar(bank).includes(craft)) return;
          invest({ ...bank, craft });
          dock(false);
        }}
      />
    );
  if (school !== null)
    return (
      <Talents
        abilityKey={abilityKey}
        bank={bank}
        invest={invest}
        initial={school}
        back={() => open(null)}
      />
    );
  const score = report?.score ? scoreParts(report.run) : undefined;
  const level = run?.path.length ?? 0;
  const chooseCard = run?.phase === "choice";
  const extra = run ? premium(run, bank) : 0;
  return (
    <div className={"expedition " + (!run && !report ? "hangar" : "")}>
      <div className="deck">
        <div className="expbar">
          <button onClick={exit}>
            <ArrowLeft size={17} /> {run ? "Suspendre" : "Menu principal"}
          </button>
          <small>
            <Orbit size={19} />{" "}
            {run || report
              ? (run ?? report!.run).day
                ? "Défi · " + (run ?? report!.run).day
                : "Graine " + (run ?? report!.run).seed
              : "Station Khepri"}
          </small>
          <small>
            <Coins size={18} />
            {bank.credits} CR à quai
          </small>
        </div>
        {report ? (
          <div className="brief result">
            <small>
              Bilan de vol　/　
              {report.run.day
                ? "Défi du jour"
                : (report.run.path.at(-1)?.ace ??
                  (report.run.path.at(-1)?.sentinel
                    ? "Solis"
                    : report.run.path.length + " sur 5"))}
            </small>
            <h1>
              {report.run.day
                ? report.outcome === "lost"
                  ? "Défi manqué"
                  : "Défi réussi"
                : report.run.path.at(-1)?.mandate
                  ? report.outcome === "lost"
                    ? "Interception manquée"
                    : "Noyau récupéré"
                  : report.outcome === "lost"
                    ? "Expédition perdue"
                    : report.run.path.at(-1)?.sentinel
                      ? "Zénith vaincu"
                      : report.outcome === "win"
                        ? "Gardien vaincu"
                        : "Extraction réussie"}
            </h1>
            <p>
              {report.run.kills} cibles détruites　·　
              {Math.floor(report.run.time / 60)} min{" "}
              {Math.floor(report.run.time % 60)} s de vol
            </p>
            {!!report.run.recoveredSkills?.length && (
              <p className="found">
                {report.outcome === "lost"
                  ? "Archives perdues"
                  : "Compétences débloquées"}{" "}
                ·{" "}
                {report.run.recoveredSkills
                  .map((id) => skills[id].name)
                  .join(" · ")}
              </p>
            )}
            {report.paxBonus && (
              <p className="found">
                Pax · Colis livré · {report.paxBonus} CR inclus dans le total
              </p>
            )}
            {report.run.parcel === "saisi" && (
              <p className="found">Pax · Colis saisi · Aucune prime</p>
            )}
            {report.outcome === "lost" &&
              report.run.parcel &&
              report.run.parcel !== "saisi" && (
                <p className="found">Pax · Colis perdu · Prime non assurée</p>
              )}
            {report.reward && (
              <p className="found">
                Noor · Journal restauré · {report.reward}
                {report.reward === "Horizon M"
                  ? " en stock"
                  : " supplémentaires"}
              </p>
            )}
            {report.outcome === "lost" && report.run.relayLog && (
              <p className="found">
                Journal perdu · Retourne au relais avec Noor.
              </p>
            )}
            {report.wreck && (
              <p className="found">
                Épave de {report.wreck.name} · {report.wreck.credits} CR à
                retrouver en expédition
              </p>
            )}
            {report.run.salvage && (
              <p className="found">
                {report.outcome === "lost"
                  ? "Épave toujours en dérive"
                  : "Épave extraite · " + report.run.salvage + " CR inclus"}
              </p>
            )}
            {report.run.day ? (
              <>
                <strong>
                  {report.score} pts · +{report.income} CR à quai
                </strong>
                <p>
                  {score && (
                    <>
                      Routes {report.run.cargo} · Coque +{score.hull} · Vitesse
                      +{score.speed}
                      {score.dodge > 0 && " · Esquive +" + score.dodge}
                      <br />
                    </>
                  )}
                  Record local · {bank.records?.[report.run.day] ?? 0} pts　/　
                  {report.income
                    ? "Prime du jour versée"
                    : bank.records?.[report.run.day]
                      ? "Prime déjà versée"
                      : "Prime disponible à la première réussite"}
                </p>
              </>
            ) : report.run.path.at(-1)?.mandate ? (
              <p>
                {report.outcome === "lost"
                  ? "Mandat annulé · " + bank.pacts?.history[0]?.delta
                  : "Cap tracé vers le quai de départ. Rejoins-le puis choisis le destinataire du noyau dans le journal pour toucher ta prime."}
              </p>
            ) : (
              <>
                <strong>+{report.income} CR à quai</strong>
                <p>
                  {report.outcome === "lost"
                    ? "L’assurance couvre " +
                      insurance(bank) +
                      " % de ta cargaison. Perte de " +
                      (report.run.cargo - report.income) +
                      " CR."
                    : "Toute ta cargaison a été mise à l’abri."}{" "}
                  Les modules temporaires ont été démontés. Ton héritage reste
                  acquis.
                </p>
              </>
            )}
            <button className="engage" onClick={again}>
              {report.run.fromRift ? "Retour au secteur" : "Retour au hangar"}{" "}
              <ArrowRight size={18} />
            </button>
          </div>
        ) : run ? (
          <>
            <div className="runline">
              <div>
                <small>
                  {run.day
                    ? "Noyau " +
                      (level + 1) +
                      " / " +
                      dailyLength +
                      " · Extraction automatique"
                    : chooseCard
                      ? "Niveau 0" + (level + 1) + "　/　Module temporaire"
                      : "Secteur 0" + (level + 1) + "　/　" + zones[level]}
                </small>
                <h1>{chooseCard ? "Choisis un module" : "Choisis ta route"}</h1>
              </div>
              <div className="cargo">
                <small>
                  {craftOf(run.craft).name}
                  {run.crew && " · " + roster[run.crew].name} ·{" "}
                  {run.day ? "Routes" : "En soute"}
                </small>
                <strong>
                  {run.cargo} {run.day ? "pts" : "CR"}
                </strong>
                <span>
                  Coque {Math.ceil(run.hull)} %　·　Missiles × {run.missiles}
                </span>
              </div>
            </div>
            <Contract run={run} bank={bank} store={store} strafe={strafe} />
            {run.parcel === "saisi" && level <= 2 && (
              <div className="found">
                Pax · Colis saisi · Ton butin reste en soute.
              </div>
            )}
            {extra > 0 && !(level === 1 && !chooseCard) && (
              <div className="found">
                Pax · Colis à bord · +{extra} CR à l’extraction · Prime non
                assurée
              </div>
            )}
            {run.salvage && (
              <div className="found">
                Épave en soute · +{run.salvage} CR à l’extraction
              </div>
            )}
            {run.relayLog && (
              <div className="found">
                Noor · Journal en soute · Extrais-le pour recevoir{" "}
                {relayReward(bank)}
              </div>
            )}
            {!!run.recoveredSkills?.length && (
              <div className="found">
                ⬡ À extraire ·{" "}
                {run.recoveredSkills.map((id) => skills[id].name).join(" · ")}
              </div>
            )}
            {chooseCard ? (
              <div className="trio">
                {offers(run).map((card, i) => (
                  <Module
                    key={card.id}
                    card={card}
                    cards={run.cards}
                    equip={() => store(choose(run, i))}
                  />
                ))}
              </div>
            ) : (
              <Chart run={run} store={store} bank={bank} />
            )}
            <div className="expfoot">
              <div>
                {run.cards.length ? (
                  <div className="rack">
                    {run.cards.map((c) => (
                      <span
                        style={tint(tints[c.tier])}
                        key={c.id}
                        title={
                          tiers[c.tier] +
                          " · +" +
                          strength(c) +
                          modules[c.id].effect
                        }
                      >
                        <Diamond size={12} />
                        {modules[c.id].name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span>
                    Un seul module par niveau. Les synergies s’activent par
                    paire.
                  </span>
                )}
              </div>
              {run.day ? (
                <span>
                  {run.storms && !chooseCard
                    ? "Onde · Décale-toi avec " +
                      strafe +
                      " pour éviter l’impact"
                    : "Bonus final · Coque restante + 1 pt par seconde sous 3 min"}
                </span>
              ) : level > 0 ? (
                <button className="engage" onClick={() => settle(false)}>
                  Extraire {run.cargo + extra + (run.salvage ?? 0)} CR{" "}
                  <ArrowRight size={18} />
                </button>
              ) : (
                <span>{assist} · Guidage　/　Clic gauche · Tir</span>
              )}
            </div>
            <div className="abort">
              {confirm ? (
                <>
                  <span>
                    {run.day ? (
                      "Abandonner cette tentative sans marquer de points ?"
                    ) : (
                      <>
                        Abandonner ce vol et perdre {100 - insurance(bank)} % du
                        butin, les archives
                        {extra
                          ? " et la prime de Pax"
                          : " et tout journal en soute"}{" "}
                        ?
                      </>
                    )}
                  </span>
                  <button onClick={() => setConfirm(false)}>Annuler</button>
                  <button onClick={() => settle(true)}>Confirmer</button>
                </>
              ) : (
                <button onClick={() => setConfirm(true)}>
                  Abandonner le vol
                </button>
              )}
            </div>
          </>
        ) : (
          <Hangar
            team={() => team(true)}
            atelier={() => edit(bank.craft ?? "vanguard")}
            dock={() => dock(true)}
            bank={bank}
            store={store}
            open={open}
            seed={seed}
            setSeed={setSeed}
          />
        )}
      </div>
    </div>
  );
}
