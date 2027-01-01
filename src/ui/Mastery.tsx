import { useContext, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Check,
  Crosshair,
  Flame,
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
  ruptureMode,
  masteryCost,
  ownsMastery,
  learned,
  assignVariant,
  phaseMode,
  phaseModes,
  type Variant,
} from "../flight/talents";
import { useText, LanguageContext } from "./language";
import "./rupture.css";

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
  skill: "rupture" | "phase";
  train: (mode: Variant) => void;
  bank: Legacy;
  invest: (b: Legacy) => void;
  back: () => void;
  abilityKey: string;
}) {
  const lang = useContext(LanguageContext);
  const t = useText(),
    phase = skill === "phase",
    current = phase ? phaseMode(bank) : ruptureMode(bank),
    paid = ownsMastery(bank, skill),
    known = learned(bank, skill);
  const standard = phase ? "phase" : "base";
  const options = phase
    ? (["phase", "refract", "veil"] as const)
    : (["base", "burst", "sustain"] as const);
  const variants = { ...ruptureModes, ...phaseModes };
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
          const Icon =
            mode === "phase"
              ? Shield
              : mode === "refract"
                ? Sparkles
                : mode === "veil"
                  ? Ghost
                  : mode === "base"
                    ? Zap
                    : mode === "burst"
                      ? Crosshair
                      : Snowflake;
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
                    <strong>{t(spec.disarmed ? "Coupées" : "Actives")}</strong>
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
              ? t(
                  phase
                    ? "Débloque Déphasage dans l’arbre ou par une archive."
                    : "Débloque Rupture dans l’arbre ou par une archive.",
                )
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
