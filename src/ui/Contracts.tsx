import { Itinerary, type Routing } from "./Itinerary";
import { AccordPanel } from "./Accord";
import type { Side } from "../flight/accord";
import {
  useText,
  sectorText,
  reputationText,
  requirementText,
} from "./language";
import { escortRoutes, type EscortRoute } from "../flight/escortRoutes";
import { useState } from "react";
import {
  Radio,
  Shield,
  Package,
  Crosshair,
  ArrowUpRight,
  ChevronRight,
  Check,
} from "lucide-react";
import {
  book,
  briefs,
  chapters,
  capsuleCount,
  standing,
  lock,
  houses,
  factions,
  bonus,
  atTarget,
  objectiveFor,
  result,
  impact,
  signed,
  type PactID,
} from "../flight/pacts";
import { cargo } from "../flight/atlas";
import {
  docks,
  type Port,
  portName,
  type Goal,
  station,
} from "../flight/missions";
import type { ShipState } from "../flight/model";
import type { Legacy, Run } from "../flight/expedition";
export type PactAction =
  | { action: "pledge"; side: Side }
  | { action: "mediate" }
  | { action: "accept"; id: PactID; route?: EscortRoute; shortcut?: boolean }
  | { action: "launch" | "drop" }
  | { action: "guide"; shortcut?: boolean }
  | { action: "resolve"; index: 0 | 1 };
