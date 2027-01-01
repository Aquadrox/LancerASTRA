import { Mastery } from "./Mastery";
import { useText } from "./language";
import { useState, type CSSProperties } from "react";
import {
  ChevronsUp,
  Crosshair,
  Shield,
  Orbit,
  RadioTower,
  Compass,
  ScanLine,
  ShieldPlus,
  Wind,
  Focus,
  Radar,
  Timer,
  Bomb,
  Activity,
  Wrench,
  BatteryCharging,
  MoveHorizontal,
  Rocket,
  Radio,
  Magnet,
  Umbrella,
  Zap,
  HeartPulse,
  Ghost,
  SatelliteDish,
  Recycle,
  Check,
  LockKeyhole,
  ArrowRight,
  Hexagon,
  ArrowLeft,
  Coins,
} from "lucide-react";
import {
  skillInfo,
  trees,
  price,
  buy,
  equip,
  has,
  learned,
  rankOf,
  skills,
  specialize,
  pathCost,
} from "../flight/talents";
import type { Legacy } from "../flight/expedition";
import "./talents.css";

const emblems = [Crosshair, Shield, Wind, RadioTower, Compass];
const glyphs = [
  [ScanLine, Timer, Bomb, Zap],
  [ShieldPlus, Activity, Wrench, HeartPulse],
  [ChevronsUp, BatteryCharging, MoveHorizontal, Ghost],
  [Focus, Rocket, Radio, SatelliteDish],
  [Radar, Magnet, Umbrella, Recycle],
];
const colors = ["#ff9859", "#64ded5", "#73c5ff", "#c6a1ff", "#f6cb70"];
const tone = (id: number) => ({ "--tree": colors[id] }) as CSSProperties;
const indexOfEquipped = (bank: Legacy) =>
  trees.findIndex((treeItem) => treeItem.skill === bank.equipped);
