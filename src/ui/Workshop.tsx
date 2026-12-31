import { useText, translate, workshopText } from "./language";
import { Presets } from "./Presets";
import { useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Coins,
  Check,
  Crosshair,
  Atom,
  Shell,
  LockKeyhole,
  Package,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { craftOf, hangar, type Craft } from "../flight/fleet";
import {
  part,
  partIds,
  slotIds,
  slots,
  limits,
  preview,
  workshopOf,
  install,
  type PartId,
  type Slot,
  inspectKit,
} from "../flight/equipment";
import { tune, type Legacy } from "../flight/expedition";
import { shotLife } from "../flight/combat";
import "./workshop.css";

const icons = { reactor: Atom, laser: Crosshair, cannon: Shell };
const colors = {
  laser: "#75e6ff",
  shell: "#ffcc75",
  ion: "#63ffc3",
  prism: "#c1a0ff",
  ruby: "#ff768f",
  siege: "#ff9867",
};
const tone = (id: PartId) => {
  const p = part(id);
  return {
    "--glow":
      p.slot === "reactor"
        ? p.connector === "M"
          ? "#ffb367"
          : "#6afce1"
        : colors[p.tint],
  } as CSSProperties;
};

// A sectional view of the selected component. The number of coils follows the output.
function Blueprint({ id }: { id: PartId }) {
  const p = part(id);
  const body = p.slot === "reactor";
  return (
    <svg viewBox="0 0 360 128" className="blueprint" aria-hidden="true">
      <defs>
        <linearGradient id="titanium" x2="0" y2="1">
          <stop stopColor="#e3f3ff" />
          <stop offset=".18" stopColor="#758da8" />
          <stop offset=".38" stopColor="#415574" />
          <stop offset=".41" stopColor="#213551" />
          <stop offset="1" stopColor="#0d1b32" />
        </linearGradient>
        <radialGradient id="bloom">
          <stop stopColor="currentColor" stopOpacity=".55" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d="M14 28V12H30M330 12H346V28M346 100V116H330M30 116H14V100M25 64H335"
        stroke="#8abbd857"
        fill="none"
        strokeDasharray="5 3"
      />
      <ellipse cx="180" cy="64" rx="157" ry="64" fill="url(#bloom)" />
      <g
        transform="rotate(-9 180 64)"
        fill="url(#titanium)"
        stroke="#09152b"
        strokeWidth="1"
      >
        {body ? (
          <>
            <path d="M50 46H90L115 30H241L278 44H310V84H278L241 98H115L90 82H50Z" />
            <rect
              x="95"
              y="46"
              width="172"
              height="36"
              rx="6"
              fill="currentColor"
            />
            {Array.from({ length: Math.round(p.output / 13) }, (_, i) => i).map(
              (_, i) => (
                <rect
                  key={i}
                  x={108 + (i * 145) / (Math.round(p.output / 13) - 1)}
                  y="27"
                  width="10"
                  height="74"
                  rx="4"
                />
              ),
            )}
            {[67, 84, 268, 285].map((x) => (
              <g key={x}>
                <rect x={x} y="35" width="13" height="58" rx="3" />
                <rect
                  x={x + 2}
                  y="45"
                  width="3"
                  height="38"
                  fill="currentColor"
                />
              </g>
            ))}
            <path d="M135 43H220L234 54V76L218 85H133L122 74V54Z" />
            <circle cx="179" cy="64" r="26" />
            <circle
              cx="179"
              cy="64"
              r="19"
              fill="#0c2532"
              stroke="currentColor"
            />
            <circle cx="179" cy="64" r="11" fill="currentColor" />
            <circle cx="179" cy="64" r="5" fill="#fff" stroke="none" />
          </>
        ) : (
          <>
            {(p.slot === "laser" ? [-15, 15] : [0]).map((y) => (
              <g key={y} transform={"translate(0 " + y + ")"}>
                <rect x="135" y="54" width="172" height="20" />
                <rect
                  x="194"
                  y="61"
                  height="5"
                  width="119"
                  fill="currentColor"
                />
                <rect x="262" y="50" width="37" height="28" rx="3" />
                {[191, 203, 215, 227, 239, 251, 289, 301].map((x) => (
                  <rect key={x} x={x} y="49" width="7" height="30" rx="2" />
                ))}
                <rect
                  x="307"
                  y="56"
                  width="8"
                  height="16"
                  fill="currentColor"
                />
              </g>
            ))}
            <path d="M42 43H77L93 30H158L191 44V83L163 97H86L69 85H42Z" />
            <path
              d="M69 53L91 41H156L177 52V74L158 86H94L69 76Z"
              fill="#14273f"
            />
            <path d="M111 49H152L166 56V71L152 78H109Z" />
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={"M" + (83 + i * 8) + " 54l-4 18"}
                stroke="currentColor"
                strokeWidth="4"
              />
            ))}
            <rect x="50" y="39" width="12" height="51" rx="3" />
            <rect x="118" y="59" width="40" height="8" fill="currentColor" />
          </>
        )}
      </g>
    </svg>
  );
}

