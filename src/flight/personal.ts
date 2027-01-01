import { plot, options } from "./atlas";
import { canEscort } from "./convoy";
import type { Specialist } from "./crew";
import {
  archivePay,
  archiveReward,
  canRead,
  echoes,
  finished,
  nextEcho,
} from "./echo";
import { relayReward, type Legacy, type Run } from "./expedition";
import { divert, market, ports, units, wreck, type Port } from "./freight";
import { canJoin, gates, remaining, reward } from "./lane";
import { docks, station, type Goal } from "./missions";
import type { Action, ShipState } from "./model";
import { fee, premium } from "./pax";
import { lastCall, rescuePay } from "./rescue";

export const stories = {
  yuna: "Yuna · Ligne de lumière",
  sol: "Sol · Une place à bord",
  lio: "Lio · Échos de l’Aurore",
  noor: "Noor · Dernier relais",
  pax: "Pax · Sous le radar",
} satisfies Record<Specialist, string>;
type Shortcut = "market" | "dock" | "lane" | "signal" | "port";
type Task = {
  place: string;
  hint: string;
  state?: "Prérequis" | "En cours" | "Mission terminée";
  progress?: [number, number];
  commands?: [Action, string, number?][];
  shortcut?: Shortcut;
  goal?: Goal;
  seconds?: number;
};
const done = "Mission terminée",
  active = "En cours",
  locked = "Prérequis";
const lane = "Liaison Khepri – Nacre";
const marketKey: [Action, string] = ["market", "Marché et contrats"];
const flight = "Expédition";
const destination = (from: Port) => ports[ports[from].to].name;
function portGoal(port: Port): Goal {
  return {
    star: "khepri",
    index: docks[port === "khepri" ? "outpost" : "forge"][1],
    label: ports[port].name,
  };
}

// Journal entries are projections of existing flight and profile state.
// No second mission ledger, and no reward or acceptance on inspection.
function expeditionTask(id: "noor" | "pax", b: Legacy, run?: Run): Task {
  if (id === "noor") {
    if (b.relayDelivered)
      return {
        place: flight,
        state: done,
        hint: "Journal restauré. J’ai enfin retrouvé les voix de mon équipe.",
      };
    if (run?.crew === "noor") {
      if (run.relayLog)
        return {
          place: flight,
          state: active,
          hint: "Journal en soute. Extrais-le avec le butin.",
        };
      if (run.phase === "combat" && run.path.at(-1)?.relay)
        return {
          place: flight,
          state: active,
          hint: "Reprends le combat et récupère le journal au relais avant de partir.",
        };
      if (!run.path.length)
        return {
          place: flight,
          state: active,
          hint: "Au premier saut, choisis la route à danger élevé. Récupère le journal après le combat.",
        };
    }
    return {
      place: flight,
      hint: "Embarque Noor au chantier avant une nouvelle expédition. Au premier saut, choisis la route à danger élevé.",
    };
  }

  if (b.paxPaid)
    return {
      place: flight,
      state: done,
      hint: "Les médicaments sont arrivés à la clinique de Nacre.",
    };
  if (!b.extracts)
    return {
      place: flight,
      state: locked,
      hint: "Reviens de la Fracture avec une extraction.",
    };
  if (run?.crew === "pax") {
    if (run.parcel === "saisi")
      return {
        place: flight,
        hint: "Colis saisi. Réessaie avec Pax lors d’une prochaine expédition.",
      };
    if (run.phase === "combat" && run.path.at(-1)?.passage)
      return {
        place: flight,
        state: active,
        hint: "Reprends le combat. Écarte-toi de la bande de contrôle avant la fin du décompte.",
      };
    if (premium(run, b))
      return {
        place: flight,
        state: active,
        hint:
          run.path.length === 1 && run.parcel === 1
            ? "Extrais le colis ou risque un second contrôle au prochain saut pour doubler la prime."
            : "Extrais le colis avec le butin pour toucher la prime.",
      };
    if (!run.path.length)
      return {
        place: flight,
        state: active,
        hint: run.passage
          ? "Colis chargé. Choisis ta route et évite le contrôle."
          : "Sur la carte de l’expédition, charge le colis avant le premier saut.",
      };
  }
  return {
    place: flight,
    hint: "Embarque Pax au chantier avant une nouvelle expédition. Charge le colis sur la carte avant le premier saut.",
  };
}

