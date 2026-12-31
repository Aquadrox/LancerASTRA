import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Wrench,
  Rotate3D,
  Check,
  Orbit,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import {
  craftOf,
  allCraft,
  prices,
  unlockHint,
  hangar,
  type Craft,
} from "../flight/fleet";
import { build, type Legacy } from "../flight/expedition";
import "./dock.css";

type Props = {
  buy: (id: Craft) => void;
  edit: (id: Craft) => void;
  bank: Legacy;
  inspect: (id?: Craft, dx?: number, dy?: number) => void;
  close: () => void;
  select: (id: Craft) => void;
};

function stats(id: Craft, bank: Legacy) {
  const spec = craftOf(id);
  const { drive, strafe } = build([], bank, id);
  return [
    spec.speed,
    Math.round((spec.turn * 180) / Math.PI),
    spec.strafe * strafe,
    spec.shield,
    drive.boostSpeed,
    Math.round((10 * drive.capacity) / drive.costPerSecond) / 10,
    drive.cooldownSeconds,
    spec.hold,
  ];
}
const labels = [
  ["Vitesse", "m/s"],
  ["Virage", "°/s"],
  ["Translation", "m/s"],
  ["Bouclier", "pts"],
  ["Postcombustion", "m/s"],
  ["Durée de poussée", "s"],
  ["Refroidissement", "s"],
  ["Soute", "unités"],
];
const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export function Dock({ buy, edit, bank, inspect, close, select }: Props) {
  const current = bank.craft ?? "vanguard";
  const [id, choose] = useState<Craft>(current);
  const drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    inspect(id);
    return () => inspect();
  }, [id, inspect]);
  const spec = craftOf(id);
  const values = stats(id, bank);
  const owned = hangar(bank).includes(id),
    price = prices[id];
  const comparison =
    id === current ? allCraft.find((other) => other !== id)! : current;
  const other = stats(comparison, bank);
  return (
    <div className="expedition drydock">
      <div className="deck">
        <div className="expbar">
          <button onClick={close}>
            <ArrowLeft size={17} />
            Retour au hangar
          </button>
          <small>
            <Orbit size={18} />
            Chantier de Khepri · {bank.credits} CR
          </small>
          <button
            disabled={!owned}
            className="dock-edit"
            onClick={() => edit(id)}
          >
            <Wrench size={16} /> Atelier · {craftOf(id).name}
          </button>
        </div>
        <div className="dock-grid">
          <div className="specs">
            <small>
              {spec.code}　 /　 {spec.role}
            </small>
            <h1>{spec.name}</h1>
            <p>{spec.detail}</p>
            <div className="comparison">
              Avec tes talents{" "}
              <span>Écart avec {craftOf(comparison).name}</span>
            </div>
            {labels.map(([label, unit], i) => {
              const delta = values[i] - other[i];
              return (
                <div key={label} className="measure">
                  <span>{label}</span>
                  <strong>
                    {number.format(values[i])} {unit}
                  </strong>
                  <span
                    className={
                      delta === 0
                        ? ""
                        : (i === 6 ? delta < 0 : delta > 0)
                          ? "better"
                          : "worse"
                    }
                  >
                    {delta > 0 ? "+" : ""}
                    {number.format(delta)}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="dock-view">
            <div
              role="img"
              aria-label={"Vue 3D · " + spec.name}
              className="inspect"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { x: e.clientX, y: e.clientY };
              }}
              onLostPointerCapture={() => (drag.current = null)}
              onPointerMove={(e) => {
                if (!drag.current) return;
                inspect(
                  id,
                  e.clientX - drag.current.x,
                  e.clientY - drag.current.y,
                );
                drag.current = { x: e.clientX, y: e.clientY };
              }}
            />
            <div className="drag-tip">
              <Rotate3D size={18} />
              Glisse pour faire pivoter
              <button
                aria-label="Recentrer la vue"
                onClick={() => {
                  inspect();
                  inspect(id);
                }}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
        <div className="fleet-row">
          {allCraft.map((key) => {
            const f = craftOf(key);
            return (
              <button
                key={key}
                aria-label={f.code + " · " + f.name + " · " + f.role}
                title={
                  hangar(bank).includes(key) ? "En flotte" : unlockHint(key)
                }
                data-locked={!hangar(bank).includes(key)}
                aria-pressed={id === key}
                onClick={() => choose(key)}
              >
                <span>
                  <small>
                    {f.code}　/　{f.role}
                  </small>
                  {f.name}
                  {!hangar(bank).includes(key) && " ⋄"}
                </span>
                {current === key && (
                  <Check size={18} aria-label="Vaisseau sélectionné" />
                )}
              </button>
            );
          })}
          {!owned ? (
            <button
              className="engage"
              disabled={!price || price > bank.credits}
              onClick={() => buy(id)}
            >
              {price ? "Acheter · " + price + " CR" : unlockHint(id)}
            </button>
          ) : (
            <button className="engage" onClick={() => select(id)}>
              {id === current ? "Conserver" : "Choisir"}{" "}
              {id === "orage" || id === "alcyon" || id === "astre"
                ? "l’" + spec.name
                : "le " + spec.name}
              <ArrowRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
