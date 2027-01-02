import {
  cargo,
  network,
  stars,
  signals,
  surveyIndex,
  type System,
} from "./atlas";
import {
  docks,
  portName,
  station,
  plotGoal,
  waypoint,
  type Port,
} from "./missions";
import { createRun, type Run, type Legacy } from "./expedition";
import { market } from "./freight";
import { itinerary, escortRoutes, type EscortRoute } from "./escortRoutes";
import { ambushPlan } from "./ambush";
import { launchWing } from "./escort";
import { leaveLane } from "./lane";
import type { ShipState } from "./model";

export const houses = {
  league: [
    "Ligue",
    "Bouclier +1/s en navigation",
    "Livre des alliages à Khepri.",
  ],
  forge: ["Forges", "Refroidissement accéléré", "Livre des cellules à Nacre."],
  watch: [
    "Veilleurs",
    "Scanner à 180 m et accès à Tessa",
    "Livre les cellules de Khepri à Oris.",
  ],
  rebels: [
    "Déliés",
    "Sauf-conduit au blocus et brouillage des douanes",
    "Livre les secours du Voile à Umbra.",
  ],
} as const;
export type House = keyof typeof houses;
export const factions = Object.keys(houses) as House[];
export function standing(b: Legacy, h: House) {
  if (h === "league" || h === "forge")
    return market(b, h === "league" ? "khepri" : "nacre").trust;
  return network(b)[h];
}
type Verdict = {
  text: string;
  pay: number;
  gain: House;
  loss: House;
  after: string;
};
type Brief = {
  from: Port;
  employer: House;
  title: string;
  story: string;
  choices: [Verdict, Verdict];
  premium?: boolean;
  chapter?: number;
} & (
  | { kind: "Escorte"; to: "outpost" | "forge" }
  | { kind: "Contrebande"; to: Port }
  | { kind: "Sauvetage"; zone: System }
  | { kind: "Prime"; zone: System; ace: string }
);
const vote = (
  text: string,
  pay: number,
  gain: House,
  loss: House,
  after: string,
): Verdict => ({ text, pay, gain, loss, after });
const shelter = vote(
  "Cacher les passagers",
  165,
  "forge",
  "league",
  "Mira a caché les témoins sous les fours de Nacre. Ils te confient la seule copie intacte du registre.",
);
const warrant = vote(
  "Remettre la liste à la Ligue",
  205,
  "league",
  "forge",
  "Les quais de Nacre sont sous scellés. Un inspecteur a conservé les noms et t’a remis une copie expurgée.",
);
const relief = vote(
  "Distribuer les doses",
  225,
  "rebels",
  "watch",
  "Le dispensaire ouvre ses portes. Une survivante identifie le pilote qui revend les capsules de la Fracture.",
);
const customs = vote(
  "Livrer les codes aux Veilleurs",
  175,
  "watch",
  "rebels",
  "La douane a saisi les doses et localisé le receleur grâce à sa balise.",
);
const patrol = vote(
  "Honorer le mandat",
  220,
  "watch",
  "rebels",
  "La patrouille reprend la route. Les Déliés ont perdu un informateur.",
);
const ransom = vote(
  "Revendre le noyau",
  165,
  "rebels",
  "watch",
  "Le refuge efface les identités du noyau avant de le remettre en circulation.",
);
export type PactID =
  | "ferry"
  | "doses"
  | "truth"
  | "echoes"
  | "janus"
  | "outbound"
  | "inbound"
  | "masks"
  | "ice"
  | "passage"
  | "dust"
  | "veil"
  | "flare"
  | "polar";
export type RecordEntry = {
  id: PactID;
  title: string;
  choice?: 0 | 1;
  decision: string;
  after: string;
  pay: number;
  delta: string;
};
export type Pacts = {
  active?: {
    id: PactID;
    serial: number;
    fee: number;
    route?: EscortRoute;
    ready?: boolean;
    rescued?: number;
    retry?: number;
    pulseAt?: number;
  };
  serial: number;
  history: RecordEntry[];
  story: RecordEntry[];
};
export const book = (b: Legacy): Pacts =>
  b.pacts ?? { serial: 0, story: [], history: [] };