function task(s: ShipState, b: Legacy, id: Specialist, run?: Run): Task {
  if (id === "noor" || id === "pax") return expeditionTask(id, b, run);
  if (id === "yuna" && b.laneMapped)
    return {
      place: lane,
      state: done,
      hint: "La ligne est stable. Mes pilotes peuvent reprendre leurs rotations de nuit.",
    };
  if (id === "sol" && b.pilotRescued)
    return {
      place: lane,
      state: done,
      hint: "Ma sœur est rentrée. Iris l’a retrouvée grâce à toi. On vous doit une fière chandelle.",
    };
  if (id === "lio" && finished(b))
    return {
      place: lane,
      state: done,
      hint:
        b.survey === "rubis"
          ? "Lio a reçu les archives."
          : "Tu as vendu les archives de l’Aurore.",
    };
  const f = s.freight!,
    job = s.courier;
  if (job?.escort) {
    const r = job.escort.rescue;
    if (id !== "sol" || !r || job.mandate)
      return {
        place: lane,
        state: locked,
        hint: "Termine cette escorte avant de reprendre la liaison locale.",
      };
    const place = destination(job.from);
    switch (r.phase) {
      case "veille":
        return {
          place,
          state: active,
          hint: "Protège Mira jusqu’au SOS de Sol. Garde Iris disponible.",
        };
      case "appel":
        return {
          place,
          state: active,
          hint: "Sol signale une capsule. En vol, envoie Iris la secourir ou garde ton escorte.",
          seconds: Math.ceil(lastCall - job.elapsed),
          commands: [["ability", "Envoyer Iris"]],
        };
      case "secours":
        return {
          place,
          state: active,
          hint: "Iris récupère la pilote. Couvre Mira seul pendant le transfert.",
        };
      case "à bord":
        return {
          place,
          state: active,
          hint: "Pilote à bord. La prime de Sol est incluse si Mira arrive.",
        };
      case "clos":
        return {
          place,
          hint: "SOS terminé. Protège Mira et réessaie lors d’une autre escorte.",
        };
    }
  }
  if (s.haul)
    return {
      place: lane,
      state: locked,
      hint: "Termine le transport interstellaire avant de rejoindre la liaison locale.",
      commands: [["priorities", "Changer d’objectif"]],
    };
  const first = id !== "lio" && !b.deliveries;
  const from =
    id === "sol" && !first && !units(f) ? (b.mira ?? f.from) : f.from;
  if (s.abroad) {
    const goal = portGoal(f.phase === "offer" ? from : ports[f.from].to);
    return {
      place: goal.label,
      goal,
      shortcut: "port",
      state:
        (id === "lio" && b.survey) || (id === "yuna" && f.scans !== undefined)
          ? active
          : undefined,
      hint: "Reviens dans le système de Khepri. Rouvre cette fiche après le dernier saut pour reprendre la liaison.",
    };
  }
  if (id === "lio") return research(s, b);
  if (id === "sol" && !first) return rescue(s, b, from);
  if (first) {
    const loaded = !!units(f);
    return {
      place: loaded ? destination(f.from) : ports[f.from].name,
      state: locked,
      hint: "Livre toi-même un lot local entre Khepri et Nacre. Les livraisons de Mira ne comptent pas.",
      shortcut:
        s.nav || f.detour
          ? "lane"
          : f.phase === "offer" && s.dockable
            ? "market"
            : undefined,
      commands:
        f.phase === "free"
          ? [["cycle", "Revoir le contrat"]]
          : [
              [
                "dock",
                loaded
                  ? f.phase === "trade"
                    ? "Vendre le lot"
                    : "Livrer la cargaison"
                  : "Accepter et charger",
              ],
            ],
    };
  }
  return calibration(s);
}