const formats = ["fr-FR", "en-US"].map(
  (locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }),
);
function metrics(
  bank: Legacy,
  checked: NonNullable<ReturnType<typeof inspectKit>>,
  slot: Slot,
) {
  const mods = tune([], bank, checked),
    d = mods.drive;
  if (slot === "reactor")
    return [
      d.boostSpeed,
      d.capacity / d.costPerSecond,
      d.rechargePerSecond,
      d.cooldownSeconds,
    ];
  const gun = mods.guns[slot === "laser" ? 0 : 1];
  return [
    gun.damage * mods.damage * (slot === "laser" ? 2 : 1),
    mods.rate / gun.interval,
    gun.speed * shotLife,
    gun.heat * mods.heat,
  ];
}
const reactorRows = [
  ["Postcombustion", "m/s"],
  ["Autonomie", "s"],
  ["Recharge", "u/s"],
  ["Refroidissement", "s"],
];
const weaponRows = [
  ["Dégâts par salve", "pts"],
  ["Cadence", "/s"],
  ["Portée", "m"],
  ["Chauffe", "%"],
];
type Props = {
  bank: Legacy;
  initial: Craft;
  invest: (b: Legacy) => void;
  close: () => void;
};
export function Workshop({ bank, initial, invest, close }: Props) {
  const t = useText();
  const fmt = formats[Number(t === translate)];
  const [plans, toggle] = useState(false);
  const [craft, choose] = useState(initial);
  const [id, select] = useState<PartId>("prism");
  const [message, tell] = useState("");
  const w = workshopOf(bank),
    kit = w.kits[craft],
    cap = limits[craft];
  const item = part(id),
    slot = item.slot;
  const picks = partIds
    .filter((key) => part(key).slot === slot)
    .map((key) => ({ key, ...preview(bank, craft, key) }))
    .sort(
      (a, b) =>
        Number(!!a.check.problems.length) - Number(!!b.check.problems.length),
    );
  const {
    check,
    cost,
    old,
    reason,
    mounted,
    kit: next,
  } = preview(bank, craft, id);
  const before = metrics(bank, inspectKit(craft, kit)!, slot),
    after = metrics(bank, check, slot);
  const alternative = picks.find((x) => x.stock && !x.reason && !x.mounted);
  const upgrade =
    slot !== "reactor" && check.power > check.reactor.output
      ? partIds.find(
          (reactor) =>
            part(reactor).slot === "reactor" &&
            !inspectKit(craft, { ...next, reactor })?.problems.length &&
            !preview(bank, craft, reactor).check.problems.length,
        )
      : undefined;
  const gauges: [string, number, number, string][] = [
    [t("Puissance"), check.power, check.reactor.output, "MW"],
    [t("Masse"), check.mass, cap.mass, "t"],
    [t("Chaleur"), check.thermal, cap.thermal, "kW"],
  ];
  function pick(key: PartId) {
    select(key);
    tell("");
  }
  function confirm() {
    const result = install(bank, craft, id);
    if (result === bank) return;
    invest(result);
    tell(
      t(item.name) +
        " " +
        t("installé.") +
        " " +
        t(part(old).name) +
        " " +
        t("remis en stock."),
    );
  }
  return (
    <div className="expedition fitting" style={tone(id)}>
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={17} />
            {t("Retour au hangar")}
          </button>
          <small>
            <Wrench size={17} />
            {t("Chantier de Khepri")}
          </small>
          <small>
            <Coins size={18} />
            {bank.credits}
            {" " + t("CR à quai")}
          </small>
        </div>
        <div className="shop-title">
          <h1>{t("Atelier")}</h1>
          <button
            className="plan-toggle"
            aria-pressed={plans}
            onClick={() => {
              toggle(!plans);
              tell("");
            }}
          >
            {plans ? t("Catalogue") : t("Mes montages")}
          </button>
          <div className="hulls">
            {hangar(bank).map((c) => (
              <button
                key={c}
                aria-pressed={craft === c}
                onClick={() => {
                  choose(c);
                  pick(w.kits[c][slot]);
                }}
              >
                {craftOf(c).name}
                {(bank.craft ?? "vanguard") === c && (
                  <Check size={15} aria-label={t("Coque de départ")} />
                )}
              </button>
            ))}
          </div>
        </div>
        <div className="mounts">
          {slotIds.map((s) => {
            const Icon = icons[s];
            return (
              <button
                key={s}
                onClick={() => {
                  toggle(false);
                  pick(kit[s]);
                }}
                aria-pressed={!plans && slot === s}
              >
                <Icon size={24} />
                <span>
                  <small>{t(slots[s])}</small>
                  {t(part(kit[s]).name)}
                </span>
              </button>
            );
          })}
        </div>
        {plans ? (
          <Presets key={craft} craft={craft} bank={bank} invest={invest} />
        ) : (
          <div className="shop-grid">
            <div className="catalog">
              <small>
                {t("Catalogue　 /") + "　 "}
                {t(slots[slot])}
              </small>
              {picks.map(({ key, check, stock, mounted, cost }) => {
                const p = part(key);
                return (
                  <button
                    key={key}
                    style={tone(key)}
                    aria-pressed={id === key}
                    onClick={() => pick(key)}
                    className={check.problems.length ? "blocked" : ""}
                  >
                    <span>
                      {t(p.name)}
                      {check.problems.length > 0 && stock > 0 && (
                        <small className="blocked-stock">
                          {t("Stock ×") + " "}
                          {stock}
                        </small>
                      )}
                    </span>
                    <span>
                      {check.problems.length ? (
                        <>
                          <LockKeyhole size={13} />
                          {t("Incompatible")}
                        </>
                      ) : mounted ? (
                        <>
                          <Check size={14} />
                          {t("Installé")}
                        </>
                      ) : stock ? (
                        <>
                          <Package size={13} />
                          {t("Stock ×") + " "}
                          {stock}
                        </>
                      ) : cost ? (
                        cost + " CR"
                      ) : (
                        t("Indisponible")
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="part-preview">
              <div className="plate">
                <small>
                  {item.slot === "reactor"
                    ? t("Connecteur") + " " + item.connector
                    : t("Support") + " " + t(item.mount).toLowerCase()}
                </small>
                <span>{item.mass} t</span>
              </div>
              <Blueprint id={id} />
              <h2>{t(item.name)}</h2>
              <p>{t(item.description)}</p>
              <small>{t("Avec talents　 /　 Écart")}</small>
              {(slot === "reactor" ? reactorRows : weaponRows).map(
                ([label, unit], i) => {
                  const delta = after[i] - before[i];
                  return (
                    <div key={label} className="reading">
                      <span>{t(label)}</span>
                      <strong>
                        {fmt.format(after[i])} {unit}
                      </strong>
                      <span
                        className={
                          !delta
                            ? ""
                            : (i === 3 ? delta < 0 : delta > 0)
                              ? "gain"
                              : "loss"
                        }
                      >
                        {delta
                          ? (delta > 0 ? "+" : "") + fmt.format(delta)
                          : "—"}
                      </span>
                    </div>
                  );
                },
              )}
            </div>
            <div className="fit-review">
              <small>
                {t("Montage　 /") + "　 "}
                {craftOf(craft).name}
              </small>
              {gauges.map(([label, load, max, unit]) => (
                <div
                  key={label}
                  className={"fit-meter" + (load > max ? " loss" : "")}
                >
                  <div>
                    {t(label)}
                    <span>
                      {load} / {max} {unit}
                    </span>
                  </div>
                  <div>
                    <i
                      style={{ width: Math.min(100, (load / max) * 100) + "%" }}
                    />
                  </div>
                </div>
              ))}
              <div className="fit-info" aria-live="polite">
                {check.problems.length ? (
                  <>
                    <strong className="loss">
                      <TriangleAlert size={16} />
                      {" " + t("Incompatible")}
                    </strong>
                    {check.problems
                      .map((problem) => workshopText(problem, t))
                      .join(" ")}
                    {upgrade ? (
                      <button onClick={() => pick(upgrade)}>
                        {t("Réacteur compatible ·") + " "}
                        {t(part(upgrade).name)}
                        <ArrowRight size={14} />
                      </button>
                    ) : (
                      alternative && (
                        <button onClick={() => pick(alternative.key)}>
                          {t("En stock ·") + " "}
                          {t(part(alternative.key).name)}
                          <ArrowRight size={14} />
                        </button>
                      )
                    )}
                  </>
                ) : mounted ? (
                  <>
                    <strong className="gain">
                      <Check size={16} />
                      {t("Installé")}
                    </strong>
                    {message || t("Sélectionne une autre pièce pour comparer.")}
                  </>
                ) : (
                  <>
                    <strong>
                      {t(part(old).name)} <ArrowRight size={14} />{" "}
                      {t(item.name)}
                    </strong>
                    {workshopText(reason, t) ||
                      (cost
                        ? t("Solde après achat ·") +
                          " " +
                          (bank.credits - cost) +
                          " CR"
                        : t("Pièce en stock · Montage gratuit"))}
                  </>
                )}
              </div>
              <button className="engage" onClick={confirm} disabled={!!reason}>
                {mounted
                  ? t("Installé")
                  : check.problems.length
                    ? t("Montage impossible")
                    : cost
                      ? t("Acheter et monter ·") + " " + cost + " CR"
                      : t("Installer")}
                {!reason && <ArrowRight size={16} />}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
