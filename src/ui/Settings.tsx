import {
  Monitor,
  Joystick,
  SlidersHorizontal,
  AudioLines,
  Volume2,
  VolumeX,
  Play,
  ChevronRight,
} from "lucide-react";
import type { GameSettings } from "../flight/model";
import "./settings.css";
import { groups, presets, type Group } from "../flight/mix";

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
  openMixer,
}: {
  s: GameSettings;
  update: (fields: Partial<GameSettings>) => void;
  sound: () => void;
  openMixer: () => void;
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
        <div className="audio-tools">
          <button onClick={openMixer}>
            <AudioLines size={17} />
            Mixage audio
            <ChevronRight size={15} />
          </button>
          <label className="meter-option">
            <span>Afficher les FPS</span>
            <input
              type="checkbox"
              checked={s.fps}
              onChange={() => update({ fps: !s.fps })}
            />
          </label>
        </div>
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

const strips = {
  engine: ["Moteurs", "Réacteur et postcombustion"],
  combat: ["Armes", "Tirs, missiles et explosions"],
  alerts: ["Alertes", "Impacts reçus, alarmes et objectifs"],
};
const descriptions = {
  Équilibré: "Un moteur présent et des alertes audibles pendant les tirs.",
  Priorité: "Les alertes ressortent pendant les combats et les escortes.",
  Discret: "Tous les sons de vol sont atténués pour les longues sessions.",
};

export function Mixer({
  s,
  update,
  preview,
}: {
  s: GameSettings;
  update: (fields: Partial<GameSettings>) => void;
  preview: (group: Group) => void;
}) {
  const mix = s.mix ?? presets.Équilibré;
  const names = Object.keys(presets) as (keyof typeof presets)[];
  const profile = names.find((name) =>
    groups.every((group) => presets[name][group] === mix[group]),
  );
  return (
    <div className="mixer">
      <div className="master-strip">
        <button
          aria-label={s.muted ? "Activer le son" : "Couper le son"}
          onClick={() => update({ muted: !s.muted })}
        >
          {s.muted ? <VolumeX /> : <Volume2 />}
        </button>
        <label htmlFor="master">Volume général</label>
        <input
          id="master"
          type="range"
          min="0"
          max="100"
          value={s.volume}
          onChange={(e) => update({ volume: +e.target.value })}
        />
        <output>{s.muted ? "Muet" : s.volume + " %"}</output>
      </div>
      <Choices
        name="Profil audio"
        options={names}
        value={profile ?? ""}
        select={(name) => {
          if (name) update({ mix: presets[name] });
        }}
      />
      <p>
        {s.muted
          ? "Son coupé. Clique sur le haut-parleur pour réactiver l’écoute."
          : !s.volume
            ? "Monte le volume général pour écouter les sons."
            : profile
              ? descriptions[profile]
              : "Mixage personnalisé enregistré. Choisis un profil pour revenir aux réglages proposés."}
      </p>
      {groups.map((group) => {
        const [title, detail] = strips[group];
        return (
          <div className="mix-strip" key={group}>
            <label htmlFor={group}>
              {title}
              <small>{detail}</small>
            </label>
            <input
              id={group}
              aria-label={title}
              type="range"
              min="0"
              max="100"
              value={mix[group]}
              onChange={(e) =>
                update({ mix: { ...mix, [group]: +e.target.value } })
              }
            />
            <output>{mix[group]} %</output>
            <button
              aria-label={"Écouter · " + title}
              disabled={s.muted || !s.volume || !mix[group]}
              onClick={() => preview(group)}
            >
              <Play size={14} />
              Écouter
            </button>
          </div>
        );
      })}
    </div>
  );
}