function research(s: ShipState, b: Legacy): Task {
  const f = s.freight!;
  const signal = f.detour && f.echo ? f.echo : nextEcho(s, b);
  const progress: [number, number] = [
    b.survey === "localisée" ? 2 : b.survey ? 1 : 0,
    2,
  ];
  if (!signal && !f.discovered)
    return {
      place: lane,
      state: locked,
      hint: "Cherche un signal de détresse à mi-chemin entre les quais. Tu peux voyager à vide.",
      shortcut: s.nav ? "lane" : undefined,
      commands: f.phase === "offer" ? [["cycle", "Voyager à vide"]] : undefined,
    };
  const place = signal ? echoes[signal].name : wreck.name;
  if (s.nav || !f.detour)
    return {
      place,
      progress,
      state: b.survey || f.detour ? active : undefined,
      shortcut: "signal",
      hint: signal
        ? "Reprends les recherches. Les relevés et ta cargaison restent acquis."
        : "Rejoins l’épave et fouille-la pour retrouver les traces du laboratoire.",
    };
  if (!f.echo)
    return {
      place,
      state: active,
      hint: "Approche à moins de 95 m et ralentis sous 35 m/s.",
      commands: [["dock", "Fouiller l’épave"]],
    };
  if (f.echo === "cache")
    return {
      place,
      state: active,
      progress,
      hint: "À moins de 95 m et sous 35 m/s, choisis à qui remettre les archives.",
      commands: [
        ["dock", "Confier à Lio"],
        ["weapon", "Vendre", archivePay],
      ],
    };
  return {
    place: echoes[f.echo].name,
    state: active,
    progress,
    hint: canRead(s)
      ? "Lecture possible en vol"
      : "Passe à moins de 135 m de la balise. Tu peux la lire en vol.",
    commands: [["dock", "Relever le signal"]],
  };
}

function rescue(s: ShipState, b: Legacy, from: Port): Task {
  const f = s.freight!,
    job = s.courier;
  if (job)
    return {
      place: destination(job.from),
      state: locked,
      hint: job.paused
        ? "Mira attend ton ordre. Relance son trajet puis retrouve-la à destination."
        : "Mira est en route. Attends son arrivée avant de proposer une escorte.",
      commands: [
        [
          s.nav ? "atlas" : "market",
          s.nav ? "Carte stellaire" : "Marché et contrats",
        ],
      ],
    };
  if (f.phase === "free" && f.scans && !b.laneMapped)
    return {
      place: destination(f.from),
      state: locked,
      hint: "Termine le calibrage de Yuna au quai avant de rejoindre Mira.",
      commands: [["dock", "S’amarrer"]],
      shortcut: s.nav || f.detour ? "lane" : undefined,
    };
  if (units(f))
    return {
      place: destination(f.from),
      state: locked,
      hint: "Livre ton fret local avant de proposer une escorte.",
      shortcut: s.nav || f.detour ? "lane" : undefined,
      commands: [
        ["dock", f.phase === "trade" ? "Vendre le lot" : "Livrer la cargaison"],
      ],
    };
  const place = ports[from].name;
  if (!market(b, from).stock)
    return {
      place,
      state: locked,
      hint: "Le quai de Mira est à sec. Termine une livraison locale pour renouveler les stocks.",
    };
  if (canEscort(s, b))
    return {
      place,
      shortcut: "market",
      hint: "Au marché, choisis Escorter. Au SOS de Sol, envoie Iris et protège Mira.",
      commands: [marketKey, ["ability", "Envoyer Iris"]],
    };
  const atPort = station(s) === (from === "khepri" ? "outpost" : "forge");
  if (atPort && s.nav && options(s, b).some((o) => o.job === "dock"))
    return {
      place,
      shortcut: "dock",
      hint: "Ouvre le quai puis retrouve Mira au marché.",
      commands: [marketKey],
    };
  if (f.detour)
    return {
      place,
      shortcut: "lane",
      hint: "Reprends la liaison pour retrouver Mira au quai.",
    };
  return {
    place,
    shortcut: "port",
    goal: portGoal(from),
    hint: "Rejoins le quai de Mira à vide. Ouvre le quai puis le marché pour proposer une escorte.",
  };
}