export type ContractProps = {
  s: ShipState;
  b: Legacy;
  suspended?: Run;
  onPact: (a: PactAction) => void;
};
const icons = {
  Sauvetage: Radio,
  Escorte: Shield,
  Contrebande: Package,
  Prime: Crosshair,
};
export function Listing({
  b,
  id,
  select,
  selected,
  path = "direct",
}: {
  path?: EscortRoute;
  b: Legacy;
  id: PactID;
  select: () => void;
  selected: boolean;
}) {
  const t = useText();
  const m = briefs(b)[id],
    Icon = icons[m.kind];
  return (
    <button
      className={m.chapter ? "chapter" : ""}
      onClick={select}
      aria-pressed={selected}
    >
      <Icon size={17} />
      <span>
        <small>
          {m.chapter
            ? "Fracture " + m.chapter + "/" + chapters.length + " · "
            : ""}
          {t(m.kind)} · {t(houses[m.employer][0])}
        </small>
        {t(m.title)}
      </span>
      <b>
        {b.pacts?.active?.id === id
          ? t("En cours")
          : Math.max(...m.choices.map((v) => v.pay)) +
            bonus(b, m) +
            (m.kind === "Escorte" ? escortRoutes[path].extra : 0) +
            " CR"}
      </b>
    </button>
  );
}
export function ContractDetail({
  s,
  b,
  suspended,
  id,
  onPact,
  active,
  path,
  choose,
  routing,
}: {
  routing: Routing;
  id: PactID;
  active: boolean;
  path: EscortRoute;
  choose: (path: EscortRoute) => void;
} & ContractProps) {
  const [confirm, set] = useState<0 | 1 | "drop">();
  const t = useText();
  const m = briefs(b)[id],
    a = active ? b.pacts?.active : undefined,
    h = houses[m.employer][0],
    ready = !!a?.ready;
  const goal = objectiveFor(m, ready),
    shortcut = routing.shortcut(goal.star);
  const there = atTarget(s, m, ready),
    chase = m.kind === "Prime" && !ready;
  const decide = there && !chase && (ready || m.kind === "Contrebande");
  const reason = active
    ? chase && suspended
      ? "Termine l’expédition en cours."
      : chase && cargo(s)
        ? "Vide ta soute pour intercepter la cible."
        : ""
    : lock(s, b, m, suspended);
  const tip =
    m.kind === "Sauvetage"
      ? (a ? (a.rescued ?? 0) + " / " + capsuleCount + " · " : "") +
        t(
          "À l’anomalie, synchronise les trois capsules dans la bande claire. Un raté élargit la zone.",
        )
      : id === "janus"
        ? t(
            "Au mirage, élimine la garde puis Janus. Évite les salves puis le laser. Rapporte son noyau.",
          )
        : m.kind === "Escorte"
          ? t(
              active && s.courier?.escort?.plan === undefined
                ? "Le guidage suit Mira. Maintiens le clic gauche pour repousser trois vagues."
                : "Le guidage suit Mira. Maintiens le clic gauche pour tirer. À chaque alerte, l’ordre conseillé à Iris est souligné.",
            )
          : m.kind === "Contrebande"
            ? t(
                active && s.haul?.kind === "sealed" && !s.haul.watch
                  ? "Six caisses. Sous 72 m/s près des passages, tu échappes au contrôle. À 100 % de détection, demi-prime et Ligue −1."
                  : "Six caisses. Contourne la patrouille ou reste à 72 m/s ou moins dans sa zone. À 100 %, demi-prime et Ligue −1 à la livraison.",
              )
            : t(
                "Rejoins l’anomalie, lance l’interception dans le journal et rapporte le noyau au quai.",
              );
  const isEscort = m.kind === "Escorte";
  const selected = escortRoutes[a?.route ?? path];
  const fee = a?.fee ?? bonus(b, m) + (isEscort ? selected.extra : 0);
  return (
    <article
      className={
        "dispatch-detail contract-detail" +
        (isEscort && !active ? " escort-offer" : "")
      }
    >
      <small>
        {m.chapter
          ? t("La Fracture") +
            " · " +
            t("Acte") +
            " " +
            m.chapter +
            " / " +
            chapters.length
          : t("Renouvelable")}
        　/　{t(m.kind)} · {t(h)} {signed(standing(b, m.employer))}
      </small>
      <h2>{t(m.title)}</h2>
      {!decide && <p>{t(m.story)}</p>}
      <Itinerary
        routing={routing}
        to={goal.star}
        label={sectorText(goal.label, t)}
      />
      {isEscort && !active && (
        <div
          role="group"
          aria-label={t("Itinéraire de Mira")}
          className="escort-routes"
        >
          {(["direct", "aurore"] as const).map((id) => {
            const option = escortRoutes[id];
            return (
              <button
                key={id}
                aria-pressed={path === id}
                onClick={() => choose(id)}
              >
                <span>
                  {path === id && <Check size={14} />}
                  {t(option.name)}
                </span>
                <small>
                  {option.duration} s · {option.waves.length} {t("vagues")}{" "}
                  {option.extra > 0 && <b>+{option.extra} CR</b>}
                </small>
              </button>
            );
          })}
        </div>
      )}
      {isEscort && active && a?.route && (
        <small className="accepted-route">
          {t(selected.name)} · {selected.duration} s · {selected.waves.length}{" "}
          {t("vagues")}
        </small>
      )}
      {!decide && (
        <p>
          {ready
            ? t("Objectif atteint. Rejoins le quai et choisis le destinataire.")
            : chase && there
              ? t("Rapporte le noyau après l’interception") +
                " · " +
                t(portName(m.from))
              : isEscort && !active
                ? t(
                    "Guidage actif au départ. Maintiens le clic gauche pour tirer.",
                  )
                : tip}
        </p>
      )}
      {a && s.haul?.kind === "sealed" && (
        <small>
          {t("Signature détectée")} · {Math.floor(s.haul.trace * 100)} %
          {s.haul.trace >= 1 && " · " + t("Demi-prime et Ligue −1 inclus")}
        </small>
      )}
      {decide ? (
        <strong>{t("À toi de décider")}</strong>
      ) : (
        <small>
          {t("À l’arrivée")} ·{" "}
          {fee ? t("Bonus") + " +" + fee + " CR" : t("deux issues")}
        </small>
      )}
      {([0, 1] as const).map((i) => {
        const v = m.choices[i],
          r = active ? result(s, b, i) : undefined;
        const summary = (
          <>
            <span>
              {t(v.text)}
              <small>{reputationText(r?.delta ?? impact(b, v).delta, t)}</small>
            </span>
            <b>{r?.pay ?? v.pay + fee} CR</b>
          </>
        );
        return decide ? (
          <button
            className="decision"
            key={i}
            aria-pressed={confirm === i}
            onClick={() => set(i)}
          >
            {summary}
            <ChevronRight size={16} />
          </button>
        ) : (
          <div className="decision" key={i}>
            {summary}
          </div>
        );
      })}
      {reason && <p className="caution">{requirementText(reason, t)}</p>}

      {typeof confirm === "number" && decide && (
        <p>{t(m.choices[confirm].after)}</p>
      )}
      <div className="log-actions">
        {!active && (
          <small>
            {t("Échec ou abandon")} · {t(h)} −1
          </small>
        )}
        {!active ? (
          <button
            className="take-job"
            disabled={!!reason}
            onClick={() =>
              onPact({
                action: "accept",
                shortcut,
                id,
                route: isEscort ? path : undefined,
              })
            }
          >
            {m.kind === "Sauvetage"
              ? t("Localiser les capsules")
              : m.kind === "Escorte"
                ? t("Escorter Mira")
                : m.kind === "Prime"
                  ? t("Prendre la prime")
                  : t("Charger les caisses")}
          </button>
        ) : confirm === "drop" ? (
          <>
            <button
              className="take-job"
              onClick={() => onPact({ action: "drop" })}
            >
              {t("Rompre ·")} {t(h)} −1
            </button>
            <button onClick={() => set(undefined)}>{t("Annuler")}</button>
          </>
        ) : (
          <>
            {decide ? (
              typeof confirm === "number" && (
                <button
                  className="take-job"
                  onClick={() => onPact({ action: "resolve", index: confirm })}
                >
                  {t("Confirmer le choix")}
                </button>
              )
            ) : chase && there ? (
              <button
                className="take-job"
                disabled={!!reason}
                onClick={() => onPact({ action: "launch" })}
              >
                {t("Intercepter")} {m.ace}
              </button>
            ) : (
              <button
                className="take-job"
                disabled={!!s.courier?.escort}
                onClick={() => onPact({ action: "guide", shortcut })}
              >
                {s.courier?.escort
                  ? t("Escorte en vol")
                  : m.kind === "Sauvetage" && !ready && there
                    ? t("Retour aux capsules")
                    : t("Tracer le cap")}
                <ArrowUpRight size={15} />
              </button>
            )}
            <button
              disabled={!!suspended?.path.at(-1)?.mandate}
              onClick={() => set("drop")}
            >
              {t("Rompre le contrat")}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
export function Diplomacy({
  b,
  s,
  fly,
  onPact,
}: ContractProps & {
  fly: (g: Goal) => void;
}) {
  const t = useText();
  const log = book(b),
    next = chapters[log.story.length],
    m = next && briefs(b)[next];
  return (
    <div className="dispatch">
      <div className="requests">
        {factions.map((h) => {
          const value = standing(b, h),
            [name, tech, repair] = houses[h];
          return (
            <article className="standing" key={h}>
              <small>
                {t(name)}　{signed(value)} / 10　·　
                {value < 0
                  ? t("Méfiance")
                  : value >= 5
                    ? t("Allié")
                    : value >= 2
                      ? t("Partenaire")
                      : t("Neutre")}
              </small>
              <div className="ticks">
                {Array.from({ length: 12 }, (_, i) => (
                  <i
                    key={i}
                    className={
                      i < 2 && value < 0 && i >= 2 + value
                        ? "red"
                        : i >= 2 && i < value + 2
                          ? "on"
                          : ""
                    }
                  />
                ))}
              </div>
              <span>
                {value >= 2 ? "✓" : "+2 ·"} {t(tech)}
              </span>
              <p>{t(repair)}</p>
            </article>
          );
        })}
      </div>
      <article className="dispatch-detail">
        <AccordPanel
          b={b}
          s={s}
          fly={fly}
          mine={home("mine")}
          onPact={onPact}
        />
        <small>
          {t("La Fracture")} · {log.story.length} / {chapters.length}
        </small>
        <h2>{m ? t(m.title) : t("La Fracture · Épilogue")}</h2>
        {m ? (
          <p>
            {t("Acte")} {m.chapter} · {t(portName(m.from))}.{" "}
            {t(
              "Retrouve la suite de la campagne dans les offres de la station.",
            )}
          </p>
        ) : (
          <p>{t(log.story.at(-1)?.after ?? "")}</p>
        )}
        {m && !log.active && station(s) !== m.from && (
          <button
            className="take-job"
            disabled={!!s.courier?.escort}
            onClick={() => fly(home(m.from))}
          >
            {t("Cap sur")} {t(portName(m.from))} <ArrowUpRight size={14} />
          </button>
        )}
        {log.story[2] && <p>{t(log.story[2].after)}</p>}
        {log.story.map((x) => (
          <p className="story-line" key={x.id}>
            <Check size={14} /> {t(x.title)} · {t(x.decision)}
          </p>
        ))}
        <div className="legs">{t("Conditions des contrats")}</div>
        <p>
          {t(
            "Sous zéro, la faction suspend les offres renouvelables. La Ligue et les Forges majorent aussi leurs prix de 3 CR par unité. La campagne et les livraisons de secours restent accessibles.",
          )}
        </p>
        <p>
          {t(
            "À +2, services et contrats réservés. À +5, prime de fidélité de 35 CR. Les gains sont plafonnés à 10 et les pertes à −2.",
          )}
        </p>
      </article>
    </div>
  );
}

function home(port: Port) {
  const [star, index] = docks[port];
  return { star, index, label: portName(port) };
}
