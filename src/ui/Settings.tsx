import { Monitor, Joystick, SlidersHorizontal } from "lucide-react";
import type { GameSettings } from "../flight/model";
import "./settings.css";

function Choices<T extends string>({
  name,
  options,
  value,
  select,
}: {
  name: string;
  options: readonly T[];
  value: T;
  select: (v: T) => void;
}) {
  return (
    <div className="switch" role="group" aria-label={name}>
      {options.map((v) => (
        <button key={v} aria-pressed={value === v} onClick={() => select(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}
export function Settings({
  s,
  update,
  sound,
}: {
  s: GameSettings;
  update: (fields: Partial<GameSettings>) => void;
  sound: () => void;
}) {
  return (
    <div className="settings">
      <div>
        <h3>
          <Monitor /> Image et son
        </h3>
        <label>Qualité graphique</label>
        <Choices
          name="Qualité graphique"
          options={["Auto", "Éco", "Standard", "Ultra"] as const}
          value={s.quality}
          select={(quality) => update({ quality })}
        />
        <p>
          {
            {
              Auto: "La résolution suit la fluidité du vol.",
              Éco: "Résolution à 60 %, ombres désactivées.",
              Standard: "Résolution native jusqu’à 1×, ombres actives.",
              Ultra: "Jusqu’à 2× sur écran haute densité.",
            }[s.quality]
          }
        </p>
        <label htmlFor="volume">
          Volume général <output>{s.muted ? 0 : s.volume} %</output>
        </label>
        <input
          id="volume"
          aria-label="Volume général"
          type="range"
          min="0"
          max="100"
          value={s.muted ? 0 : s.volume}
          onChange={(e) => update({ volume: +e.target.value, muted: false })}
          onPointerUp={sound}
        />
        <label className="meter-option">
          Afficher les FPS{" "}
          <input
            type="checkbox"
            checked={s.fps}
            onChange={() => update({ fps: !s.fps })}
          />
        </label>
      </div>
      <div>
        <h3>
          <Joystick /> Pilotage
        </h3>
        <label>Réponse aux virages</label>
        <Choices
          name="Réponse aux virages"
          options={["Souple", "Direct"] as const}
          value={s.handling}
          select={(handling) => update({ handling })}
        />
        <p>
          {s.handling === "Souple"
            ? "Virages progressifs, retour amorti."
            : "Rotation immédiate, sans inclinaison."}
        </p>
        <label htmlFor="sensitivity">
          Sensibilité souris{" "}
          <output>{Math.round(s.sensitivity * 100)} %</output>
        </label>
        <input
          id="sensitivity"
          aria-label="Sensibilité souris"
          type="range"
          min=".25"
          max="2"
          step=".05"
          value={s.sensitivity}
          onChange={(e) => update({ sensitivity: +e.target.value })}
        />
        <label>Guidage automatique</label>
        <Choices
          name="Guidage automatique"
          options={["Maintenir", "Une pression"] as const}
          value={s.toggleGuide ? "Une pression" : "Maintenir"}
          select={(v) => update({ toggleGuide: v === "Une pression" })}
        />
      </div>
      <div className="comfort">
        <h3>
          <SlidersHorizontal /> Confort
        </h3>
        <button
          title="Garde un champ de vision et une distance fixes, sans traînées de postcombustion."
          aria-pressed={!!s.stable}
          onClick={() => update({ stable: !s.stable })}
        >
          Caméra stable
        </button>
        <button
          title="Renforce les fonds du cockpit et les repères de visée."
          aria-pressed={!!s.contrast}
          onClick={() => update({ contrast: !s.contrast })}
        >
          Contraste renforcé
        </button>
      </div>
    </div>
  );
}