function calibration(s: ShipState): Task {
  const f = s.freight!;
  const place = destination(f.from),
    progress: [number, number] = [f.scans ?? 0, gates.length];
  if (s.nav || f.detour)
    return {
      place: f.phase === "offer" ? ports[f.from].name : place,
      progress,
      state: f.scans !== undefined ? active : undefined,
      shortcut: "lane",
      hint:
        f.scans === gates.length
          ? "Amarre-toi à destination pour recevoir la prime."
          : "Reprends la liaison puis active la voie avant le prochain anneau.",
    };
  if (f.phase === "offer")
    return {
      place: ports[f.from].name,
      hint: "Pars à vide ou charge du fret. Active la voie avant le premier anneau.",
      commands: [
        ["cycle", "Voyager à vide"],
        ["wing", "Voie rapide"],
      ],
    };
  if (f.scans === gates.length || remaining(s) <= 0 || s.dockable)
    return {
      place,
      progress,
      state: active,
      hint:
        f.scans === gates.length
          ? "Amarre-toi à destination pour recevoir la prime."
          : "Anneau manqué. Termine le trajet et réessaie dans l’autre sens.",
      commands: [
        [
          "dock",
          f.phase === "free"
            ? "S’amarrer"
            : f.phase === "trade"
              ? "Vendre le lot"
              : "Livrer la cargaison",
        ],
      ],
    };
  return {
    place,
    progress,
    state: f.scans !== undefined ? active : undefined,
    hint: f.lane
      ? "Traverse les trois anneaux. Prépare une impulsion à chaque approche pour augmenter la prime."
      : canJoin(s)
        ? "Engage la voie avant le prochain anneau. Les impulsions sont facultatives."
        : "Reviens sur l’axe entre les quais, à plus de 350 m de la destination. Attends la fin de tout impact.",
    commands: f.lane ? [["weapon", "Impulsion"]] : [["wing", "Voie rapide"]],
  };
}

export function personal(s: ShipState, b: Legacy, id: Specialist, run?: Run) {
  const step = task(s, b, id, run);
  function prize() {
    if (
      step.state === done ||
      (id === "pax" && run?.crew === "pax" && run.parcel === "saisi")
    )
      return;
    switch (id) {
      case "yuna":
        return "+" + reward(s.freight!) + " CR";
      case "sol":
        return "+" + rescuePay + " CR";
      case "lio":
        return archiveReward(b);
      case "pax":
        return ((run && premium(run, b)) || fee(1)) + " CR";
      case "noor":
        return relayReward(b);
    }
  }
  return { ...step, id, title: stories[id], prize: prize() };
}

// Restore the local target only. Never reset a trade order, scans or cargo
// by simulating an arrival, a beacon cycle or a docking interaction.
export function resumeLocal(s: ShipState, b: Legacy, signal: boolean) {
  const f = s.freight;
  if (!f || s.abroad || s.haul || !s.hull || s.courier?.escort) return false;
  if (signal && (f.salvaged ? !nextEcho(s, b) : !f.discovered)) return false;
  if (s.nav && !plot(s, b, -1)) return false;
  s.guidanceStop = undefined;
  return !!f.detour === signal || divert(s, b);
}