type Props = {
  train: (mode: import("../flight/talents").Variant) => void;
  bank: Legacy;
  abilityKey: string;
  invest: (b: Legacy) => void;
};
export function TalentStrip({
  bank,
  open,
}: {
  bank: Legacy;
  open: (id: number) => void;
}) {
  const t = useText();
  return (
    <div className="talent-strip">
      {trees.map((treeItem, i) => {
        const Icon = emblems[i];
        const equipped = indexOfEquipped(bank) === i;
        return (
          <button key={treeItem.name} style={tone(i)} onClick={() => open(i)}>
            <span>
              <Icon size={20} />
              {t(treeItem.name)}
            </span>
            <div>
              {equipped
                ? t(skillInfo(treeItem.skill, bank).name) + " " + t("· Équipée")
                : learned(bank, treeItem.skill)
                  ? t(skills[treeItem.skill].name) + " " + t("· Prête")
                  : t(treeItem.root) + " · " + rankOf(bank, i) + "/4"}
              <ArrowRight size={15} />
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function Talents({
  train,
  bank,
  abilityKey,
  invest,
  initial,
  back,
}: Props & { initial: number; back: () => void }) {
  const t = useText();
  const [variants, compare] = useState(false);
  const [id, select] = useState(initial);
  const [node, inspect] = useState(learned(bank, trees[id].skill) ? 3 : 0);
  const tree = trees[id],
    rank = rankOf(bank, id);
  const known = learned(bank, tree.skill);
  const equipped = bank.equipped === tree.skill;
  const active = skillInfo(tree.skill, bank);
  const nodes = [
    { name: tree.root, effect: tree.effect },
    ...tree.paths,
    active,
  ];
  const owned = [rank > 0, ...tree.paths.map((p) => has(bank, p.id)), known];
  const locked = [false, !rank, !rank, !known];
  const path = node === 1 || node === 2 ? tree.paths[node - 1] : null;
  const cost = node === 0 ? price(rank) : pathCost;
  const done = node === 0 ? rank >= 4 : node === 3 ? equipped : owned[node];
  const disabled = done || locked[node] || (node !== 3 && bank.credits < cost);
  const action = () => {
    if (disabled) return;
    invest(
      path
        ? specialize(bank, path.id)
        : node === 3
          ? equip(bank, tree.skill)
          : buy(bank, id),
    );
  };
  const state = done
    ? node === 0
      ? t("Rang maximal")
      : node === 3
        ? t("Équipée")
        : t("Acquis")
    : locked[node]
      ? t("Verrouillé")
      : node === 3
        ? t("Équiper")
        : (node === 0 ? t("Rang") + " " + (rank + 1) : t("Débloquer")) +
          " · " +
          cost +
          " CR";
  const Detail = glyphs[id][node];
  return (
    <div className="expedition academy" style={tone(id)}>
      <div className="deck">
        <div className="expbar">
          <button onClick={back}>
            <ArrowLeft size={17} />
            {t("Retour au hangar")}
          </button>
          <small>
            <Orbit size={18} />
            {" " + t("Station Khepri")}
          </small>
          <small>
            <Coins size={18} />
            {bank.credits}
            {" " + t("CR à quai")}
          </small>
        </div>
        <div className="tree-title">
          <div>
            <small>{t("Héritage permanent")}</small>
            <h1>{t("Talents du pilote")}</h1>
          </div>
          <div>
            <small>{t("Compétence active")}</small>
            <span>
              {bank.equipped
                ? t(skillInfo(bank.equipped, bank).name)
                : t("Aucune")}{" "}
              <kbd>{abilityKey}</kbd>
            </span>
          </div>
        </div>
        <div className="disciplines">
          {trees.map((treeItem, i) => {
            const Icon = emblems[i];
            return (
              <button
                key={treeItem.name}
                aria-pressed={i === id}
                style={tone(i)}
                onClick={() => {
                  compare(false);
                  select(i);
                  inspect(learned(bank, treeItem.skill) ? 3 : 0);
                }}
              >
                <Icon size={19} />
                {t(treeItem.name)}
              </button>
            );
          })}
        </div>
        {variants && (tree.skill === "rupture" || tree.skill === "phase") ? (
          <Mastery
            skill={tree.skill}
            train={train}
            bank={bank}
            abilityKey={abilityKey}
            invest={invest}
            back={() => compare(false)}
          />
        ) : (
          <div className="school">
            <div className="constellation">
              <svg
                className="tracks"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                fill="none"
                aria-hidden="true"
              >
                {[-1, 1].map((sign, i) => (
                  <g key={sign}>
                    <path
                      className={rank ? "powered" : ""}
                      d={`M50 14 V27 H${50 + sign * 28} V46`}
                    />
                    <path
                      className={rank >= 2 && owned[i + 1] ? "powered" : ""}
                      d={`M${50 + sign * 28} 46 V64 H50 V81`}
                    />
                  </g>
                ))}
              </svg>
              {nodes.map(({ name }, i) => {
                const Icon = glyphs[id][i];
                return (
                  <button
                    key={name}
                    onClick={() => inspect(i)}
                    aria-pressed={node === i}
                    className={
                      "trait n" +
                      i +
                      (owned[i] ? " obtained" : "") +
                      (locked[i] ? " sealed" : "")
                    }
                  >
                    <span>
                      <Icon />
                      {owned[i] ? (
                        <Check />
                      ) : locked[i] ? (
                        <LockKeyhole />
                      ) : null}
                    </span>
                    <strong>
                      {t(name)}
                      {i === 0 ? " · " + rank + "/4" : ""}
                    </strong>
                  </button>
                );
              })}
            </div>
            <div className="dossier">
              <small>
                <Detail size={24} />
                {node === 3
                  ? t("Compétence active")
                  : node === 0
                    ? t("Talent de base")
                    : t("Spécialisation")}
              </small>
              <h2>{t(nodes[node].name)}</h2>
              <p>{t(nodes[node].effect)}</p>
              <div className="condition">
                {node === 0
                  ? t(
                      "Le premier rang ouvre les deux spécialisations. Elles peuvent se cumuler.",
                    )
                  : node === 3
                    ? known
                      ? (bank.archives?.includes(tree.skill)
                          ? t("Archive extraite.") + " "
                          : t("Talent maîtrisé.") + " ") +
                        t("Une utilisation par secteur avec") +
                        " " +
                        abilityKey +
                        "."
                      : t(tree.root) +
                        " " +
                        t(
                          "au rang 2 et une spécialisation, ou une archive à extraire en expédition.",
                        )
                    : t("Prérequis ·") +
                      " " +
                      t(tree.root) +
                      " " +
                      t("au rang 1.")}
              </div>
              <button className="engage" onClick={action} disabled={disabled}>
                {locked[node] ? (
                  <LockKeyhole size={17} />
                ) : done ? (
                  <Check size={17} />
                ) : (
                  <ArrowRight size={17} />
                )}
                {state}
              </button>
              {node === 3 &&
                (tree.skill === "rupture" || tree.skill === "phase") && (
                  <button
                    className="variant-open"
                    onClick={() => compare(true)}
                  >
                    {t("Comparer les variantes")} <ArrowRight size={17} />
                  </button>
                )}
              {!done && !locked[node] && node !== 3 && cost > bank.credits && (
                <div className="shortfall">
                  {t("Il manque") + " "}
                  {cost - bank.credits} CR
                </div>
              )}
            </div>
          </div>
        )}
        {!variants && (
          <div className="archive-hint">
            <Hexagon size={17} />
            {t(
              "Les archives violettes débloquent directement une compétence après extraction.",
            )}
          </div>
        )}
      </div>
    </div>
  );
}