export const chapters: PactID[] = [
  "ferry",
  "doses",
  "truth",
  "echoes",
  "janus",
];
// Reuse narrative variants between HUD frames. Never key a branch on translated dialogue.
const variants = new Map<number, Record<PactID, Brief>>();
export function briefs(b: Legacy): Record<PactID, Brief> {
  const story = book(b).story;
  const leak = story[0]?.choice === 0;
  const aid = story[1]?.choice === 0;
  const open = story[2]?.choice === 0;
  const jam = story[3]?.choice === 0;
  const key =
    Number(leak) + 2 * Number(aid) + 4 * Number(open) + 8 * Number(jam);
  const known = variants.get(key);
  if (known) return known;
  const table: Record<PactID, Brief> = {
    ferry: {
      chapter: 1,
      kind: "Escorte",
      title: "Les noms effacés",
      from: "outpost",
      to: "forge",
      employer: "league",
      story:
        "Mira a repêché six rescapés de la Fracture. Le registre de la Ligue les déclare morts depuis trois ans. Protège son cargo jusqu’à Nacre.",
      choices: [shelter, warrant],
    },
    doses: {
      chapter: 2,
      kind: "Contrebande",
      title: "Le prix du silence",
      from: "forge",
      to: "refuge",
      employer: "forge",
      story:
        (leak
          ? "Les témoins reconnaissent les caisses de leur transport."
          : "L’inspecteur te charge de remonter la filière.") +
        " À Umbra, des familles attendent six doses d’un traitement interdit.",
      choices: [relief, customs],
    },
    truth: {
      chapter: 3,
      kind: "Prime",
      title: "La porte des disparus",
      from: "refuge",
      zone: aid ? "voile" : "oris",
      ace: aid ? "Vesper" : "Le Notaire",
      employer: aid ? "rebels" : "watch",
      story:
        (aid
          ? "La survivante a retrouvé Vesper dans les brumes."
          : "Les Veilleurs ont suivi le Notaire jusqu’aux mines.") +
        " Son noyau contient les coordonnées d’un passage dans la Fracture. Qui doit le contrôler ?",
      choices: [
        vote(
          "Ouvrir le passage",
          310,
          "rebels",
          "league",
          "Les familles traversent librement. Les Déliés ajoutent 40 CR à chaque contrat de contrebande réussi.",
        ),
        vote(
          "Sceller le passage",
          355,
          "league",
          "rebels",
          "La Ligue verrouille le corridor et ajoute 40 CR à chaque contrat de prime réussi.",
        ),
      ],
    },
    echoes: {
      chapter: 4,
      kind: "Sauvetage",
      title: "Les voix jumelles",
      from: "refuge",
      zone: open ? "voile" : "lyr",
      employer: open ? "rebels" : "league",
      story:
        (open
          ? "Trois capsules ont raté la traversée du passage libre. Leurs appels se mêlent aux brumes du Voile."
          : "Depuis le blocus, trois capsules dérivent dans les glaces de Lyr.") +
        (leak
          ? " Mira reconnaît les voix des six rescapés. Pourtant, ils sont tous à Nacre."
          : " L’inspecteur reconnaît six voix sur le registre des morts."),
      choices: [
        vote(
          "Brouiller la balise",
          285,
          "watch",
          "forge",
          "Les six voix sont des copies. Janus, la machine qui effaçait les noms, les utilise comme appâts. Les Veilleurs allongent de 35 % le délai de réarmement de Janus.",
        ),
        vote(
          "Décoder le blindage",
          245,
          "forge",
          "watch",
          "Les capsules ne contenaient que des voix copiées par Janus. Les Forges ont trouvé une faille dans son blindage. Janus perd 25 % de sa coque initiale.",
        ),
      ],
    },
    janus: {
      chapter: 5,
      kind: "Prime",
      title: "La dernière mémoire",
      from: "refuge",
      zone: "umbra",
      ace: "Janus",
      employer: jam ? "watch" : "forge",
      story:
        (aid
          ? "La survivante a fait taire les leurres."
          : "La douane a isolé le signal original.") +
        " Janus garde les identités volées près du trou noir. " +
        (jam
          ? "Brouillage actif · réarmement +35 %."
          : "Coque de Janus −25 %."),
      choices: [
        vote(
          "Rendre les noms aux familles",
          420,
          "rebels",
          "league",
          "Les six rescapés retrouvent leur identité. Mira fait voler des navettes de secours. En navigation, la coque se répare de 1 % par seconde après les impacts.",
        ),
        vote(
          "Fonder une escorte civile",
          475,
          "league",
          "rebels",
          "La Ligue délivre six nouvelles identités. Les rescapés escortent les convois de Mira. Les contrats d’escorte renouvelables rapportent 60 CR de plus.",
        ),
      ],
    },
    outbound: {
      kind: "Escorte",
      title: "Caravane de nuit",
      from: "outpost",
      to: "forge",
      employer: "league",
      story:
        "Des ouvriers en grève bloquent le terminal. Couvre Mira jusqu’à la raffinerie et décide qui recevra les batteries.",
      choices: [
        vote(
          "Soutenir les grévistes",
          150,
          "forge",
          "league",
          "Les ateliers de Nacre redémarrent.",
        ),
        vote(
          "Ravitailer la garnison",
          180,
          "league",
          "forge",
          "La Ligue a repris le terminal.",
        ),
      ],
    },
    inbound: {
      kind: "Escorte",
      title: "Acier sous embargo",
      from: "forge",
      to: "outpost",
      employer: "forge",
      story:
        "Ramène le blindage de Mira à Khepri. Les Forges et les douaniers se disputent le manifeste.",
      choices: [
        vote(
          "Valider le manifeste",
          175,
          "forge",
          "league",
          "Les Forges gardent leur permis.",
        ),
        vote(
          "Signaler les faux",
          140,
          "league",
          "forge",
          "La Ligue saisit les plaques clandestines.",
        ),
      ],
    },
    masks: {
      kind: "Contrebande",
      title: "Pavillons noirs",
      from: "outpost",
      to: "refuge",
      employer: "rebels",
      story:
        "Six transpondeurs volés doivent rejoindre le refuge. Cache tes émissions à l’approche du passage.",
      choices: [
        vote(
          "Livrer les fausses identités",
          205,
          "rebels",
          "league",
          "Six vaisseaux ont disparu du registre.",
        ),
        vote(
          "Activer les balises",
          125,
          "league",
          "rebels",
          "La Ligue suit désormais les faux signaux.",
        ),
      ],
    },
    ice: {
      kind: "Contrebande",
      title: "Sang froid",
      from: "ice",
      to: "mine",
      employer: "forge",
      story:
        "Des cristaux de Lyr voyagent sous une fausse licence. À Oris, les mineurs te proposeront de dénoncer les Forges.",
      choices: [
        vote(
          "Écouler les cristaux",
          280,
          "forge",
          "watch",
          "Les ateliers ont leur cargaison.",
        ),
        vote(
          "Dénoncer la filière",
          185,
          "watch",
          "forge",
          "Les Veilleurs ont invalidé la licence.",
        ),
      ],
    },
    passage: {
      kind: "Contrebande",
      title: "Les sans-papiers",
      from: "refuge",
      to: "solar",
      employer: "rebels",
      premium: true,
      story:
        "Six capsules de survie à passer à travers les contrôles. Les familles comptent sur ton silence.",
      choices: [
        vote(
          "Exfiltrer les familles",
          325,
          "rebels",
          "watch",
          "Le transport rejoint une colonie libre.",
        ),
        vote(
          "Déclarer les capsules",
          200,
          "watch",
          "rebels",
          "La douane interroge les passagers.",
        ),
      ],
    },
    dust: {
      kind: "Prime",
      title: "Dette de poussière",
      from: "mine",
      employer: "watch",
      zone: "oris",
      ace: "Mordant",
      story:
        "Un percepteur clandestin rackette la ceinture. La mine veut son noyau avant que les Déliés ne le rachètent.",
      choices: [patrol, ransom],
    },
    veil: {
      kind: "Prime",
      title: "Le courtier des brumes",
      from: "outpost",
      employer: "league",
      zone: "voile",
      ace: "Nadir",
      story:
        "La Ligue recherche un courtier disparu dans le Voile. Son escorte brouille les communications.",
      choices: [
        vote(
          "Transmettre les preuves",
          255,
          "league",
          "rebels",
          "Les comptes de Nadir sont gelés.",
        ),
        ransom,
      ],
    },
    flare: {
      kind: "Prime",
      title: "Érosion solaire",
      from: "solar",
      employer: "watch",
      zone: "solis",
      ace: "Périhélie",
      premium: true,
      story:
        "La garde rapprochée de Périhélie protège un canon de rupture. Hélios réclame le noyau.",
      choices: [
        { ...patrol, pay: 350 },
        { ...ransom, pay: 240 },
      ],
    },
    polar: {
      kind: "Prime",
      title: "Le brise-glace",
      from: "ice",
      employer: "forge",
      zone: "lyr",
      ace: "Iskra",
      story:
        "Iskra découpe les anneaux de Lyr pour le compte de la Ligue. Récupère sa boîte noire.",
      choices: [
        vote(
          "Publier le journal",
          210,
          "forge",
          "league",
          "Les Forges ont la preuve du sabotage.",
        ),
        vote(
          "Effacer les enregistrements",
          155,
          "league",
          "forge",
          "La Ligue a racheté ton silence.",
        ),
      ],
    },
  };
  variants.set(key, table);
  return table;
}
export const current = (b: Legacy) => {
  const a = b.pacts?.active;
  return a && briefs(b)[a.id];
};
export function offersAt(b: Legacy, port?: Port) {
  const table = briefs(b);
  return (Object.keys(table) as PactID[]).filter((id) => {
    const m = table[id];
    return (
      m.from === port && (!m.chapter || m.chapter === book(b).story.length + 1)
    );
  });
}
export function lock(s: ShipState, b: Legacy, m: Brief, suspended?: Run) {
  if (book(b).active) return "Termine le contrat en cours.";
  if (station(s) !== m.from) return "Rejoins " + portName(m.from) + ".";
  if (s.courier?.escort || cargo(s))
    return "Termine l’escorte ou vide ta soute.";
  if (m.kind === "Escorte" && s.courier) return "Attends le retour de Mira.";
  if (m.kind === "Prime" && suspended)
    return "Termine ton expédition avant de prendre une prime.";
  const min = m.premium ? 2 : 0;
  if (!m.chapter && standing(b, m.employer) < min)
    return (
      houses[m.employer][0] + " · " + min + " requis. " + houses[m.employer][2]
    );
  return "";
}
export function bonus(b: Legacy, m: Brief) {
  const ending = book(b).story[2]?.choice;
  return (
    (standing(b, m.employer) >= 5 ? 35 : 0) +
    (m.kind === "Escorte" && !m.chapter && book(b).story[4]?.choice === 1
      ? 60
      : 0) +
    ((m.kind === "Prime" && ending === 1) ||
    (m.kind === "Contrebande" && ending === 0)
      ? 40
      : 0)
  );
}
export function accept(
  s: ShipState,
  b: Legacy,
  id: PactID,
  suspended?: Run,
  route: EscortRoute = "direct",
  shortcut = false,
): Legacy {
  const m = briefs(b)[id];
  if (!m || !offersAt(b, station(s)).includes(id) || lock(s, b, m, suspended))
    return b;
  if (route !== "direct" && (route !== "aurore" || m.kind !== "Escorte"))
    return b;
  const log = book(b),
    serial = log.serial + 1;
  const fee = bonus(b, m) + escortRoutes[route].extra;
  const next = {
    ...b,
    network: b.network ?? {
      ...network(b),
      seed: Math.floor(Math.random() * 1e6) + 1,
    },
    pacts: {
      ...log,
      serial,
      active: { id, serial, fee, ...(m.kind === "Escorte" ? { route } : {}) },
    },
  };
  if (m.kind === "Escorte") {
    const from = m.from === "outpost" ? "khepri" : "nacre";
    s.nav = undefined;
    leaveLane(s);
    s.freight = {
      from,
      phase: "free",
      salvaged: s.freight?.salvaged,
      discovered: s.freight?.discovered,
    };
    s.courier = {
      from,
      units: 0,
      offset: 34,
      elapsed: 0,
      paused: false,
      fee: 0,
      mandate: serial,
    };
    s.courier.escort = launchWing(s.courier, s);
    s.courier.escort.route = route;
    s.courier.escort.plan = ambushPlan(serial, from, !!m.chapter);
    if (s.group) s.courier.escort.order = s.group.order;
    s.q.copyFromFloats(
      0,
      from === "nacre" ? 1 : 0,
      0,
      from === "khepri" ? 1 : 0,
    );
    s.throttle = s.bank = 0;
    s.vel.setAll(0);
    s.spin.setAll(0);
  } else {
    if (!plotGoal(s, next, { ...objectiveFor(m, false), shortcut })) return b;
    s.nav!.mandate = serial;
    if (m.kind === "Contrebande")
      s.haul = {
        kind: "sealed",
        fee: 0,
        trace: 0,
        quiet: false,
        watch: { origin: docks[m.from][1], destination: docks[m.to][0] },
      };
  }
  return next;
}
export function objectiveFor(m: Brief, ready: boolean) {
  if (m.kind === "Sauvetage" && !ready)
    return { star: m.zone, index: surveyIndex, label: signals[m.zone].name };
  if (m.kind === "Prime" && !ready)
    return { star: m.zone, index: surveyIndex, label: "Intercepter " + m.ace };
  const port = m.kind === "Prime" || m.kind === "Sauvetage" ? m.from : m.to;
  const [star, index] = docks[port];
  return { star, index, label: portName(port) };
}
export function decisionAt(s: ShipState, b: Legacy) {
  const a = b.pacts?.active,
    m = current(b);
  if (!a || !m || !atTarget(s, m, !!a.ready)) return;
  if (m.kind === "Sauvetage" && !a.ready) return "Synchroniser";
  if (m.kind === "Prime" && !a.ready) return "Lancer l’interception";
  if (a.ready || m.kind === "Contrebande") return "Choisir une issue";
}
export function atTarget(s: ShipState, m: Brief, ready: boolean) {
  if ((m.kind === "Prime" || m.kind === "Sauvetage") && !ready)
    return (
      s.nav?.system === m.zone && s.nav.index === surveyIndex && !!s.dockable
    );
  return (
    station(s) ===
    (m.kind === "Prime" || m.kind === "Sauvetage" ? m.from : m.to)
  );
}
// The same simulation clock drives the dial and the input window. A miss
// widens the next window, without losing any capsules or paying out early.
export const capsuleCount = 3;
export function visiblePods(s: ShipState, b?: Legacy) {
  const a = b?.pacts?.active;
  if (!b || a?.id !== "echoes" || a.ready || !s.nav) return;
  const m = briefs(b).echoes;
  if (m.kind === "Sauvetage" && m.zone === s.nav.system) return a.rescued ?? 0;
}
export function rescueDial(s: ShipState, b: Legacy) {
  const a = b.pacts?.active;
  if (a?.id !== "echoes" || a.ready || !atTarget(s, briefs(b).echoes, false))
    return;
  const count = a.rescued ?? 0,
    retry = a.retry ?? 0;
  const age = s.time - (a.pulseAt ?? 0);
  const phase = (age / (3.6 - count * 0.25)) % 1;
  const half = Math.min(0.5, 0.17 + retry * 0.11);
  const hit = Math.abs(phase - 0.5) <= half;
  return {
    count,
    phase,
    half,
    hit,
    retry,
    cooldown: a.pulseAt !== undefined && age < 0.45,
  };
}
export function synchronize(s: ShipState, b: Legacy): Legacy {
  const dial = rescueDial(s, b),
    log = book(b),
    a = log.active;
  if (!dial || !a || dial.cooldown) return b;
  const rescued = dial.count + Number(dial.hit);
  const ready = rescued === capsuleCount;
  if (ready) {
    const goal = objectiveFor(briefs(b).echoes, true);
    if (!plotGoal(s, b, goal)) return b;
    s.nav!.mandate = a.serial;
  }
  return {
    ...b,
    pacts: {
      ...log,
      active: {
        ...a,
        rescued,
        ready,
        pulseAt: s.time,
        retry: dial.hit ? 0 : dial.retry + 1,
      },
    },
  };
}
export function encounter(
  s: ShipState,
  b: Legacy,
  suspended?: Run,
): Run | undefined {
  const m = current(b),
    a = b.pacts?.active;
  if (
    !a ||
    !m ||
    m.kind !== "Prime" ||
    a.ready ||
    suspended ||
    cargo(s) ||
    !s.hull ||
    !atTarget(s, m, false)
  )
    return;
  const seed = (s.nav!.seed + 7919 * a.serial) >>> 0;
  const finale = a.id === "janus";
  return {
    ...createRun(seed, s.craft, b),
    fromRift: true,
    kit: s.kit,
    phase: "combat",
    path: [
      {
        mandate: a.serial,
        ace: m.ace,
        region: m.zone,
        name: stars[m.zone].name,
        formation: seed,
        angle: 0.6,
        danger: true,
        elite: !finale,
        count: m.premium ? 3 : 2,
        level: finale ? 1 : m.premium ? 2 : 0,
        boss: finale,
        janus: finale
          ? book(b).story[3].choice === 0
            ? "jam"
            : "breach"
          : undefined,
        credits: 0,
        anomaly: seed % 4,
      },
    ],
  };
}
function complete(b: Legacy, serial: number): Legacy {
  const p = book(b);
  if (!p.active || p.active.serial !== serial || p.active.ready) return b;
  return { ...b, pacts: { ...p, active: { ...p.active, ready: true } } };
}
export const signed = (n: number) => (n > 0 ? "+" : "") + n;
export function result(s: ShipState, b: Legacy, choice: 0 | 1) {
  const m = current(b),
    a = b.pacts?.active;
  if (!m || !a) return;
  const v = m.choices[choice];
  const exposed =
    m.kind === "Contrebande" && s.haul?.kind === "sealed" && s.haul.trace >= 1;
  const pay = Math.floor((v.pay + a.fee) * (exposed ? 0.5 : 1));
  const delta = impact(b, v, exposed);
  return { ...v, pay, ...delta };
}
export function impact(b: Legacy, v: Verdict, exposed = false) {
  return effects(b, { [v.gain]: 2, [v.loss]: -2 }, exposed);
}
export function effects(
  b: Legacy,
  changes: Partial<Record<House, number>>,
  exposed = false,
) {
  if (exposed) changes.league = (changes.league ?? 0) - 1;
  const economy = {
    khepri: { ...market(b, "khepri") },
    nacre: { ...market(b, "nacre") },
  };
  const n = { ...network(b) },
    lines: string[] = [];
  for (const h of factions) {
    if (!changes[h]) continue;
    const old = standing(b, h),
      value = Math.max(-2, Math.min(10, old + changes[h]!));
    if (h === "watch" || h === "rebels") n[h] = value;
    else economy[h === "league" ? "khepri" : "nacre"].trust = value;
    lines.push(houses[h][0] + " " + signed(value - old) + " → " + value);
  }
  return { economy, network: n, delta: lines.join(" · ") };
}
function finish(b: Legacy, entry: RecordEntry, chapter = false): Legacy {
  const p = book(b);
  return {
    ...b,
    credits: b.credits + entry.pay,
    pacts: {
      serial: p.serial,
      story: chapter ? [...p.story, entry] : p.story,
      history: [entry, ...p.history].slice(0, 8),
    },
  };
}
export function resolve(s: ShipState, b: Legacy, choice: 0 | 1): Legacy {
  const a = b.pacts?.active,
    m = current(b),
    v = result(s, b, choice);
  if (!m || !a || !v || !atTarget(s, m, !!a.ready)) return b;
  if (m.kind === "Contrebande") {
    if (s.haul?.kind !== "sealed") return b;
    s.haul = undefined;
  } else if (!a.ready) return b;
  const { economy, network, delta, pay, after, text } = v;
  return finish(
    { ...b, economy, network },
    { id: a.id, title: m.title, choice, decision: text, after, pay, delta },
    !!m.chapter,
  );
}
export function fail(b: Legacy): Legacy {
  const a = b.pacts?.active,
    m = current(b);
  if (!m || !a) return b;
  const { economy, network, delta } = effects(b, { [m.employer]: -1 });
  return finish(
    { ...b, economy, network },
    {
      id: a.id,
      title: m.title,
      pay: 0,
      decision: "Rupture du contrat",
      after: m.chapter
        ? "Aucun paiement. Reprends cet acte au quai de départ."
        : "Aucun paiement. Vérifie ta réputation avant de reprendre ce contrat.",
      delta,
    },
  );
}
export function abandon(s: ShipState, b: Legacy, suspended?: Run) {
  const a = b.pacts?.active;
  if (!a || suspended?.path.at(-1)?.mandate === a.serial) return b;
  if (s.haul?.kind === "sealed") s.haul = undefined;
  if (s.courier?.mandate === a.serial) s.courier = undefined;
  return fail(b);
}
export function arriveEscort(s: ShipState, b: Legacy): Legacy {
  const courier = s.courier,
    raid = courier?.escort;
  if (
    !raid ||
    !courier?.mandate ||
    courier.mandate !== b.pacts?.active?.serial ||
    !s.hull
  )
    return b;
  if (raid.integrity > 0 && courier.elapsed < itinerary(raid).duration)
    return b;
  s.courier = undefined;
  return raid.integrity > 0 ? complete(b, courier.mandate) : fail(b);
}
// Plot the return only when the saved pilot actually won this interception.
export function returnCourse(
  b: Legacy,
  run: Run,
  sector?: import("./checkpoint").SectorSave,
) {
  const nav = sector?.flight.nav;
  const a = b.pacts?.active,
    m = current(b);
  if (
    !nav ||
    !sector ||
    !a?.ready ||
    m?.kind !== "Prime" ||
    run.path.at(-1)?.mandate !== a.serial
  )
    return sector;
  const goal = objectiveFor(m, true),
    index = waypoint(nav.system, goal);
  return {
    ...sector,
    flight: {
      ...sector.flight,
      nav: {
        system: nav.system,
        seed: nav.seed,
        reverse: nav.reverse,
        index,
        destination: goal.star === nav.system ? undefined : goal.star,
        mandate: a.serial,
      },
    },
  };
}
export function afterBattle(b: Legacy, run: Run, lost: boolean) {
  const serial = run.path.at(-1)?.mandate;
  if (
    !serial ||
    serial !== b.pacts?.active?.serial ||
    b.pacts.active.ready ||
    current(b)?.kind !== "Prime"
  )
    return b;
  return lost ? fail(b) : complete(b, serial);
}
