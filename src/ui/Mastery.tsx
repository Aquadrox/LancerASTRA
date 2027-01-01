import { useContext, useState, type CSSProperties } from "react";
import {
  Magnet,
  Rocket,
  ShieldPlus,
  RadioTower,
  Waves,
  WifiOff,
  ArrowLeft,
  Check,
  Crosshair,
  Flame,
  HeartPulse,
  Wrench,
  Activity,
  Hourglass,
  LockKeyhole,
  Snowflake,
  Shield,
  Ghost,
  Sparkles,
  Zap,
} from "lucide-react";
import type { Legacy } from "../flight/expedition";
import {
  ruptureModes,
  siphonModes,
  jamModes,
  repairModes,
  masteries,
  type MasterySkill,
  masteryCost,
  ownsMastery,
  learned,
  assignVariant,
  phaseModes,
  type Variant,
} from "../flight/talents";
import { useText, LanguageContext } from "./language";
import "./rupture.css";

const icons = {
  base: Zap,
  burst: Crosshair,
  sustain: Snowflake,
  phase: Shield,
  refract: Sparkles,
  veil: Ghost,
  salvage: Magnet,
  capacitor: ShieldPlus,
  stock: Rocket,
  jam: RadioTower,
  purge: Waves,
  silence: WifiOff,
  repair: HeartPulse,
  patch: Wrench,
  weave: Activity,
};
function RecoveryChart({
  hull,
  shield,
  seconds,
}: {
  hull: number;
  shield: number;
  seconds: number;
}) {
  const t = useText();
  return (
    <svg
      className="window-chart"
      viewBox="0 0 196 66"
      role="img"
      aria-label={t("Coque et bouclier restaurés sur six secondes")}
    >
      {Array.from({ length: 7 }, (_, i) => {
        const ratio = seconds ? i / seconds : 1;
        return (
          <g key={i} transform={`translate(${i * 28 + 3},52)`}>
            <rect y="-48" width="21" height="48" fill="#90b0c11a" />
            <rect
              y={-hull * ratio * 0.65}
              width="21"
              height={hull * ratio * 0.65}
              fill="#75efb8"
            />
            <rect
              y={-(hull + shield) * ratio * 0.65}
              width="21"
              height={shield * ratio * 0.65}
              fill="#63bcff"
            />
          </g>
        );
      })}
      <text x="8" y="65">
        0
      </text>
      <text x="96" y="65">
        3
      </text>
      <text x="193" y="65" textAnchor="end">
        6 s
      </text>
    </svg>
  );
}
// Common time and power scales let the pilot compare the three firing windows.
function WindowChart({
  seconds,
  bonus = 75,
}: {
  seconds: number;
  bonus?: number;
}) {
  const width = seconds * 32,
    top = 52 - bonus * 0.35;
  return (
    <svg className="window-chart" viewBox="0 0 196 66" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d={`M${2 + i * 32} 4V57`}
          stroke="#93afcb44"
          strokeDasharray="2 3"
        />
      ))}
      <path d="M2 52H194" stroke="#90b0c1" />
      <path
        d={`M2 52V${top}h${width}V52`}
        fill="currentColor"
        fillOpacity=".14"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx={width + 2} cy={top} r="2.7" fill="currentColor" />
      <text x="2" y="65">
        0
      </text>
      <text x="98" y="65" textAnchor="middle">
        3
      </text>
      <text x="194" y="65" textAnchor="end">
        6 s
      </text>
    </svg>
  );
}
export function Mastery({
  skill,
  train,
  bank,
  invest,
  back,
  abilityKey,
}: {
  skill: MasterySkill;
  train: (mode: Variant) => void;
  bank: Legacy;
  invest: (b: Legacy) => void;
  back: () => void;
  abilityKey: string;
}) {
  const lang = useContext(LanguageContext);
  const t = useText(),
    current = masteries[skill].current(bank),
    paid = ownsMastery(bank, skill),
    known = learned(bank, skill);
  const unlock = {
    salvage: "Débloque Siphon dans l’arbre ou par une archive.",
    jam: "Débloque Brouillage dans l’arbre ou par une archive.",
    repair: "Débloque Nanoréparation dans l’arbre ou par une archive.",
    phase: "Débloque Déphasage dans l’arbre ou par une archive.",
    rupture: "Débloque Rupture dans l’arbre ou par une archive.",
  }[skill];
  const options = masteries[skill].options;
  const standard = options[0];
  const variants = {
    ...ruptureModes,
    ...phaseModes,
    ...repairModes,
    ...jamModes,
    ...siphonModes,
  };
  const [choice, preview] = useState<Variant>(current);
  const cost = choice !== standard && !paid ? masteryCost : 0;
  const selected = bank.equipped === skill && choice === current;
  const action = !known
    ? t("Verrouillé")
    : selected
      ? t("Équipée")
      : cost
        ? t("Acheter et équiper") + " · " + cost + " CR"
        : choice === current
          ? t("Équiper")
          : choice === standard
            ? t("Libérer le point")
            : t("Réaffecter et équiper");
  return (
    <div className="variants">
      <div className="variant-heading">
        <button onClick={back}>
          <ArrowLeft size={17} />
          {t("Retour à l’arbre")}
        </button>
        <button className="range-link" onClick={() => train(choice)}>
          <Crosshair size={16} />
          {t("Essayer gratuitement")}
        </button>
        <span>
          {paid
            ? current === standard
              ? t("1 point libre")
              : t("1 point affecté")
            : t("1 point") + " · " + masteryCost + " CR"}
        </span>
      </div>
      <div className="variant-list">
        {options.map((mode) => {
          const spec = variants[mode];
          const Icon = icons[mode];
          return (
            <button
              key={mode}
              className="variant"
              aria-pressed={mode === choice}
              style={{ "--accent": spec.color } as CSSProperties}
              onClick={() => preview(mode)}
            >
              <span>
                <Icon size={20} />
                {t(spec.name)}
                {mode === current && known && (
                  <Check size={18} aria-label={t("Choix actuel")} />
                )}
              </span>
              {"missiles" in spec ? (
                <>
                  <svg
                    className="window-chart"
                    viewBox="0 0 196 66"
                    aria-hidden="true"
                  >
                    <rect
                      x="4"
                      y="9"
                      width="188"
                      height="16"
                      rx="3"
                      fill="#233d53"
                    />
                    <rect
                      x="4"
                      y="9"
                      width={(188 * spec.shield) / 100}
                      height="16"
                      rx="3"
                      fill="#77cbff"
                    />
                    {Array.from({ length: 6 }, (_, i) => (
                      <rect
                        key={i}
                        x={4 + 32 * i}
                        y="37"
                        width="28"
                        height="16"
                        rx="3"
                        fill={i < spec.missiles ? "#ffad64" : "#3d3340"}
                      />
                    ))}
                  </svg>
                  <span>
                    <Shield color="#77cbff" />
                    {t("Bouclier")}
                    <strong>+{spec.shield}</strong>
                  </span>
                  <span>
                    <Rocket color="#ffad64" />
                    Missiles<strong>+{spec.missiles}</strong>
                  </span>
                  <span>
                    <Hourglass />
                    {t("Recharge")}
                    <strong>{t("Immédiate")}</strong>
                  </span>
                </>
              ) : "delay" in spec ? (
                <>
                  <svg
                    className="window-chart"
                    viewBox="0 0 196 66"
                    aria-hidden="true"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                      <path
                        key={i}
                        d={`M${i * 23 + 6} 5v44`}
                        stroke="#94afce44"
                      />
                    ))}
                    <path
                      d="M6 15h184 M6 38h184"
                      stroke="#293c52"
                      strokeWidth="8"
                    />
                    {spec.clear &&
                      (spec.delay ? (
                        <circle cx="6" cy="15" r="5" fill="#ff9dce" />
                      ) : (
                        <path
                          d={`M6 15h${23 * spec.seconds}`}
                          stroke="#ff9dce"
                          strokeWidth="8"
                        />
                      ))}
                    <path
                      d={`M6 38h${23 * spec.delay}`}
                      stroke="#ffd077"
                      strokeWidth="8"
                    />
                    <text x="4" y="64">
                      0
                    </text>
                    <text x="95" y="64">
                      4
                    </text>
                    <text x="194" y="64" textAnchor="end">
                      8 s
                    </text>
                  </svg>
                  <span>
                    <Waves color="#ff9dce" />
                    {t("Purge")}
                    <strong>
                      {!spec.clear
                        ? t("Aucune")
                        : spec.delay
                          ? t("Immédiate")
                          : spec.seconds + " s"}
                    </strong>
                  </span>
                  <span>
                    <Hourglass color="#ffd077" />
                    {t("Tirs retardés")}
                    <strong>+{spec.delay} s</strong>
                  </span>
                  <span>
                    <Zap />
                    {t("Lasers")}
                    <strong>{t(spec.delay ? "Coupés" : "Actifs")}</strong>
                  </span>
                </>
              ) : "hull" in spec ? (
                <>
                  <RecoveryChart
                    hull={spec.hull}
                    shield={spec.shield}
                    seconds={spec.seconds}
                  />
                  <span>
                    <Wrench color="#75efb8" />
                    {t("Coque")}
                    <strong>+{spec.hull}</strong>
                  </span>
                  <span>
                    <Shield color="#63bcff" />
                    {t("Bouclier")}
                    <strong>+{spec.shield}</strong>
                  </span>
                  <span>
                    <Hourglass />
                    {t("Durée")}
                    <strong>
                      {spec.seconds ? spec.seconds + " s" : t("Immédiate")}
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <WindowChart
                    seconds={spec.seconds}
                    bonus={"bonus" in spec ? spec.bonus : undefined}
                  />
                  {"shield" in spec ? (
                    <>
                      <span>
                        <Hourglass />
                        {t("Protection")}
                        <strong>{spec.seconds.toLocaleString(lang)} s</strong>
                      </span>
                      <span>
                        <Shield />
                        {t("Bouclier")}
                        <strong>+{spec.shield}</strong>
                      </span>
                      <span>
                        <Crosshair />
                        {t("Armes")}
                        <strong>
                          {t(spec.disarmed ? "Coupées" : "Actives")}
                        </strong>
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        <Crosshair />
                        {t("Dégâts")}
                        <strong>+{spec.bonus} %</strong>
                      </span>
                      <span>
                        <Hourglass />
                        {t("Durée")}
                        <strong>{spec.seconds.toLocaleString(lang)} s</strong>
                      </span>
                      <span>
                        <Flame />
                        {t("Chauffe par tir")}
                        <strong>
                          {spec.heat > 0 ? "+" : ""}
                          {spec.heat} %
                        </strong>
                      </span>
                    </>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
      <div className="variant-actions">
        <div aria-live="polite">
          <strong>
            {t(variants[choice].name)} · {t("Une utilisation par secteur avec")}{" "}
            {abilityKey}
          </strong>
          <div>
            {!known
              ? t(unlock)
              : cost > bank.credits
                ? t("Il manque") + " " + (cost - bank.credits) + " CR"
                : paid
                  ? t("Change de variante gratuitement au hangar.")
                  : t(
                      "Un seul achat pour les deux variantes. Changement gratuit.",
                    )}
          </div>
        </div>
        <button
          className="engage"
          disabled={selected || !known || cost > bank.credits}
          onClick={() => invest(assignVariant(bank, choice))}
        >
          {!known ? (
            <LockKeyhole size={16} />
          ) : selected ? (
            <Check size={16} />
          ) : null}
          {action}
        </button>
      </div>
    </div>
  );
}
