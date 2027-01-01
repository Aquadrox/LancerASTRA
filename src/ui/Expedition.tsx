import { stars } from "../flight/atlas";
import type { FlightReturn } from "../flight/return";
import { useText, reputationText } from "./language";
import { Contract } from "./Customs";
import { Crew } from "./Crew";
import { aboard, roster } from "../flight/crew";
import { Workshop } from "./Workshop";
import { buyHull, hangar, craftOf, type Craft } from "../flight/fleet";
import { Dock } from "./Dock";
import { TalentStrip, Talents } from "./Talents";
import { skills, insurance } from "../flight/talents";
import { useState, useEffect, type CSSProperties } from "react";
import {
  Navigation,
  Crosshair,
  CalendarDays,
  Users,
  Wrench,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Shuffle,
  Orbit,
  Waypoints,
  Shield,
  Snowflake,
  BatteryCharging,
  Rocket,
  Shell,
  Magnet,
  RadioTower,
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
  nadirAvailable,
  nadirBonus,
  mantaAvailable,
  mantaBonus,
  dailyRun,
  canLure,
  toggleLure,
  retryDaily,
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
import { SectorLog, Threat } from "./SectorLog";
import { stakes } from "../flight/risk";
import { DailyStats } from "./DailyStats";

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
  RadioTower,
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
  training: boolean;
  train: (mode: import("../flight/talents").Variant | "pursuit") => void;
  inspect: (id?: Craft, dx?: number, dy?: number) => void;
  abilityKey: string;
  assist: string;
  bank: Legacy;
  run?: Run;
  strafe: string;
  report?: Report;
  flightReturn?: FlightReturn;
  prioritiesKey: string;
  chooseReturn: () => void;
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
  const t = useText();
  const { id, tier } = card;
  const item = modules[id],
    Icon = glyphs[id];
  const linked = cards.some((c) => c.id === item.link);
  const combo = item.combo || modules[item.link].combo;
  return (
    <button className="gear" style={tint(tints[tier])} onClick={equip}>
      <small>
        {t(tiers[tier])} <span>{"◆".repeat(tier + 1)}</span>
      </small>
      <div className="schematic">
        <Icon size={42} />
      </div>
      <strong>{t(item.name)}</strong>
      <div>
        +{strength(card)}
        {t(item.effect)}
      </div>
      {relic(tier) && <div className="unique">{t(relic(tier))}</div>}
      <div className={linked ? "link paired" : "link"}>
        <Link2 size={16} />{" "}
        <span>
          {linked
            ? t("Active") + " " + t(combo)
            : t("Avec") + " " + t(modules[item.link].name) + " · " + t(combo)}
        </span>
      </div>
      <b>
        {t("Installer") + " "}
        <ArrowRight size={17} />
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
  const t = useText();
  const routes = destinations(run, bank);
  const available = mantaAvailable(run);
  const [challenge, setChallenge] = useState<"manta" | "nadir">();
  const accepted = available && challenge === "manta";
  const nadir = nadirAvailable(run) && challenge === "nadir";
  const charge = exposure(run);
  const hunted = charge >= threshold;
  const calling = canLure(run) && run.lure;
  return (
    <>
      <div className="starmap" aria-label={t("Progression dans la Fracture")}>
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
              <small>{cleared ? run.path[i].name : t(name)}</small>
            </div>
          );
        })}
      </div>
      <div className={"blackbox" + (hunted || calling ? " hunted" : "")}>
        <div>
          <small>
            {t("Tech interdite · Corruption") + " "}
            {run.corruption ?? 0} → {Math.min(charge, threshold)}/{threshold}
          </small>
          {hunted
            ? t("Spectre au saut · +75 inclus · Retour à 0")
            : calling
              ? t("Signal actif · +75 pts inclus")
              : t("À 3, le Spectre attaque · Sans tech −1")}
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
                {run.tech === key ? t("Couper") + " " : ""}
                {t(tech.name)} · +{tech.cost}
              </strong>
              <span>{t(tech.effect)}</span>
            </button>
          );
        })}
        {canLure(run) && (
          <button
            className="lure"
            aria-pressed={!!calling}
            onClick={() => store(toggleLure(run))}
          >
            <strong>
              <RadioTower size={15} />
              {t(calling ? "Couper le signal" : "Attirer le Spectre")}
            </strong>
            <span>
              {t(calling ? "Annuler le duel" : "Laser accéléré · +75 pts")}
            </span>
          </button>
        )}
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
            <div className="route-option" key={name}>
              <button
                className="routecard"
                style={tint(danger ? "#ff9861" : "#7ae4ff")}
                onClick={() =>
                  store(
                    depart(
                      run,
                      index,
                      bank,
                      danger && accepted
                        ? "manta"
                        : !danger && nadir
                          ? "nadir"
                          : undefined,
                    ),
                  )
                }
              >
                <div
                  className="planet"
                  style={{ transform: "rotate(" + angle + "rad)" }}
                />
                {!run.day && (
                  <Threat
                    sector={{
                      ...routes[index],
                      manta: (danger && accepted) || undefined,
                      nadir: (!danger && nadir) || undefined,
                    }}
                    hull={run.hull}
                  />
                )}
                <div className="routebody">
                  <small>
                    {danger ? t("Danger élevé") : t("Patrouille")}　/　+
                    {credits +
                      (danger && accepted
                        ? mantaBonus
                        : !danger && nadir
                          ? nadirBonus
                          : 0)}{" "}
                    {run.day ? "pts" : "CR"}
                  </small>
                  <strong>{name}</strong>
                  <div>
                    {elite
                      ? (count === 2
                          ? t("1 intercepteur")
                          : count - 1 + " " + t("intercepteurs")) +
                        (shadow
                          ? " " + t("+ Spectre")
                          : " " + t("+ Lynx élite"))
                      : count + " " + t("intercepteurs")}
                    {danger && accepted && " + Manta"}
                    {!danger && nadir && t(" + Nadir et son drone")}
                    {boss
                      ? run.path.length === 4
                        ? " " + t("+ Gardien")
                        : " " + t("+ Ravageur")
                      : ""}
                  </div>
                  {wreck && (
                    <div className="found">
                      {t("Épave ·") + " "}
                      {craftOf(wreck.craft).name}
                      {" " + t("de") + " "}
                      {wreck.name} · {wreck.credits} CR
                    </div>
                  )}
                  {relay && (
                    <div className="found">
                      {t("Noor · Journal du relais ·") + " "}
                      {relayReward(bank)}
                    </div>
                  )}
                  {archive && (
                    <div className="found">
                      ⬡ Archive · {t(skills[archive].name)}
                    </div>
                  )}
                  {storm && (
                    <div className="found">
                      {t("Onde ionique · Esquive +")}
                      {dodgeBonus} pts
                    </div>
                  )}
                  {elite && (
                    <div className="unique">
                      {shadow ? t("Laser accéléré") : t("Laser continu")}
                      {run.path.length + 1 < flightLength(run)
                        ? " " + t("· 1 choix rare ou mieux")
                        : ""}
                    </div>
                  )}
                  <div className="link">
                    {t(anomalies[anomaly])} · {t(effects[anomaly])}
                  </div>
                  <b>
                    {t("Engager le saut") + " "}
                    <ArrowUpRight size={18} />
                  </b>
                </div>
              </button>
              {!danger && nadirAvailable(run) && (
                <button
                  className="nadir-option"
                  aria-pressed={nadir}
                  onClick={() => setChallenge(nadir ? undefined : "nadir")}
                >
                  <span aria-hidden="true">{nadir ? "✓" : "+"}</span>
                  <span>
                    <strong>
                      {t("Défier Nadir")} · +{nadirBonus} CR
                    </strong>
                    <span>{t("Active la balise après la patrouille")}</span>
                  </span>
                </button>
              )}
              {danger && available && (
                <button
                  className="manta-option"
                  aria-pressed={accepted}
                  onClick={() => setChallenge(accepted ? undefined : "manta")}
                >
                  <span aria-hidden="true">{accepted ? "✓" : "+"}</span>
                  <span>
                    <strong>
                      {t("Défier Manta")} · +{mantaBonus} CR
                    </strong>
                    <span>{t("Salve verticale avant le Ravageur")}</span>
                  </span>
                </button>
              )}
            </div>
          ),
        )}
      </div>
    </>
  );
}
function Hangar({
  train,
  team,
  atelier,
  dock,
  bank,
  open,
  seed,
  setSeed,
  store,
}: {
  train: Props["train"];
  team: () => void;
  atelier: () => void;
  dock: () => void;
  bank: Legacy;
  open: (id: number) => void;
  seed: string;
  setSeed: (v: string) => void;
  store: Props["store"];
}) {
  const t = useText();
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
          <small>{t("Expédition　 /　 05 secteurs")}</small>
          <h1>{t("La Fracture")}</h1>
          <p>
            {t(
              "Choisis ta route, élimine les pirates et récupère leur noyau. Après chaque saut, rentre avec le butin ou pousse jusqu’au Gardien. En cas de destruction, tu gardes",
            ) + " "}
            {insurance(bank)}
            {" " + t("% des crédits en soute.")}
          </p>
          <div className="seedline">
            <label>
              {t("Graine")}{" "}
              <input
                aria-label={t("Graine")}
                inputMode="numeric"
                value={seed}
                onChange={(e) =>
                  setSeed(e.target.value.replace(/\D/g, "").slice(0, 9))
                }
              />
            </label>
            <button
              aria-label={t("Nouvelle graine")}
              onClick={() => setSeed(roll())}
            >
              <Shuffle size={17} />
            </button>
            <button
              disabled={!seed}
              className="engage"
              onClick={() => store(createRun(Number(seed), bank.craft, bank))}
            >
              {t("Préparer le vol") + " "}
              <ArrowRight size={18} />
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
              {t("Changer de vaisseau")}
            </span>
            <ArrowRight size={19} />
          </button>
          <button className="open-workshop" onClick={atelier}>
            <Wrench size={17} />
            {t("Atelier")}
            <ArrowRight size={17} />
          </button>
          <button className="open-workshop" onClick={team}>
            <Users size={17} />
            {" " + t("Équipage")}
            {seat && " · " + roster[seat].name}
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
      <button className="daily" onClick={() => store(dailyRun())}>
        <CalendarDays size={24} />
        <span>
          <strong>{t("Défi du jour")}</strong>
          <small>{today} UTC</small>
        </span>
        <span>
          {t("Vanguard de série ·") + " "}
          {dailyLength}
          {" " + t("noyaux")}{" "}
          <small>{t("Routes + coque + vitesse + esquives")}</small>
        </span>
        <strong>
          {best
            ? t("Record ·") + " " + best + " pts"
            : t("Prime unique ·") + " " + dailyPrize + " CR"}
        </strong>
        <ArrowRight size={19} />
      </button>
      <div className="legacy">
        <small>
          <Warehouse size={18} />
          {" " + t("Talents du pilote　/　Héritage")}
        </small>
        <span>
          {bank.extracts} extraction{bank.extracts === 1 ? "" : "s"}
          {"　·　"}
          {bank.wins}
          {" " + t("victoire")}
          {bank.wins === 1 ? "" : "s"}
        </span>
        <div className="trial-links">
          <button
            className="range-link pursuit-link"
            onClick={() => train("pursuit")}
          >
            <Navigation size={16} />
            {t("Poursuite")}
          </button>
          <button
            className="range-link siphon-link"
            title={t("Siphon sous le feu")}
            onClick={() => train("salvage")}
          >
            <Magnet size={16} />
            {t("Siphon")}
          </button>
          <button
            className="range-link jam-link"
            title={t("Brouillage de Manta")}
            onClick={() => train("jam")}
          >
            <RadioTower size={16} />
            {t("Brouillage")}
          </button>
          <button
            className="range-link repair-link"
            title={t("Réparation sous le feu")}
            onClick={() => train("repair")}
          >
            <HeartPulse size={16} />
            {t("Réparation")}
          </button>
          <button
            className="range-link phase-link"
            onClick={() => train("phase")}
          >
            <Shield size={16} />
            {t("Esquive laser")}
          </button>
          <button className="range-link" onClick={() => train("base")}>
            <Crosshair size={16} />
            {t("Stand de tir")}
          </button>
        </div>
      </div>
      <TalentStrip bank={bank} open={open} />
    </>
  );
}
export function Expedition({
  train,
  training,
  strafe,
  inspect,
  abilityKey,
  assist,
  run,
  bank,
  report,
  flightReturn,
  prioritiesKey,
  chooseReturn,
  store,
  exit,
  settle,
  invest,
  again,
}: Props) {
  const t = useText();
  const [confirm, setConfirm] = useState(false);
  const [seed, setSeed] = useState(roll);
  const [editing, edit] = useState<Craft>();
  const [crew, team] = useState(false);
  const [docked, dock] = useState(false);
  const [school, open] = useState<number | null>(null);
  useEffect(() => {
    if (training) return;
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
  }, [school, docked, editing, crew, training]);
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
        train={train}
        abilityKey={abilityKey}
        bank={bank}
        invest={invest}
        initial={school}
        back={() => open(null)}
      />
    );
  const patrol = report?.run.path.at(-1)?.blockade !== undefined;
  const score = report?.score ? scoreParts(report.run) : undefined;
  const level = run?.path.length ?? 0;
  const chooseCard = run?.phase === "choice";
  const stake = run && !run.day && level ? stakes(run, bank) : undefined;
  const extra = stake?.fee ?? 0;
  return (
    <div className={"expedition " + (!run && !report ? "hangar" : "")}>
      <div className="deck">
        <div className="expbar">
          <button onClick={exit}>
            <ArrowLeft size={17} /> {run ? t("Suspendre") : t("Menu principal")}
          </button>
          <small>
            <Orbit size={19} />{" "}
            {flightReturn
              ? t(stars[flightReturn.systems[0]].name)
              : run || report
                ? (run ?? report!.run).day
                  ? t("Défi ·") + " " + (run ?? report!.run).day
                  : t("Graine") + " " + (run ?? report!.run).seed
                : t("Station Khepri")}
          </small>
          <small>
            <Coins size={18} />
            {bank.credits}
            {" " + t("CR à quai")}
          </small>
        </div>
        {report ? (
          <div
            className={
              "brief result" +
              (report.run.day ? " daily-result" : "") +
              (flightReturn ? " returning" : "")
            }
          >
            <small>
              {t("Bilan de vol　/")}{" "}
              {report.run.day
                ? t("Défi du jour")
                : (report.run.path.at(-1)?.ace ??
                  (report.run.path.at(-1)?.sentinel
                    ? "Solis"
                    : report.run.path.length + " " + t("sur 5")))}
            </small>
            <h1>
              {patrol
                ? !report.patrolDelta
                  ? t("Convoi indisponible")
                  : report.outcome === "lost"
                    ? t("Fret saisi")
                    : t("Passage sécurisé")
                : report.run.day
                  ? report.outcome === "lost"
                    ? t("Défi manqué")
                    : t("Défi réussi")
                  : report.run.path.at(-1)?.mandate
                    ? report.outcome === "lost"
                      ? t("Interception manquée")
                      : t("Noyau récupéré")
                    : report.outcome === "lost"
                      ? t("Expédition perdue")
                      : report.run.path.at(-1)?.sentinel
                        ? t("Zénith vaincu")
                        : report.outcome === "win"
                          ? t("Gardien vaincu")
                          : t("Extraction réussie")}
            </h1>
            <p>
              {report.run.kills}
              {" " + t("cibles détruites　·") + "　"}
              {Math.floor(report.run.time / 60)} min{" "}
              {Math.floor(report.run.time % 60)}
              {" " + t("s de vol")}
            </p>
            {!!report.run.recoveredSkills?.length && (
              <p className="found">
                {report.outcome === "lost"
                  ? t("Archives perdues")
                  : t("Compétences débloquées")}{" "}
                ·{" "}
                {report.run.recoveredSkills
                  .map((id) => t(skills[id].name))
                  .join(" · ")}
              </p>
            )}
            {report.paxBonus && (
              <p className="found">
                {t("Pax · Colis livré ·") + " "}
                {report.paxBonus}
                {" " + t("CR inclus dans le total")}
              </p>
            )}
            {report.run.parcel === "saisi" && (
              <p className="found">{t("Pax · Colis saisi · Aucune prime")}</p>
            )}
            {report.outcome === "lost" &&
              report.run.parcel &&
              report.run.parcel !== "saisi" && (
                <p className="found">
                  {t("Pax · Colis perdu · Prime non assurée")}
                </p>
              )}
            {report.reward && (
              <p className="found">
                {t("Noor · Journal restauré ·") + " "}
                {report.reward}
                {report.reward === "Horizon M"
                  ? " " + t("en stock")
                  : " " + t("supplémentaires")}
              </p>
            )}
            {report.outcome === "lost" && report.run.relayLog && (
              <p className="found">
                {t("Journal perdu · Retourne au relais avec Noor.")}
              </p>
            )}
            {report.wreck && (
              <p className="found">
                {t("Épave de") + " "}
                {report.wreck.name} · {report.wreck.credits}
                {" " + t("CR à retrouver en expédition")}
              </p>
            )}
            {report.run.salvage && (
              <p className="found">
                {report.outcome === "lost"
                  ? t("Épave toujours en dérive")
                  : t("Épave extraite ·") +
                    " " +
                    report.run.salvage +
                    " " +
                    t("CR inclus")}
              </p>
            )}
            {patrol ? (
              report.patrolDelta && (
                <>
                  <strong>
                    {report.outcome === "lost"
                      ? t("Six minerais saisis · Aucun paiement")
                      : t("Tessa · 120 CR à l’arrivée à Nacre")}
                  </strong>
                  <p>{reputationText(report.patrolDelta, t)}</p>
                </>
              )
            ) : report.run.day ? (
              <>
                <strong>
                  {report.score} pts · +{report.income}
                  {" " + t("CR à quai")}
                </strong>
                <p>
                  {score && (
                    <>
                      Routes {report.run.cargo}
                      {" " + t("· Coque +")}
                      {score.hull}
                      {" " + t("· Vitesse +")}
                      {score.speed}
                      {score.dodge > 0 && " " + t("· Esquive +") + score.dodge}
                      <br />
                    </>
                  )}
                  {t("Record local ·") + " "}
                  {bank.records?.[report.run.day] ?? 0} pts{"　/　"}
                  {report.income
                    ? t("Prime du jour versée")
                    : bank.records?.[report.run.day]
                      ? t("Prime déjà versée")
                      : t("Prime disponible à la première réussite")}
                </p>
                <DailyStats report={report} />
              </>
            ) : report.run.path.at(-1)?.mandate ? (
              <p>
                {report.outcome === "lost"
                  ? t("Mandat annulé ·") +
                    " " +
                    reputationText(bank.pacts?.history[0]?.delta ?? "", t)
                  : t(
                      "Choisis le destinataire du noyau au quai pour toucher la prime.",
                    )}
              </p>
            ) : (
              <>
                <strong>
                  +{report.income}
                  {" " + t("CR à quai")}
                </strong>
                <p>
                  {report.outcome === "lost"
                    ? t("L’assurance couvre") +
                      " " +
                      insurance(bank) +
                      " " +
                      t("% de ta cargaison. Perte de") +
                      " " +
                      (report.run.cargo - report.income) +
                      " CR."
                    : t("Toute ta cargaison a été mise à l’abri.")}{" "}
                  {t(
                    "Les modules temporaires ont été démontés. Ton héritage reste acquis.",
                  )}
                </p>
              </>
            )}
            <SectorLog run={report.run} />
            {flightReturn && (
              <div className="return-route">
                <small>
                  <Waypoints size={16} />
                  {flightReturn.handover
                    ? t("Retour au quai")
                    : t("Reprise du vol")}
                </small>
                <div>
                  {flightReturn.systems.map((id, i) => (
                    <span key={id} style={{ color: stars[id].color }}>
                      {i > 0 && <ArrowRight size={16} />} {t(stars[id].name)}
                    </span>
                  ))}
                  {flightReturn.site && <span>· {t(flightReturn.site)}</span>}
                </div>
                {flightReturn.handover === "mission" && (
                  <span>
                    {t("Rapporte ton relevé au panneau des missions.")}
                  </span>
                )}
              </div>
            )}
            <div className="return-actions">
              <button className="engage" onClick={again}>
                {flightReturn ? t("Retour au secteur") : t("Retour au hangar")}{" "}
                <ArrowRight size={18} />
              </button>
              {report.run.day && (
                <button
                  className="choose-return"
                  onClick={() => store(retryDaily(report))}
                >
                  <Orbit size={17} />
                  {t("Rejouer ce défi")}
                </button>
              )}
              {!!flightReturn?.count && (
                <button className="choose-return" onClick={chooseReturn}>
                  <kbd>{prioritiesKey}</kbd>
                  {t("Changer d’objectif")} · {flightReturn.count}
                </button>
              )}
            </div>
          </div>
        ) : run ? (
          <>
            <div className="runline">
              <div>
                <small>
                  {run.day
                    ? t("Noyau") +
                      " " +
                      (level + 1) +
                      " / " +
                      dailyLength +
                      " " +
                      t("· Extraction automatique")
                    : chooseCard
                      ? t("Niveau 0") +
                        (level + 1) +
                        "　" +
                        t("/　Module temporaire")
                      : t("Secteur 0") +
                        (level + 1) +
                        "　/　" +
                        t(zones[level])}
                </small>
                <h1>
                  {chooseCard ? t("Choisis un module") : t("Choisis ta route")}
                </h1>
              </div>
              <div className="cargo">
                <small>
                  {craftOf(run.craft).name}
                  {run.crew && " · " + roster[run.crew].name} ·{" "}
                  {run.day ? "Routes" : t("En soute")}
                </small>
                <strong>
                  {run.cargo} {run.day ? "pts" : "CR"}
                </strong>
                <span>
                  {t("Coque") + " "}
                  {Math.ceil(run.hull)} %　·　Missiles × {run.missiles}
                </span>
                {stake && (
                  <span className="stake">
                    {t("En cas de destruction")} · −{stake.atRisk} CR
                  </span>
                )}
              </div>
            </div>
            <Contract run={run} bank={bank} store={store} strafe={strafe} />
            {run.parcel === "saisi" && level <= 2 && (
              <div className="found">
                {t("Pax · Colis saisi · Ton butin reste en soute.")}
              </div>
            )}
            {extra > 0 && !(level === 1 && !chooseCard) && (
              <div className="found">
                {t("Pax · Colis à bord · +")}
                {extra}
                {" " + t("CR à l’extraction · Prime non assurée")}
              </div>
            )}
            {run.salvage && (
              <div className="found">
                {t("Épave en soute · +")}
                {run.salvage}
                {" " + t("CR à l’extraction")}
              </div>
            )}
            {run.relayLog && (
              <div className="found">
                {t("Noor · Journal en soute · Extrais-le pour recevoir")}{" "}
                {relayReward(bank)}
              </div>
            )}
            {!!run.recoveredSkills?.length && (
              <div className="found">
                {t("⬡ À extraire ·")}{" "}
                {run.recoveredSkills
                  .map((id) => t(skills[id].name))
                  .join(" · ")}
              </div>
            )}
            {chooseCard && run.path.at(-1)?.nadir && (
              <div className="found">
                {t("Nadir vaincu · Prime incluse")} +{nadirBonus} CR
              </div>
            )}
            {chooseCard && run.path.at(-1)?.manta && (
              <div className="found">
                {t("Manta vaincue · Prime incluse")} +{mantaBonus} CR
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
                          t(tiers[c.tier]) +
                          " · +" +
                          strength(c) +
                          t(modules[c.id].effect)
                        }
                      >
                        <Diamond size={12} />
                        {t(modules[c.id].name)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span>
                    {t(
                      "Un seul module par niveau. Les synergies s’activent par paire.",
                    )}
                  </span>
                )}
              </div>
              {run.day ? (
                <span>
                  {run.storms && !chooseCard
                    ? t("Onde · Décale-toi avec") +
                      " " +
                      strafe +
                      " " +
                      t("pour éviter l’impact")
                    : t(
                        "Bonus final · Coque restante + 1 pt par seconde sous 3 min",
                      )}
                </span>
              ) : stake ? (
                <button className="engage" onClick={() => settle(false)}>
                  {t("Extraire") + " "}
                  {stake.extract} CR <ArrowRight size={18} />
                </button>
              ) : (
                <span>
                  {assist}
                  {" " + t("· Guidage　/　Clic gauche · Tir")}
                </span>
              )}
            </div>
            <div className="abort">
              {confirm ? (
                <>
                  <span>
                    {run.day ? (
                      t("Abandonner cette tentative sans marquer de points ?")
                    ) : (
                      <>
                        {t("Abandonner ce vol et perdre") + " "}
                        {100 - insurance(bank)}
                        {" " + t("% du butin, les archives")}
                        {extra
                          ? " " + t("et la prime de Pax")
                          : " " + t("et tout journal en soute")}{" "}
                        ?
                      </>
                    )}
                  </span>
                  <button onClick={() => setConfirm(false)}>
                    {t("Annuler")}
                  </button>
                  <button onClick={() => settle(true)}>{t("Confirmer")}</button>
                </>
              ) : (
                <button onClick={() => setConfirm(true)}>
                  {t("Abandonner le vol")}
                </button>
              )}
            </div>
          </>
        ) : (
          <Hangar
            train={train}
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
