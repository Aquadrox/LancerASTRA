import {
  confirmConsignment,
  consignment,
  type Consignment,
} from "./flight/berthCargo";
import {
  requestBerth,
  lockBerth,
  berthSeconds,
  berthPose,
  launchSeconds,
  undock,
  type LaunchSequence,
  type Pad,
} from "./flight/berth";
import { Berth, Launch } from "./ui/Berth";
import { sign, mediate } from "./flight/diplomacy";
import { startExpress, settleExpress, arriveExpress } from "./flight/express";
import { civilTraffic } from "./flight/traffic";
import { Blockade } from "./ui/Blockade";
import { convoyFlyby } from "./flight/combat";
import { interceptPatrol, threatened } from "./flight/blockade";
import {
  useText,
  translator,
  LanguageContext,
  sectorText,
} from "./ui/language";
import {
  abandon,
  accept,
  arriveEscort,
  current,
  encounter,
  fail,
  objectiveFor,
  resolve,
  rescueDial,
  synchronize,
  visiblePods,
} from "./flight/pacts";
import type { PactAction } from "./ui/Contracts";
import {
  flightDecision,
  journalLabel,
  focusOf,
  priorityCount,
  type Focus,
} from "./flight/priorities";
import { nextCourse, type Departure } from "./flight/departure";
import { DepartureLink } from "./ui/Departure";
import { Priorities } from "./ui/Priorities";
import { dockServices, type Service } from "./flight/services";
import { personal, resumeLocal } from "./flight/personal";
import type { Specialist } from "./flight/crew";
import { Journal } from "./ui/Journal";
import {
  hunt,
  stock,
  station,
  pinned,
  updateJob,
  advanceSurvey,
  plotGoal,
  type Goal,
} from "./flight/missions";
import { buyHull } from "./flight/fleet";
import { Atlas, Navigator } from "./ui/Atlas";
import { Squad } from "./ui/Squad";
import {
  organize,
  changeSpacing,
  type Spacing,
  toggleRally,
  lateDistance,
  wingDistance,
  type Layout,
} from "./flight/formation";
import { createRun } from "./flight/expedition";
import {
  discoveries,
  noriaIndex,
  tessaPosition,
  patrolPosition,
  hostilePatrol,
  canAnswer,
  coverTessa,
  jump,
  technology,
  crossing,
  discoverPassage,
  objective,
  network,
  options as siteOptions,
  plot,
  simulate,
  transact,
  nextTarget,
  destinationText,
  type Job,
  type System,
} from "./flight/atlas";
import { canRead } from "./flight/echo";
import { toggleLane, pulse, leaveLane } from "./flight/lane";
import { busy, dispatch, capsule, rescuePay } from "./flight/rescue";
import { roster } from "./flight/crew";
import { mantaId } from "./flight/manta";
import { inspection, approaching, skirtPatrol } from "./flight/inspection";
import { ambushWarning } from "./flight/ambush";
import { orders, pirate, type Order } from "./flight/escort";
import { EscortHUD } from "./ui/Escort";
import { collect, command, routePosition, escort } from "./flight/convoy";
import { Market } from "./ui/Market";
import {
  interact,
  switchPort,
  ports,
  purchase,
  divert,
  units,
  market,
} from "./flight/freight";
import { FreightHUD } from "./ui/Freight";
import { craftOf, type Craft } from "./flight/fleet";
import { insurance, skills } from "./flight/talents";
import { flushSync } from "react-dom";
import { pointerAim } from "./flight/aim";
import { Reticle } from "./ui/Reticle";
import { Expedition } from "./ui/Expedition";
import {
  freshLegacy,
  flightLength,
  forbidden,
  modules,
  type Run,
  type Report,
} from "./flight/expedition";
import {
  snapshot,
  enterCombat,
  finishSector,
  sectorSave,
  switchAtPort,
  enterSector,
} from "./flight/checkpoint";
import { finishFlight, type FlightReturn } from "./flight/return";
import { PursuitSession, type Pass } from "./flight/pursuit";
import { PursuitPanel } from "./ui/Pursuit";
import { RangeSession } from "./flight/range";
import { RangePanel } from "./ui/RangePanel";
import { EvasionSession } from "./flight/evasion";
import { EvasionPanel } from "./ui/EvasionPanel";
import {
  isPhase,
  isRepair,
  isSiphon,
  isJam,
  type Variant,
} from "./flight/talents";
import { toggleNoria, startLink, tickNoria, rescueFee } from "./flight/noria";
import { passageSignal } from "./flight/passage";
import { gateAim } from "./flight/gateAim";
import { GateSight } from "./ui/GateSight";
import { FlightAlert } from "./ui/FlightAlert";
import { Battle, Reactor, project } from "./ui/Battle";
import { Settings, Mixer } from "./ui/Settings";
import { version } from "../package.json";
import { createRoot } from "react-dom/client";
import { memo, useEffect, useState, type ReactNode } from "react";
import {
  Languages,
  Magnet,
  RadioTower,
  HeartPulse,
  Waypoints,
  Crosshair,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Orbit,
  Keyboard,
  ChevronRight,
  Settings2,
  X,
  Play,
  ArrowLeft,
  RotateCcw,
  Home,
  Check,
  Navigation,
  Shield,
  Zap,
} from "lucide-react";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./ui/style.css";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { makeWorld } from "./scene/world";
import {
  ShipState,
  travelFrames,
  travelSpeed,
  steering,
  step,
  newInput,
  labels,
  bindings,
  route,
  isDock,
  type GameSettings,
  type Action,
  type GameState,
} from "./flight/model";
import { initial, restore, save } from "./flight/storage";
import { CockpitAudio } from "./flight/audio";
import {
  travelPhase,
  travelCue,
  travelCountdown,
  type TravelPhase,
} from "./flight/travel";

const audio = new CockpitAudio();
let lastDrive: TravelPhase = "idle";
let driveNotice: { text: string; until: number } | undefined;

function resetTravelFeedback() {
  lastDrive = "idle";
  driveNotice = undefined;
}
function travelFeedback() {
  const phase = travelPhase(input.travel);
  const cue = travelCue(lastDrive, phase);
  lastDrive = phase;
  if (phase !== "idle") driveNotice = undefined;
  if (!cue) return;
  audio.play(cue);
  if (phase === "idle") {
    driveNotice = {
      text: cue === "decelerate" ? "Sortie de voyage" : "Charge interrompue",
      until: ship.time + 1.5,
    };
  }
}
const canvas = document.querySelector("canvas")!;
let pilot = initial;
let report: Report | undefined;
let flightReturn: FlightReturn | undefined;
let lastCheckpoint = 0;
const bank = () => pilot.legacy ?? freshLegacy();
let receipt = { text: "", until: 0 };
function interception() {
  const last = pilot.run?.path.at(-1);
  return last?.mandate || last?.blockade !== undefined;
}
function sector() {
  if (pilot.run && interception()) {
    expedition(pilot.run);
    return;
  }
  ship = enterSector(bank(), pilot.sector);
  prev = ship.pos.clone();
  orientation = ship.q.clone();
  receipt = { text: "", until: 0 };
  if (ship.moored && station(ship)) {
    berthTime = berthSeconds;
    bayPayment = undefined;
    change("berth");
  } else change("flight");
  if (ship.courier?.escort) input.cruise = !ship.courier.escort.manual;
  checkpoint();
}
function checkpoint() {
  if (range) return;
  if (ship.freight) {
    const raid = ship.courier?.escort;
    if (mode === "flight" && raid?.route) raid.manual = !input.cruise;
    ship.perks = technology(bank());
    pilot = { ...pilot, sector: sectorSave(ship) };
  } else if (ship.fight?.sector && pilot.run?.phase === "combat")
    pilot = { ...pilot, snapshot: snapshot(ship) };
  else return;
  lastCheckpoint = ship.time;
  persist();
}
function expedition(run?: Run) {
  report = undefined;
  flightReturn = undefined;
  if (run?.phase === "combat") {
    ship = enterCombat(run, bank(), pilot.snapshot);
    prev = ship.pos.clone();
    orientation = ship.q.clone();
    lastCheckpoint = ship.time;
    change("flight");
  } else change("expedition");
}
function storeRun(run: Run) {
  pilot = { ...pilot, run, snapshot: undefined };
  persist();
  expedition(run);
}
function conclude(run: Run, lost: boolean, cause?: "destruction") {
  const result = finishFlight(run, bank(), pilot.sector, lost, cause);
  report = result.report;
  flightReturn = result.flightReturn;
  pilot = {
    ...pilot,
    legacy: result.legacy,
    sector: result.sector,
    run: undefined,
    snapshot: undefined,
  };
  persist();
  change("expedition");
}
let world: Awaited<ReturnType<typeof makeWorld>>;
let ship = new ShipState(),
  input = newInput(),
  mode: GameState = "menu";
let berthTime: number | undefined;
let departure: LaunchSequence | undefined;
let bayPayment: number | undefined;
let pose = { pos: ship.pos, q: ship.q };
let prev = ship.pos.clone(),
  orientation = ship.q.clone();
let panel: "" | "Commandes" | "Paramètres" | "Mixage audio" = "",
  capture: Action | null = null;
let ready = false,
  error = false,
  noStorage = false,
  fps = 0;
let refresh = () => {};
function persist() {
  save(pilot).catch(() => {
    noStorage = true;
    refresh();
  });
}
function update(fields: Partial<GameSettings>) {
  pilot = { ...pilot, settings: { ...pilot.settings, ...fields } };
  audio.update(pilot.settings);
  persist();
  refresh();
}
function sound() {
  audio.start(pilot.settings);
  audio.play("button");
}
function clear() {
  if (ship.freight && ship.speed > 500)
    ship.vel.normalize().scaleInPlace(ship.specs.speed);
  input = newInput();
  panel = "";
  capture = null;
}
function change(next: GameState) {
  resetTravelFeedback();
  departure = undefined;
  if (next === "flight" && ship.moored) {
    ship.moored = undefined;
    prev.copyFrom(ship.pos);
    orientation.copyFrom(ship.q);
    checkpoint();
  }
  if (next === "berth" && berthTime === berthSeconds) lockBerth(ship);
  // A station shortcut is an express docking request. Closing the journal
  // launches immediately unless the pilot entered via the animated bay.
  if (
    next === "journal" &&
    mode === "flight" &&
    station(ship) &&
    requestBerth(ship)
  )
    lockBerth(ship);
  if (
    next === "berth" ||
    next === "tessa" ||
    next === "priorities" ||
    next === "journal" ||
    next === "atlas" ||
    next === "pause" ||
    next === "market"
  )
    checkpoint();
  const keepFormation = !!ship.courier?.escort && input.cruise;
  clear();
  if (
    keepFormation &&
    (next === "journal" ||
      next === "atlas" ||
      next === "pause" ||
      next === "market" ||
      next === "flight")
  )
    input.cruise = true;
  if (next !== "berth" && next !== "journal") berthTime = undefined;
  mode = next;
  if (next === "flight") pose = { pos: ship.pos, q: ship.q };
  if (next === "lost" && ship.freight) {
    pilot = { ...pilot, legacy: fail(bank()), sector: undefined };
    persist();
  }
  if (next === "success") {
    pilot = ship.fight
      ? {
          ...pilot,
          victories: (pilot.victories ?? 0) + 1,
          combatBest: Math.min(pilot.combatBest || Infinity, ship.time),
        }
      : {
          ...pilot,
          completed: pilot.completed + 1,
          best: Math.min(pilot.best || Infinity, ship.time),
        };
    persist();
  }
  if (next !== "flight") audio.update(pilot.settings);
  refresh();
}
// Keep the hangar mounted so the chosen variant and seed survive a trial.
// Training is outside the expedition state machine and never settles a run.
let range: RangeSession | EvasionSession | PursuitSession | undefined;
let rangeOrigin: "expedition" | "menu" = "expedition";
function train(variant: Variant | "pursuit", gun = 0) {
  sound();
  if (!range) rangeOrigin = mode === "menu" ? "menu" : "expedition";
  if (variant === "pursuit") range = new PursuitSession();
  else if (
    isSiphon(variant) ||
    isPhase(variant) ||
    isRepair(variant) ||
    isJam(variant)
  ) {
    if (range instanceof EvasionSession) range.restart(variant);
    else range = new EvasionSession(variant);
  } else if (range instanceof RangeSession) range.restart(variant, gun);
  else range = new RangeSession(variant);
  startTrial(range);
}
function startTrial(session: RangeSession | EvasionSession | PursuitSession) {
  ship = session.ship;
  prev = ship.pos.clone();
  orientation = ship.q.clone();
  change("flight");
}
function leaveRange() {
  range = undefined;
  ship = new ShipState();
  prev = ship.pos.clone();
  orientation = ship.q.clone();
  change(rangeOrigin);
}
function launch(combat = false) {
  ship = new ShipState(combat);
  prev = ship.pos.clone();
  orientation = ship.q.clone();
  change("flight");
}
function back() {
  if (range?.finished) {
    leaveRange();
    return;
  }
  if (capture) capture = null;
  else if (panel === "Mixage audio") {
    audio.stopPreview();
    panel = "Paramètres";
  } else if (panel) panel = "";
  else if (mode === "berth") {
    if (berthTime === berthSeconds) undock(ship, berthPose(ship, berthSeconds));
    change("flight");
  } else if (mode === "journal" && berthTime !== undefined) change("berth");
  else if (mode === "flight") change("pause");
  else if (mode === "priorities") togglePriorities();
  else if (
    mode === "tessa" ||
    mode === "journal" ||
    mode === "atlas" ||
    mode === "pause" ||
    mode === "market"
  )
    change("flight");
  else if (mode !== "menu") change("menu");
  refresh();
}
const actions = Object.keys(labels) as Action[];
function keyName(key: string) {
  const letter = key.replace(/^Key|^Digit/, "");
  const special: Record<string, string> = {
    Space: "Espace",
    ShiftLeft: "Maj",
    ControlLeft: "Ctrl",
    ShiftRight: "Maj D",
    ControlRight: "Ctrl D",
    ArrowUp: "↑",
    ArrowDown: "↓",
    ArrowLeft: "←",
    ArrowRight: "→",
    Enter: "Entrée",
    Backspace: "Retour",
  };
  const fr: Record<string, string> = {
    W: "Z",
    Z: "W",
    A: "Q",
    Q: "A",
    Semicolon: "M",
    M: ",",
  };
  if (pilot.settings.language === "en" && key === "Backspace")
    return "Backspace";
  return (
    (special[key] && translator(pilot.settings.language)(special[key])) ??
    (pilot.settings.layout === "AZERTY" ? fr[letter] : undefined) ??
    letter
  );
}
const key = (a: Action) => keyName(pilot.settings.keys[a]);
function switchLane() {
  if (mode !== "flight" || !toggleLane(ship, bank())) return;
  input.cruise = false;
  input.x = input.y = 0;
  audio.play(ship.freight?.lane ? "boost" : "select");
  checkpoint();
  refresh();
}
function triggerPulse() {
  if (mode !== "flight" || !pulse(ship)) return;
  audio.play("ready");
  checkpoint();
  refresh();
}
function silence() {
  if (mode !== "flight" || ship.haul?.kind !== "sealed") return;
  ship.haul = { ...ship.haul, quiet: !ship.haul.quiet };
  sound();
  checkpoint();
  refresh();
}
function avoidCustoms() {
  if (mode !== "flight") return;
  if (input.bypass?.customs) {
    toggleCruise();
    return;
  }
  if (!skirtPatrol(ship, input)) {
    receipt = { text: "Détour indisponible · Ralentis", until: ship.time + 2 };
    audio.play("warning");
  } else {
    audio.play("select");
    checkpoint();
  }
  refresh();
}
function toggleCruise() {
  if (!ship.freight || mode !== "flight" || (ship.dockable && !input.cruise))
    return;
  if (!input.cruise && ship.waitingForBypass && !input.bypass?.points.length)
    return;
  if (input.cruise && input.bypass) {
    if (
      input.bypass.customs &&
      ship.haul?.kind === "sealed" &&
      ship.haul.watch
    ) {
      ship.haul = {
        ...ship.haul,
        watch: { ...ship.haul.watch, bend: undefined },
      };
    }
    ship.guidanceStop = undefined;
    input.bypass = undefined;
    ship.throttle = 0;
  }
  input.cruise = !input.cruise;
  if (ship.courier?.escort?.route) checkpoint();
  input.x = input.y = 0;
  audio.play("select");
  refresh();
}
function atlas() {
  if (!ship.freight || !(mode === "flight" || mode === "atlas")) return;
  sound();
  change(mode === "atlas" ? "flight" : "atlas");
}
let journalEntry: Focus | "board" | "hangar" | undefined;
let resumeCruise = false;
let resumeBypass: typeof input.bypass;
function togglePriorities() {
  if (mode === "priorities") {
    change("flight");
    input.cruise = resumeCruise;
    input.bypass = resumeBypass;
    return;
  }
  if (
    mode !== "flight" ||
    !ship.freight ||
    ship.courier?.escort ||
    !priorityCount(ship, bank())
  )
    return;
  sound();
  resumeCruise = input.cruise;
  resumeBypass = input.bypass;
  change("priorities");
}
function choosePriority(row: Departure) {
  if (mode !== "priorities" && mode !== "journal" && mode !== "flight") return;
  if (mode !== "priorities") {
    const b = bank(),
      dock = dockServices(ship, b);
    const live = dock && nextCourse(ship, b, dock, pilot.run);
    if (
      !live ||
      live.id !== row.id ||
      live.target.star !== row.target.star ||
      live.target.index !== row.target.index
    )
      return;
    row = live;
  }
  if (row.id === "pact") {
    managePact({ action: "guide", shortcut: row.target.shortcut });
  } else navigate(row.target, typeof row.id === "number" ? row.id : undefined);
}
function chooseReturn() {
  if (mode !== "expedition" || !flightReturn?.count || !pilot.sector) return;
  sector();
  togglePriorities();
}
function followStory(id: Specialist) {
  if (mode !== "journal" || !ship.freight) return;
  const b = bank(),
    step = personal(ship, b, id, pilot.run);
  switch (step.shortcut) {
    case "port":
      if (step.goal) navigate(step.goal);
      return;
    case "market":
      change("market");
      return;
    case "dock":
      change("flight");
      travel("dock");
      return;
    case "lane":
    case "signal":
      if (!resumeLocal(ship, b, step.shortcut === "signal")) return;
      audio.play("select");
      checkpoint();
      break;
  }
  change("flight");
}
function takeOff(pad: Pad) {
  if (mode !== "berth" || !undock(ship, pad)) return;
  change("flight");
  if (!pilot.settings.stable) {
    departure = { pad, time: 0 };
    audio.play("resonance");
  }
}
function skipLaunch() {
  departure = undefined;
  refresh();
}
function berth() {
  if (mode === "flight") {
    if (!requestBerth(ship)) return;
    bayPayment = undefined;
    prev.copyFrom(ship.pos);
    orientation.copyFrom(ship.q);
    berthTime = pilot.settings.stable ? berthSeconds : 0;
    change("berth");
    audio.play("select");
  } else if (mode === "berth") {
    if (berthTime === berthSeconds) takeOff(berthPose(ship, berthTime));
    else {
      berthTime = berthSeconds;
      lockBerth(ship);
      checkpoint();
      audio.play("lock");
      refresh();
    }
  }
}
function transferCargo(shown: Consignment) {
  if (
    mode !== "berth" ||
    berthTime !== berthSeconds ||
    bayPayment !== undefined
  )
    return;
  const before = bank();
  const pad = berthPose(ship, berthSeconds);
  const next = confirmConsignment(ship, before, shown);
  if (!next) return;
  pilot = { ...pilot, legacy: next };
  orientation.copyFrom(ship.q);
  if (shown.action === "load") {
    receipt = { text: "", until: 0 };
    audio.play("loot");
    takeOff(pad);
  } else {
    checkpoint();
    bayPayment = next.credits - before.credits;
    receipt = { text: "+" + bayPayment + " CR", until: ship.time + 5 };
    audio.play("success");
    refresh();
  }
}
function bayService(page: "hangar" | "board") {
  if (mode !== "berth") return;
  berthTime = berthSeconds;
  lockBerth(ship);
  journalEntry = page;
  sound();
  change("journal");
}
function openJournal() {
  if (mode === "journal" && berthTime !== undefined) {
    back();
    return;
  }
  if (!ship.freight || !["flight", "priorities", "journal"].includes(mode))
    return;
  sound();
  journalEntry = undefined;
  change(mode === "journal" ? "flight" : "journal");
}
function activateService(request?: Service) {
  if (mode !== "flight") return;
  const services = dockServices(ship, bank());
  if (!services) return;
  // Never fall through to a different transaction if a button goes stale.
  const item = request
    ? services.actions.find(
        (a) =>
          a.job === request.job &&
          a.focus === request.focus &&
          a.label === request.label &&
          a.title === request.title,
      )
    : services.actions[0];
  if (!item) return;
  if (item.job === "local") dockAction();
  else if (
    item.job === "report" ||
    item.job === "pact" ||
    item.job === "board" ||
    item.job === "hangar"
  ) {
    journalEntry =
      item.job === "board" || item.job === "hangar" ? item.job : item.focus;
    sound();
    change("journal");
  } else travel(item.job);
}
function respondNoria() {
  if (mode !== "flight" && mode !== "atlas") return;
  if (!toggleNoria(ship, network(bank()), mode === "atlas")) return;
  ship.throttle = 0;
  change("flight");
  checkpoint();
  audio.play("select");
}
function navigate(i: number | Goal, track?: number, destination?: System) {
  if (
    !ship.freight ||
    !(
      mode === "flight" ||
      mode === "atlas" ||
      mode === "journal" ||
      mode === "priorities"
    )
  )
    return;
  if (i === noriaIndex) return respondNoria();
  const b = bank();
  const next = b.network
    ? b
    : {
        ...b,
        network: { ...network(b), seed: Math.floor(Math.random() * 1e6) + 1 },
      };
  if (
    typeof i === "number"
      ? !plot(ship, next, i, destination)
      : !plotGoal(ship, next, i, track)
  )
    return;
  pilot = {
    ...pilot,
    legacy: track !== undefined ? updateJob(ship, next, track, "pin") : next,
  };
  audio.play("select");
  checkpoint();
  change("flight");
}
function interactPact() {
  if (mode !== "flight") return;
  const dial = rescueDial(ship, bank());
  if (!dial) {
    journalEntry = "pact";
    sound();
    change("journal");
    return;
  }
  const next = synchronize(ship, bank());
  if (next === bank()) return;
  pilot = { ...pilot, legacy: next };
  const done = next.pacts?.active?.ready;
  if (done) {
    receipt = { text: "Trois capsules · Cap sur Umbra", until: ship.time + 5 };
    clear();
  }
  audio.play(done ? "success" : dial.hit ? "resonance" : "miss");
  checkpoint();
  refresh();
}
function managePact(action: PactAction) {
  if (
    (mode !== "journal" &&
      !(
        (mode === "priorities" || mode === "flight") &&
        action.action === "guide"
      )) ||
    !ship.freight
  )
    return;
  const b = bank(),
    a = b.pacts?.active,
    m = current(b);
  let next = b;
  switch (action.action) {
    case "pledge":
      next = sign(ship, b, action.side);
      break;
    case "mediate":
      if (mediate(ship, b)) {
        checkpoint();
        audio.play("select");
        change("flight");
      }
      return;
    case "accept":
      next = accept(
        ship,
        b,
        action.id,
        pilot.run,
        action.route,
        action.shortcut,
      );
      break;
    case "drop":
      next = abandon(ship, b, pilot.run);
      break;
    case "resolve":
      next = resolve(ship, b, action.index);
      break;
    case "launch": {
      const run = encounter(ship, b, pilot.run);
      if (run) {
        checkpoint();
        storeRun(run);
      }
      return;
    }
    case "guide": {
      if (!m || !a) return;
      if (
        !plotGoal(ship, b, {
          ...objectiveFor(m, !!a.ready),
          shortcut: action.shortcut,
        }) ||
        !ship.nav
      )
        return;
      ship.nav.mandate = a.serial;
      break;
    }
  }
  if (next === b && action.action !== "guide") return;
  if (
    (action.action === "drop" || action.action === "resolve") &&
    ship.nav?.mandate !== undefined &&
    ship.nav.mandate === a?.serial
  ) {
    ship.nav = {
      ...ship.nav,
      mandate: undefined,
      shortcut: undefined,
      destination: undefined,
      endpoint: undefined,
    };
  }
  pilot = { ...pilot, legacy: next };
  orientation.copyFrom(ship.q);
  checkpoint();
  audio.play(action.action === "resolve" ? "loot" : "select");
  if (action.action === "accept" || action.action === "guide") {
    receipt = { text: "", until: 0 };
    change("flight");
    if (ship.courier?.mandate) input.cruise = true;
    if (action.action === "accept" && approaching(ship)) audio.play("warning");
  }
  refresh();
}
function travel(job?: Job) {
  if (!ship.nav || mode !== "flight") return;
  if (ship.nav.index === noriaIndex) {
    if (startLink(ship, network(bank()))) {
      audio.play("lock");
      checkpoint();
      refresh();
    }
    return;
  }
  const p = objective(ship.nav);
  if (p.to) {
    const tracking = ship.nav.tracking,
      mandate = ship.nav.mandate;
    const goal = pinned(bank()),
      m = current(bank()),
      active = bank().pacts?.active;
    // Reconstruct tracked objectives for saves from before the route planner.
    const tracked =
      m && active && active.serial === mandate
        ? objectiveFor(m, !!active.ready)
        : goal && tracking === goal.id
          ? goal
          : undefined;
    if (!jump(ship, tracked)) return;
    world.crossed(ship, pilot.settings, !!p.worm);
    if (approaching(ship)) audio.play("warning");
    prev.copyFrom(ship.pos);
    orientation.copyFrom(ship.q);
    clear();
    resetTravelFeedback();
    audio.play(p.worm ? "wormhole" : "portal");
    receipt = { text: "", until: 0 };
  } else {
    if (!ship.dockable) return;
    const choice = siteOptions(ship, bank()).find((o) => !job || o.job === job);
    if (!choice) return;
    if (choice.job === "board") {
      openJournal();
      return;
    }
    if (choice.job === "hunt") {
      const run = hunt(ship, bank(), pilot.run);
      if (!run) {
        receipt = { text: "Expédition déjà en cours", until: ship.time + 4 };
        return;
      }
      checkpoint();
      storeRun(run);
      return;
    }
    if (choice.job === "rift") {
      checkpoint();
      if (pilot.run) {
        pilot = { ...pilot, run: { ...pilot.run, fromRift: true } };
        persist();
        expedition(pilot.run);
      } else
        storeRun({
          ...createRun(
            100000 + Math.floor(Math.random() * 900000),
            ship.craft,
            bank(),
          ),
          fromRift: true,
          kit: ship.kit,
        });
      return;
    }
    const discovery = discoveries[ship.nav.system].skill;
    const next = transact(ship, bank(), choice.job);
    if (
      (choice.job === "analyze" || choice.job === "salvage") &&
      next !== bank()
    )
      advanceSurvey(ship, next);
    const reconciled = bank().network?.accord && !next.network?.accord;
    const delta = next.credits - bank().credits;
    pilot = { ...pilot, legacy: next };
    receipt = {
      text: reconciled
        ? "Accord levé · Trêve de 90 s"
        : delta
          ? (delta > 0 ? "+" : "") + delta + " CR"
          : choice.job === "salvage"
            ? "Astre au hangar"
            : choice.job === "analyze" && discovery
              ? "Archive · " + skills[discovery].name
              : choice.job === "recover"
                ? "Plans · Retour à Khepri"
                : choice.job === "scan"
                  ? "Épave repérée à Oris"
                  : choice.job === "restore"
                    ? "Spectre au hangar"
                    : choice.job === "take"
                      ? destinationText(ship)
                      : choice.job === "delegate"
                        ? "Tessa en route"
                        : "",
      until: ship.time + 4,
    };
    audio.play("loot");
  }
  checkpoint();
  refresh();
}
function spread(request?: Spacing) {
  if ((mode !== "flight" && mode !== "atlas") || !changeSpacing(ship, request))
    return;
  audio.play("select");
  checkpoint();
  refresh();
}
function recallSquad() {
  if (mode !== "flight" || !toggleRally(ship)) return;
  audio.play("select");
  checkpoint();
  refresh();
}
function formation(count: number, layout: Layout) {
  organize(ship, count, layout);
  sound();
  checkpoint();
  refresh();
}
function answerTessa() {
  if (mode !== "flight") return;
  const b = bank();
  if (threatened(b) && canAnswer(ship, network(b))) {
    change("tessa");
    audio.play("select");
    return;
  }
  jamPatrol();
}
function engagePatrol() {
  if (mode !== "tessa") return;
  const run = interceptPatrol(ship, bank(), pilot.run);
  if (!run) return;
  audio.play("select");
  storeRun(run);
}
function jamPatrol() {
  const b = bank(),
    next = coverTessa(ship, b);
  if (next === b) return;
  pilot = { ...pilot, legacy: next };
  if (mode === "tessa") change("flight");
  input.cruise = true;
  audio.play("select");
  checkpoint();
  refresh();
}
function convoyControl() {
  const b = bank(),
    n = network(b);
  if (!n.convoy) return;
  pilot = {
    ...pilot,
    legacy: {
      ...b,
      network: { ...n, convoy: { ...n.convoy, paused: !n.convoy.paused } },
    },
  };
  sound();
  checkpoint();
  refresh();
}
function toggleMarket() {
  if (ship.nav) {
    atlas();
    return;
  }
  if (ship.freight && (mode === "flight" || mode === "market")) {
    sound();
    change(mode === "market" ? "flight" : "market");
  }
}
function buyAtStation(id: Craft) {
  const port = station(ship);
  if (mode !== "journal" || !port || !stock[port].includes(id)) return;
  const prev = bank(),
    next = buyHull(prev, id);
  if (next === prev) return;
  pilot = { ...pilot, legacy: next };
  audio.play("loot");
  checkpoint();
  refresh();
}
function boardCraft(craft: Craft) {
  if (mode !== "market" && mode !== "journal") return;
  const next = switchAtPort(ship, bank(), craft);
  if (next === ship) return;
  ship = next;
  sound();
  checkpoint();
  refresh();
}
function beginEscort() {
  if (mode !== "market") return;
  const next = escort(ship, bank());
  if (!ship.courier?.escort) return;
  pilot = { ...pilot, legacy: next };
  orientation.copyFrom(ship.q);
  sound();
  checkpoint();
  change("flight");
  input.cruise = true;
}
function sendIris() {
  if (mode !== "flight" || !dispatch(ship.courier)) return;
  audio.play("select");
  checkpoint();
  refresh();
}
function directWing(order: Order) {
  const raid = ship.courier?.escort;
  if ((mode !== "flight" && mode !== "atlas") || (raid && busy(raid))) return;
  if (raid) raid.order = order;
  if (ship.group) ship.group.order = order;
  audio.play("select");
  checkpoint();
  refresh();
}
function cancelEscort() {
  if (mode !== "market" || !ship.courier?.escort || ship.courier.mandate)
    return;
  ship.courier.escort = undefined;
  sound();
  checkpoint();
  refresh();
}
function orderCourier() {
  if (mode !== "market" && mode !== "atlas") return;
  pilot = { ...pilot, legacy: command(ship, bank()) };
  sound();
  checkpoint();
  refresh();
}
function cycleBeacon() {
  if (!ship.freight || mode !== "flight") return;
  const target = switchPort(ship.freight, bank());
  if (target === ship.freight) return;
  leaveLane(ship);
  ship.freight = target;
  audio.play("select");
  checkpoint();
  refresh();
}
function followSignal() {
  if (!divert(ship, bank())) return;
  audio.play("select");
  checkpoint();
  if (mode === "market") change("flight");
  else {
    input.x = input.y = 0;
    refresh();
  }
}
function dockAction(count?: number, sellArchive = false) {
  const f = ship.freight;
  if (!f || !(mode === "flight" || mode === "market")) return;
  const result =
    count === undefined
      ? interact(ship, bank(), sellArchive)
      : purchase(ship, bank(), count);
  if (!result) return;
  const to = ports[f.from].to;
  const gain = market(result.bank, to).trust - market(bank(), to).trust;
  pilot = { ...pilot, legacy: result.bank };
  const bonus = result.calibrated ? "Yuna +" + result.calibrated + " CR" : "";
  const profit =
    f.phase === "trade"
      ? " · Gain " + (result.payout - f.order.paid) + " CR"
      : "";
  receipt = {
    text:
      result.found ??
      (result.payout
        ? "+" +
          result.payout +
          " CR" +
          profit +
          " · " +
          ports[to].short +
          " +" +
          gain +
          (bonus ? " · " + bonus : "")
        : bonus),
    until: ship.time + 5,
  };
  orientation.copyFrom(ship.q);
  input.x = input.y = 0;
  audio.play(
    result.payout || result.found || result.calibrated ? "success" : "loot",
  );
  checkpoint();
  if (mode === "market") change("flight");
}
window.addEventListener("keydown", (e) => {
  if (
    departure &&
    !e.repeat &&
    (e.code === "Escape" ||
      actions.some((a) => pilot.settings.keys[a] === e.code))
  ) {
    skipLaunch();
    if (e.code === "Escape" || e.code === pilot.settings.keys.berth) {
      e.preventDefault();
      return;
    }
  }
  if (e.code === "Escape") {
    if (!e.repeat) back();
    return;
  }
  const match = actions.find((a) => pilot.settings.keys[a] === e.code);
  if (mode === "flight" && match === "priorities" && ship.fight) {
    e.preventDefault();
    if (!e.repeat && ship.fight.targetAttacker()) {
      audio.play("select");
      refresh();
    }
    return;
  }
  if (mode === "berth") {
    if (match === "berth" || match === "journal") {
      e.preventDefault();
      if (!e.repeat) {
        if (match === "berth") berth();
        else bayService("board");
      }
    }
    return;
  }
  if (mode === "flight" && match === "berth") {
    e.preventDefault();
    if (!e.repeat) berth();
    return;
  }
  if (mode === "tessa" && match === "ability") {
    e.preventDefault();
    if (!e.repeat) jamPatrol();
    return;
  }
  if (
    mode === "expedition" &&
    report &&
    flightReturn?.count &&
    match === "priorities" &&
    !panel
  ) {
    e.preventDefault();
    if (!e.repeat) chooseReturn();
    return;
  }
  if (capture) {
    e.preventDefault();
    if (e.repeat || !e.code || ["MetaLeft", "MetaRight"].includes(e.code))
      return;
    const keys = { ...pilot.settings.keys };
    if (match) keys[match] = keys[capture];
    keys[capture] = e.code;
    capture = null;
    update({ keys });
  } else if (
    match === "priorities" &&
    ship.freight &&
    (mode === "flight" || mode === "priorities")
  ) {
    e.preventDefault();
    if (!e.repeat) togglePriorities();
  } else if (
    match === "journal" &&
    ship.freight &&
    (mode === "flight" || mode === "journal" || mode === "priorities")
  ) {
    e.preventDefault();
    if (!e.repeat) openJournal();
  } else if (
    match === "atlas" &&
    ship.freight &&
    (mode === "flight" || mode === "atlas")
  ) {
    e.preventDefault();
    if (!e.repeat) atlas();
  } else if (
    match === "market" &&
    ship.freight &&
    (mode === "flight" || mode === "market")
  ) {
    e.preventDefault();
    if (!e.repeat) toggleMarket();
  } else if (mode === "flight" && match) {
    e.preventDefault();
    if (
      range &&
      ((match === "ability" && !ship.fight?.evasion) ||
        match === "cycle" ||
        match === "dock" ||
        (match === "weapon" &&
          (ship.fight?.evasion ||
            ship.fight?.pursuit ||
            ship.fight?.skillUsed)))
    )
      return;
    if (match === "travel") {
      if (
        !e.repeat &&
        ship.freight &&
        !ship.courier?.escort &&
        !ship.freight.lane
      ) {
        const cancel = !!input.travel;
        clear();
        input.travel = cancel ? undefined : { manual: true, frames: 0 };
        if (!cancel) audio.play("select");
        travelFeedback();
        refresh();
      }
      return;
    }
    if (match === "spacing") {
      if (!e.repeat) spread();
      return;
    }
    if (match === "rally") {
      if (!e.repeat) recallSquad();
      return;
    }
    if (ship.freight && !ship.courier?.escort && !e.repeat) {
      // A quick tap can fall between simulation ticks. Disengage as soon
      // as the pilot takes over, even if the key is released in that gap.
      if (
        [
          "forward",
          "brake",
          "left",
          "right",
          "rollL",
          "rollR",
          "drift",
          "boost",
        ].includes(match)
      ) {
        if (match === "brake" && input.travel) ship.cancelTravel(input);
        input.keys.delete("assist");
        if (input.cruise) toggleCruise();
      }
      // Keep detours explicit. A held key must not discard a waypoint
      // or override a stop before the bypass is ready.
      if (
        match === "assist" &&
        !pilot.settings.toggleGuide &&
        (ship.waitingForBypass || input.bypass)
      )
        return;
    }
    if (match === "assist" && pilot.settings.toggleGuide) {
      if (e.repeat) return;
      if (ship.freight) {
        if (ship.freight.lane) switchLane();
        else toggleCruise();
      } else {
        if (input.keys.has("assist")) input.keys.delete("assist");
        else input.keys.add("assist");
        input.x = input.y = 0;
        audio.play("select");
      }
      return;
    }
    if (
      pilot.settings.toggleGuide &&
      ["forward", "brake", "drift", "boost"].includes(match)
    )
      input.keys.delete("assist");
    if (match === "dock" && station(ship)) {
      if (!e.repeat) activateService();
      return;
    }
    if (match === "dock" && ship.nav && flightDecision(ship, bank())) {
      if (!e.repeat) interactPact();
      return;
    }
    const raid = ship.courier?.escort;
    if (
      raid &&
      ["wing", "cycle", "weapon", "ability", "dock"].includes(match)
    ) {
      if (!e.repeat && match === "ability") sendIris();
      if (!e.repeat && match === "wing")
        directWing(orders[(orders.indexOf(raid.order) + 1) % orders.length]);
      if (!e.repeat && match === "weapon") {
        raid.gun = raid.gun === "laser" ? "cannon" : "laser";
        audio.play("select");
      }
      return;
    }
    if (
      ship.nav &&
      ["cycle", "dock", "weapon", "ability", "wing"].includes(match)
    ) {
      if (!e.repeat && match === "cycle")
        navigate(nextTarget(ship.nav, bank()));
      if (!e.repeat && match === "dock") travel();
      if (!e.repeat && match === "ability") {
        if (ship.nav.system === "voile") respondNoria();
        else answerTessa();
      }
      if (!e.repeat && match === "wing" && ship.haul?.kind === "sealed")
        silence();
      if (!e.repeat && match === "weapon") {
        if (input.bypass?.points.length) toggleCruise();
        else if (
          ship.haul?.kind === "sealed" &&
          ship.haul.trace < 1 &&
          inspection(ship)
        )
          avoidCustoms();
      }
      return;
    }
    if (ship.freight?.echo === "cache" && match === "weapon") {
      if (!e.repeat) dockAction(undefined, true);
      return;
    }
    if (ship.freight?.lane && match === "weapon") {
      if (!e.repeat) triggerPulse();
      return;
    }
    if (ship.freight && match === "wing") {
      if (!e.repeat) switchLane();
      return;
    }
    if (ship.freight && (match === "dock" || match === "cycle")) {
      if (e.repeat) return;
      if (match === "cycle") cycleBeacon();
      else dockAction();
      return;
    }
    if (ship.freight && match === "ability") {
      if (!e.repeat) followSignal();
      return;
    }
    if (match === "ability") {
      if (!e.repeat && ship.fight?.activate(ship)) checkpoint();
      return;
    }
    if (match === "cycle" || match === "weapon") {
      if (ship.fight && !e.repeat) {
        if (match === "cycle") ship.fight.selectNext();
        else ship.fight.gun = 1 - ship.fight.gun;
        audio.play("select");
      }
      return;
    }
    if (match === "dock" && ship.dockable) {
      change("success");
      audio.play("success");
    } else if (!e.repeat) input.keys.add(match);
  }
});
window.addEventListener("keyup", (e) => {
  for (const a of actions)
    if (
      pilot.settings.keys[a] === e.code &&
      !(a === "assist" && pilot.settings.toggleGuide)
    )
      input.keys.delete(a);
});
window.addEventListener("pointermove", (e) => {
  if (mode !== "flight" || departure) return;
  if (
    (e.target as Element).closest(
      ship.courier?.escort
        ? "button"
        : ".squad, .dock-links, .dock-prompt, .noria-call, .noria-link",
    )
  ) {
    input.x = input.y = 0;
    return;
  }
  const x = (2 * e.clientX) / innerWidth - 1,
    y = (2 * e.clientY) / innerHeight - 1;
  input.pointerX = x;
  input.pointerY = y;
  if (input.cruise || ship.freight?.lane) return;
  if (pilot.settings.toggleGuide && input.keys.has("assist")) return;
  Object.assign(
    input,
    steering(x, y, innerWidth / innerHeight, pilot.settings.sensitivity),
  );
});
window.addEventListener("pointerdown", (e) => {
  if (departure && e.button === 0 && !(e.target as Element).closest("button")) {
    skipLaunch();
    return;
  }
  if (
    mode === "flight" &&
    ship.freight &&
    (input.cruise || ship.freight.lane || input.keys.has("assist")) &&
    !ship.courier?.escort &&
    e.button === 0 &&
    !(e.target as Element).closest("button")
  ) {
    input.keys.delete("assist");
    if (ship.freight.lane) switchLane();
    else if (input.cruise) toggleCruise();
    else {
      input.x = input.y = 0;
      audio.play("select");
      refresh();
    }
    return;
  }
  if (
    mode !== "flight" ||
    (!ship.fight && !ship.courier?.escort) ||
    (e.target as Element).closest("button")
  )
    return;
  if (e.button === 0) {
    input.fire = true;
    input.tap = true;
  }
  if (e.button === 2) input.missile = true;
});
window.addEventListener("pointerup", (e) => {
  if (e.button === 0) input.fire = false;
});
window.addEventListener("contextmenu", (e) => {
  if (mode === "flight") e.preventDefault();
});
document.addEventListener("pointerleave", () => {
  input.fire = false;
  input.x =
    input.y =
    input.pointerX =
    input.pointerY =
    input.aimX =
    input.aimY =
      0;
});
window.addEventListener("pagehide", () => {
  if (mode === "flight") checkpoint();
});
window.addEventListener("blur", () => {
  if (mode === "flight") change("pause");
});
document.addEventListener("fullscreenchange", () => refresh());

function Logo() {
  return (
    <svg
      className="logo"
      role="img"
      aria-label="Lancer Astra"
      viewBox="0 0 498 126"
    >
      <g fill="currentColor" transform="translate(15 0) skewX(-12)">
        <path d="M0 1H22V49H65V65H0Z M72 65 108 1H136L173 65H148L123 17 106 50H128L136 65Z M178 65V1H199L244 39V1H265V65H245L199 27V65Z M351 1V17H302Q295 17 295 24V42Q295 49 302 49H351V65H296Q274 65 274 45V21Q274 1 296 1Z M360 1H425V16H381V26H421V40H381V50H425V65H360Z" />
        <path
          fillRule="evenodd"
          d="M434 65V1H489Q505 1 505 17V28Q505 41 491 42L509 65H484L465 39V29H480Q485 29 485 24V21Q485 16 480 16H455V65Z"
          transform="translate(70 0) scale(.83 1)"
        />
      </g>
      <g fill="#ff803d" transform="translate(0 87) skewX(-12)">
        <path d="M5 17H84L79 23H0ZM428 17H498L493 23H423ZM101 37 123 0H133L155 37H144L128 8 116 29H130L135 37Z M211 0V8H180V14H203Q212 14 212 22V29Q212 37 203 37H170V29H202V23H179Q170 23 170 15V8Q170 0 179 0Z M232 0H277V8H260V37H249V8H232ZM298 0H333Q342 0 342 9V16Q342 23 333 23L345 37H332L318 20V16H331V8H308V37H298ZM360 37 382 0H392L414 37H403L387 8 375 29H389L394 37Z" />
      </g>
    </svg>
  );
}
function Row({
  icon,
  children,
  go,
  primary = false,
  hint,
}: {
  hint?: string;
  icon: ReactNode;
  children: ReactNode;
  go: () => void;
  primary?: boolean;
}) {
  return (
    <button
      aria-description={hint}
      className={"row " + (primary ? "primary" : "")}
      onClick={() => {
        sound();
        go();
      }}
    >
      {icon}
      <span>
        {children}
        {hint && <small aria-hidden="true">{hint}</small>}
      </span>
      <ChevronRight size={18} />
    </button>
  );
}
function Options() {
  const t = useText();
  return (
    <>
      <Row
        icon={<Keyboard />}
        go={() => {
          panel = "Commandes";
          refresh();
        }}
      >
        {t("Commandes")}
      </Row>
      <Row
        icon={<Settings2 />}
        go={() => {
          panel = "Paramètres";
          refresh();
        }}
      >
        {t("Paramètres")}
      </Row>
    </>
  );
}
function LanguageSwitch() {
  const en = pilot.settings.language === "en";
  return (
    <button
      type="button"
      className="language-switch"
      disabled={!ready && !error}
      aria-label={en ? "Langue · Français" : "Language · English"}
      lang={en ? "fr" : "en"}
      title={en ? "Passer au français" : "Switch to English"}
      onClick={() => update({ language: en ? "fr" : "en" })}
    >
      <Languages size={18} />
      {en ? "Français" : "English"}
    </button>
  );
}
function Menu() {
  const t = useText();
  const selected = craftOf(bank().craft);
  const [fullError, setFullError] = useState(false);
  const full = !!document.fullscreenElement;
  return (
    <div className="menu">
      <header>
        <div className="system">
          <Orbit size={23} />
          <b>{t("Système Khepri")}</b>
          <i />
          {t("Orbite haute")}
        </div>
        <div className="tools">
          {ready && pilot.run && (
            <>
              <button
                aria-label={t("Exercice de poursuite")}
                title={t("Exercice de poursuite")}
                onClick={() => train("pursuit")}
              >
                <Navigation />
              </button>
              <button
                aria-label={t("Siphon sous le feu")}
                title={t("Siphon sous le feu")}
                onClick={() => train("salvage")}
              >
                <Magnet />
              </button>
              <button
                aria-label={t("Brouillage de Manta")}
                title={t("Brouillage de Manta")}
                onClick={() => train("jam")}
              >
                <RadioTower />
              </button>
              <button
                aria-label={t("Réparation sous le feu")}
                title={t("Réparation sous le feu")}
                onClick={() => train("repair")}
              >
                <HeartPulse />
              </button>
              <button
                aria-label={t("Esquive laser")}
                title={t("Esquive laser")}
                onClick={() => train("phase")}
              >
                <Shield />
              </button>
              <button
                aria-label={t("Stand de tir")}
                title={t("Stand de tir")}
                onClick={() => train("base")}
              >
                <Crosshair />
              </button>
            </>
          )}
          <LanguageSwitch />
          <button
            aria-label={
              pilot.settings.muted ? t("Activer le son") : t("Couper le son")
            }
            onClick={() => {
              update({ muted: !pilot.settings.muted });
              sound();
            }}
          >
            {pilot.settings.muted ? <VolumeX /> : <Volume2 />}
          </button>
          {document.fullscreenEnabled && !fullError && (
            <button
              aria-label={full ? t("Quitter le plein écran") : t("Plein écran")}
              onClick={() => {
                (full
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
                ).catch(() => setFullError(true));
              }}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </div>
      </header>
      <main>
        <Logo />
        <nav aria-label={t("Sélection du vol")}>
          {ready ? (
            <>
              <Row
                hint={
                  pilot.run
                    ? interception()
                      ? pilot.run.path.at(-1)?.ace
                      : pilot.run.day
                        ? t("Défi ·") + " " + pilot.run.day
                        : craftOf(pilot.run.craft).name +
                          " · " +
                          pilot.run.cargo +
                          " " +
                          t("CR en soute")
                    : t("Fracture · Défi du jour · Hangar")
                }
                icon={<Orbit />}
                primary
                go={() => expedition(pilot.run)}
              >
                {interception()
                  ? t("Reprendre l’interception")
                  : pilot.run
                    ? t("Reprendre l’expédition")
                    : t("Expédition")}
              </Row>
              {!interception() && (
                <Row
                  hint={
                    pilot.sector
                      ? craftOf(pilot.sector.craft).name +
                        " " +
                        t("· Carte et missions")
                      : t("Exploration · Missions · Commerce")
                  }
                  icon={<Waypoints />}
                  go={sector}
                >
                  {pilot.sector
                    ? t("Reprendre le secteur")
                    : t("Secteur libre")}
                </Row>
              )}
              <Row
                hint={
                  pilot.combatBest
                    ? t("Record ·") + " " + clock(pilot.combatBest)
                    : t("Entraînement au combat")
                }
                icon={<Crosshair />}
                go={() => launch(true)}
              >
                {t("Défense de Khepri")}
              </Row>
              <Row
                hint={
                  pilot.best
                    ? t("Record ·") + " " + clock(pilot.best)
                    : t("Apprendre à piloter")
                }
                icon={<Play size={19} />}
                go={() => launch()}
              >
                {t("Premier vol")}
              </Row>
              <div className="shortcuts">
                <Options />
              </div>
            </>
          ) : error ? (
            <div className="failure">
              {t(
                "Rendu 3D indisponible. Active l’accélération graphique et WebGL 2.",
              )}
              <button onClick={() => location.reload()}>
                {t("Réessayer")}
              </button>
            </div>
          ) : (
            <div className="waiting">{t("Initialisation du vol…")}</div>
          )}
        </nav>
      </main>
      {ready && (
        <div className="callout">
          <div className="leader" />
          <b>
            {selected.code} <em>/</em> {selected.name}
          </b>
          <span>{t(selected.role)}</span>
        </div>
      )}
      <footer>
        <span>
          <i className="online" />
          {ready
            ? t("Systèmes en ligne")
            : error
              ? t("Hors ligne")
              : t("Connexion")}
        </span>
        <div className="rule" />
        <span>V {version}</span>
      </footer>
    </div>
  );
}
function Controls() {
  const t = useText();
  return (
    <>
      <div className="switch">
        {(["AZERTY", "QWERTY"] as const).map((v) => (
          <button
            key={v}
            aria-pressed={pilot.settings.layout === v}
            onClick={() => {
              capture = null;
              update({ layout: v });
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <details>
        <summary>{t("Aide au vol · souris, combat et navigation")}</summary>
        <p>
          {t("Éloigne le curseur du centre pour virer.")}{" "}
          {pilot.settings.toggleGuide
            ? t(
                "Appuie une fois pour suivre la cible, puis une seconde pour reprendre la main.",
              )
            : t("Maintiens le guidage pour rejoindre l’objectif.")}
        </p>
        <p>
          {t(
            "En combat, maintiens le clic gauche pour tirer. Le clic droit lance un missile après verrouillage. Le guidage poursuit la cible sans tirer. Après épuisement, attends la fin du refroidissement puis réactive la poussée à partir de 25 %.",
          )}
        </p>
        <p>
          {t(
            "En secteur libre, la touche d’amarrage accepte le contrat ou livre la cargaison. La touche de changement de cible permet de voyager à vide.",
          )}
        </p>
        <p>
          {t(
            "À moins de 95 m et sous 35 m/s, demande le sas. Réappuie pour passer l’approche puis décoller. Le moteur de voyage charge 10 s puis verrouille le cap. Freine pour couper.",
          )}
        </p>
        <p>
          {t(
            "À gauche du viseur, l’arc bleu indique la poussée disponible. À droite, l’arc orange suit la chauffe. Suis la flèche vers la cible. Le centre devient vert quand les canons sont alignés. L’angle se mesure depuis le nez du vaisseau.",
          )}
        </p>
        <p>
          {t(
            "Sur la carte stellaire, survole un système pour voir les étapes, puis clique pour tracer le cap. Après chaque saut, le prochain passage est ciblé. Choisir un autre repère remplace le trajet.",
          )}
        </p>
        <p>
          {t(
            "En secteur libre, choisis tes ailiers sur la carte. Rappeler l’escouade limite les gaz à 58 m/s pendant 12 s au maximum. Accélère ou freine pour annuler. Tu peux sauter sans attendre.",
          )}
        </p>
        <p>
          {t(
            "Espacement des ailiers alterne entre Standard, Serré et Large. Les manœuvres prioritaires suspendent ce réglage. Les carrés orange du radar indiquent les cargos civils.",
          )}
        </p>
        <p>
          {t(
            "À Oris et Lyr, après un freinage automatique, clique sur Contourner ou utilise la touche Arme / Impulsion. Le repère vert indique le passage. Un clic dans l’espace rend les commandes.",
          )}
        </p>
        <p>
          {t(
            "Changer d’objectif met le vol en pause. Choisis une mission ou une livraison avec les flèches et valide avec Entrée. Échap conserve ton cap.",
          )}
        </p>
        <p>
          {t(
            "En combat, Changer d’objectif cible le dernier tireur pendant quatre secondes. Le cercle rose le suit sur le radar.",
          )}
        </p>
      </details>
      <div className="keylist">
        {actions.map((a) => (
          <label key={a}>
            {t(labels[a])}
            <button
              className={capture === a ? "listening" : ""}
              onClick={() => {
                capture = a;
                refresh();
              }}
            >
              {capture === a ? t("Appuyer…") : key(a)}
            </button>
          </label>
        ))}
      </div>
      <button
        className="reset"
        onClick={() => {
          capture = null;
          update({ keys: bindings });
        }}
      >
        <RotateCcw size={14} />
        {" " + t("Réinitialiser les touches")}
      </button>
    </>
  );
}
const clock = (time: number) =>
  Math.floor(time / 60) + ":" + String(Math.floor(time % 60)).padStart(2, "0");
function Overlay() {
  const t = useText();
  const [abandon, setAbandon] = useState(false);
  const mission = ship.fight?.sector && pilot.run;
  const active = ship.fight?.abilityInfo;
  return (
    <div className="veil">
      <section
        key={panel}
        className={panel ? "preferences" : undefined}
        aria-modal="true"
        role="dialog"
        aria-label={t(panel || "Mission")}
      >
        <h2>
          {t(panel) ||
            (mode === "pause"
              ? t("Pause")
              : mode === "success"
                ? t("Mission accomplie")
                : t("Vaisseau détruit"))}
          {panel === "Paramètres" && <LanguageSwitch />}
          <button aria-label={t("Fermer")} onClick={back}>
            <X />
          </button>
        </h2>
        {panel ? (
          <>
            {panel === "Commandes" ? (
              <Controls />
            ) : panel === "Mixage audio" ? (
              <Mixer
                s={pilot.settings}
                update={update}
                preview={(group) => void audio.preview(group, pilot.settings)}
              />
            ) : (
              <Settings
                s={pilot.settings}
                update={update}
                sound={sound}
                openMixer={() => {
                  panel = "Mixage audio";
                  refresh();
                }}
              />
            )}
            <Row
              primary
              icon={<ArrowLeft />}
              go={() => {
                capture = null;
                back();
              }}
            >
              {t("Retour")}
            </Row>
          </>
        ) : (
          <>
            {mode === "pause" ? (
              <>
                <Row primary icon={<Play />} go={back}>
                  {t("Reprendre")}
                </Row>
                {ship.freight && (
                  <p>
                    {ship.specs.name} · {sectorText(ship.target.name, t)}
                    <br />
                    {ship.haul
                      ? t(destinationText(ship))
                      : units(ship.freight) > 0
                        ? t(ports[ship.freight.from].cargo) +
                          " " +
                          t("en soute")
                        : t("Soute vide")}{" "}
                    · {bank().credits}
                    {" " + t("CR à quai")}
                  </p>
                )}
                {mission && ship.fight?.sector?.blockade !== undefined && (
                  <p>
                    {t("Oris · Blocus")} · {t("Saisie dans")}{" "}
                    {Math.ceil(ship.fight.seizureIn!)} s
                  </p>
                )}
                {mission && ship.fight?.sector?.blockade === undefined && (
                  <p>
                    {ship.fight!.sector!.name} · {mission.cargo}{" "}
                    {mission.day ? t("pts de route") : t("CR en soute")}
                    {mission.tech && " · " + t(forbidden[mission.tech].name)}
                    {mission.salvage &&
                      " " + t("· Épave +") + mission.salvage + " CR"}
                    <br />
                    {mission.cards
                      .map((c) => t(modules[c.id].name))
                      .join(" · ")}
                    {mission.crew && (
                      <>
                        <br />
                        {roster[mission.crew].name} ·{" "}
                        {t(roster[mission.crew].effect)}
                      </>
                    )}
                    {!mission?.day && active && (
                      <>
                        <br />
                        {key("ability")} · {t(active.name)} · {t(active.effect)}
                      </>
                    )}
                  </p>
                )}
                <Options />
              </>
            ) : (
              <>
                <p>
                  {mode === "success" && ship.fight
                    ? t("Noyau récupéré. Khepri est hors de danger.")
                    : mode === "success"
                      ? t("Amarrage confirmé à la station Khepri.")
                      : t("Le") +
                        " " +
                        ship.specs.name +
                        " " +
                        t("a perdu son intégrité structurelle.")}
                </p>
                {ship.freight ? (
                  <p>
                    {ship.haul || units(ship.freight) > 0
                      ? t("Cargaison perdue.") + " "
                      : ""}
                    {t("Tes crédits à quai sont conservés.")}
                  </p>
                ) : ship.fight ? (
                  <p>
                    {t("Temps de vol") + " "}
                    {clock(ship.time)}
                    {" " + t("· Cibles détruites")} {ship.fight.kills}/4
                    <br />
                    {t("Cellules récupérées") + " "}
                    {ship.fight.recovered}
                    {" " + t("· Victoires")} {pilot.victories ?? 0}
                    {pilot.combatBest
                      ? " " + t("· Record") + " " + clock(pilot.combatBest)
                      : ""}
                  </p>
                ) : (
                  <p>
                    {t("Temps de vol") + " "}
                    {clock(ship.time)}
                    {" " + t("· Balises")} {Math.min(3, ship.stage)}/3
                    <br />
                    {t("Vols réussis") + " "}
                    {pilot.completed}
                    {pilot.best
                      ? " " + t("· Record") + " " + clock(pilot.best)
                      : ""}
                  </p>
                )}
              </>
            )}
            {ship.freight ? (
              <>
                {mode === "pause" ? (
                  <>
                    <Row icon={<Home />} go={() => change("menu")}>
                      {t("Suspendre le secteur")}
                    </Row>
                    {abandon ? (
                      <>
                        <p>
                          {t(
                            "Retourner à Khepri et abandonner le vol en cours ? La cargaison en vol sera perdue.",
                          )}{" "}
                          {bank().pacts?.active
                            ? t("Contrat rompu, confiance de l’employeur −1.") +
                              " "
                            : ""}
                          {ship.courier
                            ? t("La mission de Mira sera annulée.")
                            : ""}
                        </p>
                        <Row icon={<ArrowLeft />} go={() => setAbandon(false)}>
                          {t("Annuler")}
                        </Row>
                        <Row
                          icon={<X />}
                          go={() => {
                            pilot = {
                              ...pilot,
                              legacy: fail(bank()),
                              sector: undefined,
                            };
                            persist();
                            change("menu");
                          }}
                        >
                          {t("Confirmer l’abandon")}
                        </Row>
                      </>
                    ) : (
                      <button
                        className="reset"
                        onClick={() => setAbandon(true)}
                      >
                        {t("Abandonner le vol")}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <Row icon={<RotateCcw />} primary go={sector}>
                      {t("Repartir de Khepri")}
                    </Row>
                    <Row icon={<Home />} go={() => change("menu")}>
                      {t("Menu principal")}
                    </Row>
                  </>
                )}
              </>
            ) : mission ? (
              <>
                <Row icon={<Home />} go={() => change("menu")}>
                  {t("Suspendre le vol")}
                </Row>
                {abandon ? (
                  <>
                    <p>
                      {mission.day ? (
                        t("Abandonner cette tentative sans marquer de points ?")
                      ) : mission.path.at(-1)?.blockade !== undefined ? (
                        t(
                          "Abandonner livre le fret aux Déliés et fragilise Oris.",
                        )
                      ) : mission.path.at(-1)?.mandate ? (
                        t(
                          "Abandonner l’interception annule le contrat et coûte un point de confiance auprès de l’employeur.",
                        )
                      ) : (
                        <>
                          {t("Tu perdras") + " "}
                          {100 - insurance(bank())}
                          {" " +
                            t(
                              "% des crédits en soute, tes archives et tes modules temporaires.",
                            )}
                        </>
                      )}
                    </p>
                    <Row icon={<ArrowLeft />} go={() => setAbandon(false)}>
                      {t("Annuler")}
                    </Row>
                    <Row
                      icon={<X />}
                      go={() =>
                        conclude(finishSector(mission, ship, true), true)
                      }
                    >
                      {t("Confirmer l’abandon")}
                    </Row>
                  </>
                ) : (
                  <button className="reset" onClick={() => setAbandon(true)}>
                    {t("Abandonner le vol")}
                  </button>
                )}
              </>
            ) : (
              <>
                <Row
                  primary={mode !== "pause"}
                  icon={<RotateCcw />}
                  go={() => launch(!!ship.fight)}
                >
                  {t("Recommencer")}
                </Row>
                <Row icon={<Home />} go={() => change("menu")}>
                  {t("Menu principal")}
                </Row>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
function HUD() {
  const t = useText();
  const phase = travelPhase(input.travel);
  const inverse = ship.q.conjugate();
  const rel = (p: V) => p.subtract(ship.pos).applyRotationQuaternion(inverse);
  // One radar path instead of reconciling hundreds of SVG elements per frame.
  let contacts = "";
  for (const body of ship.debris) {
    if (V.DistanceSquared(body.pos, ship.pos) > 250000) continue;
    const p = rel(body.pos);
    contacts +=
      "M" + Math.round(p.x * 0.2) + " " + Math.round(-p.z * 0.2) + "h.01";
  }
  const r = rel(ship.target.pos);
  const cutter = inspection(ship);
  const customs = cutter && rel(cutter.pos);
  const traffic = ship.nav?.system === "oris" && pilot.legacy?.network;
  const ally =
    ship.fight?.sector?.blockade !== undefined
      ? rel(convoyFlyby(ship.time))
      : traffic && traffic.convoy && traffic.convoy.remaining > 18
        ? rel(tessaPosition(traffic, ship.time))
        : ship.courier && !ship.abroad && rel(routePosition(ship.courier));
  const raid = ship.courier?.escort;
  const wing = raid && rel(V.FromArray(raid.wing));
  const pod =
    raid &&
    (busy(raid) || raid.rescue?.phase === "appel") &&
    rel(capsule(ship.courier!));
  const enemy =
    traffic && hostilePatrol(traffic)
      ? rel(patrolPosition(ship.time))
      : raid &&
        raid.hp > 0 &&
        rel(pirate(ship.courier!, routePosition(ship.courier!)));
  const attacker = ship.fight?.attacker;
  const attackerPos = attacker && rel(attacker.pos);
  const bypass = input.bypass;
  const waypoint = bypass?.points[bypass.index];
  const {
    style,
    angle,
    off,
    x: targetX,
    y: targetY,
  } = project(ship, waypoint ?? ship.target.pos, pose);
  const dock = isDock(ship.stage);
  const guide = input.keys.has("assist") || input.cruise;
  const b = bank();
  const gate = gateAim(ship, input, b.network?.passage);
  const echo = gate ? undefined : passageSignal(ship, b);
  // Keep off-screen markers out of the manifest and travel readout.
  // Leave on-screen markers at the actual projected position.
  if (ship.freight && off) {
    const edgeY =
      targetX < -0.26 ? 52 : targetX > 0.26 ? 61 : waypoint ? 27 : 19;
    const top = Math.min(64, Math.max(edgeY, 50 + 50 * targetY));
    const clearance = (input.travel ? 44 : 0) + (gate ? 48 : 0);
    style.top = clearance
      ? `max(${top}%, calc(19% + ${clearance + 16}px))`
      : top + "%";
  }
  // Keep the projected diamond true while its range clears the boost arc.
  const ringRadius = Math.max(44, Math.min(76, innerHeight * 0.067));
  const offsetX = targetX * innerWidth * 0.5;
  const flankRange =
    ship.freight &&
    !off &&
    Math.abs(offsetX) < ringRadius + 50 &&
    Math.abs(targetY * innerHeight * 0.5 + 40) < ringRadius + 12;
  const squad = ship.group && !raid && (
    <Squad
      ship={ship}
      shortcut={key("rally")}
      spacingKey={key("spacing")}
      spread={spread}
      rally={recallSquad}
      bypass={!!waypoint && input.cruise}
    />
  );
  const count = ship.freight && !raid ? priorityCount(ship, b) : 0;
  const decision = ship.freight ? flightDecision(ship, b) : undefined;
  const services = ship.freight && dockServices(ship, b);
  const panel = services && {
    ...services,
    activateService,
    berth,
    berthKey: key("berth"),
    departure: (
      <DepartureLink
        ship={ship}
        bank={b}
        dock={services}
        run={pilot.run}
        choose={choosePriority}
      />
    ),
  };
  const main = services?.actions[0];
  const label =
    ship.freight &&
    (main?.title
      ? t(main.title)
      : main?.focus === "freight"
        ? t("Livraison")
        : sectorText(journalLabel(ship, b, decision), t));
  return (
    <div
      className={
        "hud " +
        (ship.fight ? "battle " : ship.freight ? "freight " : "") +
        (pilot.settings.contrast ? "contrast " : "") +
        (ship.hit > 2.2 ? "hit" : "")
      }
    >
      {(input.travel || gate) && (
        <div className="travel-status" data-drive={phase}>
          {input.travel && (
            <>
              <b>
                {t(input.travel.axis ? "Cap verrouillé" : "Moteur de voyage")}
              </b>
              <span>
                {input.travel.axis
                  ? travelSpeed + " m/s"
                  : phase === "aligning"
                    ? t("Alignement")
                    : travelCountdown(input.travel.frames) + " s"}{" "}
                · {t("Couper")} <kbd>{key("travel")}</kbd>
              </span>
              <progress
                aria-label={t("Moteur de voyage")}
                value={input.travel.frames}
                max={travelFrames}
              />
            </>
          )}
          {gate && (
            <GateSight
              aim={gate}
              brake={key("brake")}
              forward={key("forward")}
            />
          )}
        </div>
      )}
      {raid ? (
        <EscortHUD
          ship={ship}
          pose={pose}
          order={directWing}
          wingKey={key("wing")}
          dispatch={sendIris}
          rescueKey={key("ability")}
          weaponKey={key("weapon")}
          boardKey={key("market")}
          open={toggleMarket}
          guide={guide}
          toggle={toggleCruise}
        />
      ) : ship.nav ? (
        <Navigator
          echo={echo}
          panel={panel}
          squad={squad}
          decision={decision}
          interactPact={interactPact}
          silence={silence}
          quietKey={key("wing")}
          avoidCustoms={avoidCustoms}
          ship={ship}
          bank={bank()}
          receipt={receipt.until > ship.time ? receipt.text : ""}
          select={navigate}
          close={atlas}
          atlasKey={key("atlas")}
          dock={key("dock")}
          assist={key("assist")}
          guide={guide}
          turn={guide ? input.turnDegrees : undefined}
          cruise={input.cruise}
          bypass={bypass}
          bypassKey={key("weapon")}
          act={travel}
          signal={key("ability")}
          answer={answerTessa}
          noriaAction={respondNoria}
          toggle={toggleCruise}
          run={!!pilot.run}
          tab={key("cycle")}
        />
      ) : ship.freight ? (
        <FreightHUD
          panel={panel}
          squad={squad}
          atlas={atlas}
          atlasKey={key("atlas")}
          ship={ship}
          bank={bank()}
          assist={key("assist")}
          dock={key("dock")}
          cycle={key("cycle")}
          guided={guide}
          turn={guide ? input.turnDegrees : undefined}
          cruise={input.cruise}
          laneKey={key("wing")}
          pulseKey={key("weapon")}
          pulse={triggerPulse}
          switchLane={switchLane}
          toggleCruise={toggleCruise}
          receipt={receipt.until > ship.time ? receipt.text : ""}
          board={key("market")}
          signal={key("ability")}
          open={toggleMarket}
          toggleGuide={pilot.settings.toggleGuide}
          divert={followSignal}
          nextBeacon={cycleBeacon}
          sellArchive={() => dockAction(undefined, true)}
          act={() => dockAction()}
        />
      ) : ship.fight ? (
        <Battle
          strafe={key("left") + " / " + key("right")}
          pose={pose}
          ship={ship}
          input={input}
          cycle={key("cycle")}
          attackerKey={key("priorities")}
          weapon={key("weapon")}
          ability={key("ability")}
          assist={key("assist")}
        />
      ) : (
        <div className="objective">
          <small>
            {t("Premier vol　/") + "　"}
            {ship.stage + 1}
            {" " + t("sur") + " "}
            {route.length}
          </small>
          <strong>{t(ship.target.name)}</strong>
          <span>
            {dock
              ? t("Amarrage à moins de 102 m · Vitesse < 35 m/s")
              : ship.stage === 3
                ? t("Rejoins le point d’observation")
                : t("Traverse l’anneau lumineux")}
          </span>
        </div>
      )}
      {ship.freight && !raid && (
        <div className="mission-controls">
          <button className="journal-key" onClick={openJournal} title={label}>
            <kbd>{key("journal")}</kbd>
            <span>{label}</span>
          </button>
          {count > 0 && (
            <button
              className="priority-key"
              onClick={togglePriorities}
              aria-label={t("Changer d’objectif")}
              title={t("Changer d’objectif")}
            >
              <kbd>{key("priorities")}</kbd>
              <Waypoints size={15} />
              {count}
            </button>
          )}
        </div>
      )}
      <button className="pause" aria-label="Pause" onClick={back}>
        {t("Pause · Échap")}
      </button>
      {!ship.fight &&
        !raid &&
        !(ship.freight && (ship.dockable || (!ship.nav && canRead(ship)))) && (
          <div className={waypoint ? "target bypass" : "target"} style={style}>
            {off ? (
              <Navigation
                fill="currentColor"
                style={{
                  transform: "rotate(" + angle + "rad)",
                }}
              />
            ) : ship.dockable ? (
              <Check />
            ) : (
              <b />
            )}
            <span
              style={
                flankRange
                  ? {
                      left: Math.max(36, 13 + ringRadius + 6 - offsetX),
                      top: "50%",
                      transform: "translateY(-50%)",
                    }
                  : undefined
              }
            >
              {Math.round(
                waypoint ? V.Distance(ship.pos, waypoint) : ship.distance,
              )}{" "}
              m
            </span>
          </div>
        )}
      <Reticle pose={pose} ship={ship} input={input} boost={key("boost")} />
      {!ship.fight && !ship.freight && (
        <div className="assist">
          {ship.dockable ? (
            <>
              <kbd>{key("dock")}</kbd>
              {" " + t("S’amarrer")}
            </>
          ) : (
            <>
              <kbd>{key("assist")}</kbd>{" "}
              {pilot.settings.toggleGuide
                ? guide
                  ? t("Couper le guidage")
                  : t("Activer le guidage")
                : guide
                  ? t("Guidage actif")
                  : t("Maintenir pour le guidage")}
            </>
          )}
        </div>
      )}
      <Reactor ship={ship} boost={key("boost")} />
      <FlightAlert
        ship={ship}
        left={key("left")}
        right={key("right")}
        brake={key("brake")}
        bypass={!!waypoint}
        cruising={guide}
        obstacle={input.obstacleCenter}
      />
      <div className="gauges">
        {(
          [
            [
              t("Bouclier"),
              (100 * ship.shield) / ship.specs.shield,
              <Shield />,
            ],
            [t("Coque"), ship.hull, <Navigation />],
            [t("Énergie"), ship.energy, <Zap />],
          ] as const
        ).map(([name, value, icon]) => (
          <div key={name}>
            {icon}
            {name}
            <div>
              <i style={{ width: value + "%" }} />
            </div>
            {Math.round(value)}%
          </div>
        ))}
      </div>
      <div className="speed">
        <b>{Math.round(ship.speed)}</b> m/s
        <br />
        <span>
          {driveNotice && ship.time < driveNotice.until
            ? t(driveNotice.text)
            : input.travel
              ? key("brake") + " · " + t("Freiner")
              : ship.freight?.lane
                ? t("Voie rapide")
                : guide
                  ? "Auto"
                  : ship.boosting
                    ? t("Postcombustion")
                    : input.keys.has("drift")
                      ? t("Dérive")
                      : key("forward") + " / " + key("brake") + "　" + t("Gaz")}
        </span>
      </div>
      <svg className="radar" viewBox="-110 -110 220 220">
        <circle r="102" />
        <circle r="55" />
        <path d="M-102 0H102M0 -102V102M-55 -85L0 0 55 -85" />
        <path
          d={contacts}
          stroke="#b5cada"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        {civilTraffic(ship).map(({ pos, rival, noria }, i) => {
          if (V.DistanceSquared(ship.pos, pos) > 500 ** 2) return null;
          const p = rel(pos);
          return (
            <rect
              key={"traffic" + i}
              data-traffic={noria ? "noria" : rival ? "ibis" : "civil"}
              x={p.x * 0.19 - 4}
              y={-p.z * 0.19 - 4}
              width={8}
              height={8}
              fill="none"
              rx={noria ? 4 : 0}
              stroke={noria ? "#5affcf" : rival ? "#dfabff" : "#ffc38a"}
              strokeWidth={2.5}
            />
          );
        })}
        {ship.fight?.arrival && (
          <circle
            cx={(r.x * 94) / Math.max(500, Math.hypot(r.x, r.z))}
            cy={(-r.z * 94) / Math.max(500, Math.hypot(r.x, r.z))}
            r={10}
            stroke={ship.fight.nadir ? "#72edff" : "#ffce58"}
            strokeWidth={3}
            strokeDasharray="5 3"
            fill="none"
          />
        )}
        {ship.fight?.enemies.map((e) => {
          const p = rel(e.pos),
            m = 99 / Math.max(500, Math.hypot(p.x, p.z));
          if (e.boss && ship.fight?.nadir)
            return (
              <path
                key={e.id}
                d="M0 -12 L12 0 L0 12 L-12 0Z M0 -5L-5 0L0 5L5 0Z"
                transform={`translate(${p.x * m} ${-p.z * m})`}
                fillRule="evenodd"
                fill={ship.fight.laserPhase ? "#ff6aa3" : "#72edff"}
                stroke="#fff"
              />
            );
          if (e.elite)
            return (
              <path
                key={e.id}
                d={
                  e.id === mantaId
                    ? "M0 -9L13 5L0 1L-13 5Z"
                    : "M0 -9L8 0L0 9L-8 0Z"
                }
                transform={`translate(${p.x * m} ${-p.z * m})`}
                stroke="#fff"
                strokeWidth="2"
                fill={e.id === mantaId ? "#ffca55" : "#ff6dc7"}
              />
            );
          return (
            <circle
              key={e.id}
              cx={p.x * m}
              cy={-p.z * m}
              r={5}
              fill="#ff655a"
            />
          );
        })}
        {attackerPos && (
          <circle
            data-shooter={attacker!.id}
            cx={
              (attackerPos.x * 99) /
              Math.max(500, Math.hypot(attackerPos.x, attackerPos.z))
            }
            cy={
              (-attackerPos.z * 99) /
              Math.max(500, Math.hypot(attackerPos.x, attackerPos.z))
            }
            r={12}
            stroke="#ff84be"
            strokeWidth={4}
            fill="none"
          />
        )}
        {pod && (
          <path
            transform={`translate(${(pod.x * 95) / Math.max(500, Math.hypot(pod.x, pod.z))} ${(-pod.z * 95) / Math.max(500, Math.hypot(pod.x, pod.z))})`}
            d="M-6 0H6M0 -6V6"
            stroke="#ffc770"
            strokeWidth="4"
          />
        )}
        {ship.group?.members.slice(0, raid ? 2 : 3).map((w, i) => {
          const p = rel(V.FromArray(w.p)),
            m = 98 / Math.max(500, Math.hypot(p.x, p.z));
          if (!raid && Math.round(wingDistance(ship, w)) > lateDistance)
            return (
              <path
                key={"ally" + i}
                transform={`translate(${p.x * m} ${-p.z * m})`}
                d="M0 -9L8 0L0 9L-8 0Z"
                stroke="#ffe1ad"
                strokeWidth="2"
                fill="#ff983e"
                data-ally="late"
              />
            );
          return (
            <circle
              key={"ally" + i}
              cx={p.x * m}
              cy={-p.z * m}
              r={4}
              fill="#60ffdf"
            />
          );
        })}
        {wing && (
          <circle
            cx={(wing.x * 95) / Math.max(500, Math.hypot(wing.x, wing.z))}
            cy={(-wing.z * 95) / Math.max(500, Math.hypot(wing.x, wing.z))}
            r={5}
            fill="#65eaff"
          />
        )}
        {customs && (
          <path
            d="M0 -7L7 0L0 7L-7 0Z"
            fill="#ffca72"
            stroke="#ff8148"
            strokeWidth="2"
            transform={`translate(${(customs.x * 84) / Math.max(500, Math.hypot(customs.x, customs.z))} ${(-customs.z * 84) / Math.max(500, Math.hypot(customs.x, customs.z))})`}
          />
        )}
        {enemy && (
          <circle
            cx={(enemy.x * 95) / Math.max(500, Math.hypot(enemy.x, enemy.z))}
            cy={(-enemy.z * 95) / Math.max(500, Math.hypot(enemy.x, enemy.z))}
            r={6}
            fill="#ff655a"
          />
        )}
        {ally && (
          <rect
            width={10}
            height={10}
            x={(ally.x * 96) / Math.max(500, Math.hypot(ally.x, ally.z)) - 5}
            y={(-ally.z * 96) / Math.max(500, Math.hypot(ally.x, ally.z)) - 5}
            fill="#78fcd5"
          />
        )}
        <path d="M0 -8L6 7 0 4 -6 7Z" fill="white" />
        <circle
          cx={(r.x * 99) / Math.max(500, Math.hypot(r.x, r.z))}
          cy={(-r.z * 99) / Math.max(500, Math.hypot(r.x, r.z))}
          r={6}
          fill="orange"
        />
      </svg>
    </div>
  );
}
// Preserve local selections without rendering the hidden hangar on every frame.
const Hangar = memo(Expedition, (prev, next) => prev.training && next.training);

function App() {
  const [, draw] = useState(0);
  const language = pilot.settings.language === "en" ? "en" : "fr";
  const t = translator(language);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = "LancerASTRA — " + t("La Fracture");
    canvas.setAttribute(
      "aria-label",
      language === "en" ? "Khepri orbit" : "Orbite de Khepri",
    );
  }, [language, t]);
  useEffect(() => {
    refresh = () => draw((t) => t + 1);
    refresh();
  }, []);
  const overlay =
    panel ||
    (mode !== "priorities" &&
      mode !== "berth" &&
      mode !== "tessa" &&
      mode !== "journal" &&
      mode !== "atlas" &&
      mode !== "market" &&
      mode !== "menu" &&
      mode !== "flight" &&
      mode !== "expedition");
  return (
    <LanguageContext.Provider value={language}>
      {mode === "menu" && !panel && <Menu />}
      {(mode === "expedition" || (range && rangeOrigin === "expedition")) && (
        <div hidden={!!range}>
          <Hangar
            train={train}
            training={!!range}
            strafe={
              key("left") + (language === "en" ? " or " : " ou ") + key("right")
            }
            assist={key("assist")}
            inspect={world.inspect}
            abilityKey={key("ability")}
            key={report ? "bilan" : (pilot.run?.phase ?? "hangar")}
            run={pilot.run}
            bank={bank()}
            report={report}
            flightReturn={flightReturn}
            prioritiesKey={key("priorities")}
            chooseReturn={chooseReturn}
            store={(run) => {
              sound();
              storeRun(run);
            }}
            invest={(legacy) => {
              sound();
              pilot = { ...pilot, legacy };
              persist();
              refresh();
            }}
            exit={() => change("menu")}
            settle={(lost) => conclude(pilot.run!, lost)}
            again={() =>
              report?.run.fromRift && pilot.sector ? sector() : expedition()
            }
          />
        </div>
      )}
      {mode === "priorities" && (
        <Priorities
          ship={ship}
          bank={bank()}
          run={pilot.run}
          selected={focusOf(ship, bank())}
          here={ship.nav?.system ?? "khepri"}
          choose={choosePriority}
          close={togglePriorities}
          logbook={openJournal}
          journalKey={key("journal")}
        />
      )}
      {mode === "journal" && (
        <Journal
          depart={choosePriority}
          followStory={followStory}
          binding={key}
          inBay={berthTime !== undefined}
          initialFocus={journalEntry}
          dockKey={key("dock")}
          suspended={pilot.run}
          onPact={managePact}
          buy={buyAtStation}
          board={boardCraft}
          s={ship}
          b={bank()}
          close={openJournal}
          fly={navigate}
          act={(id, action) => {
            const b = bank(),
              next = updateJob(ship, b, id, action);
            if (next === b) return;
            if (
              ship.nav?.tracking === id &&
              (action === "drop" || action === "claim")
            )
              ship.nav = {
                ...ship.nav,
                tracking: undefined,
                shortcut: undefined,
                destination: undefined,
                endpoint: undefined,
              };
            pilot = { ...pilot, legacy: next };
            audio.play(action === "claim" ? "loot" : "select");
            checkpoint();
            refresh();
          }}
          quick={(job) => {
            change("flight");
            if (job === "market") toggleMarket();
            else if (job === "local") dockAction();
            else travel(job);
          }}
        />
      )}
      {mode === "atlas" && (
        <Atlas
          flyExpress={navigate}
          dropExpress={() => {
            if (mode !== "atlas" || !ship.express) return;
            ship.express = undefined;
            checkpoint();
            sound();
            refresh();
          }}
          driveKey={key("travel")}
          plotRoute={(index, destination) =>
            ship.nav?.destination === destination &&
            ship.nav.endpoint !== undefined
              ? atlas()
              : navigate(index, undefined, destination)
          }
          ship={ship}
          bank={bank()}
          select={navigate}
          close={atlas}
          sync={() => {
            if (ship.group) {
              ship.group.sync = !ship.group.sync;
              sound();
              checkpoint();
              refresh();
            }
          }}
          group={formation}
          spread={spread}
          order={directWing}
          mira={orderCourier}
          tessa={convoyControl}
        />
      )}
      {mode === "market" && (
        <Market
          ship={ship}
          bank={bank()}
          close={toggleMarket}
          act={() => dockAction()}
          buy={dockAction}
          board={boardCraft}
          order={orderCourier}
          escort={beginEscort}
          cancel={cancelEscort}
          signal={followSignal}
        />
      )}
      {mode === "tessa" && (
        <Blockade
          bank={bank()}
          busy={!!pilot.run}
          signal={key("ability")}
          close={back}
          jam={jamPatrol}
          engage={engagePatrol}
        />
      )}
      {mode === "berth" && berthTime !== undefined && (
        <Berth
          ship={ship}
          time={berthTime}
          cargo={
            berthTime === berthSeconds ? consignment(ship, bank()) : undefined
          }
          best={bank().expressBests}
          express={(from) => {
            if (
              mode !== "berth" ||
              berthTime !== berthSeconds ||
              bayPayment !== undefined
            )
              return;
            if (from) {
              const pad = berthPose(ship, berthSeconds);
              const next = startExpress(ship, bank(), from);
              if (!next) return;
              pilot = { ...pilot, legacy: next };
              receipt = { text: "", until: 0 };
              takeOff(pad);
              audio.play("select");
            } else {
              const before = bank();
              const next = settleExpress(ship, before);
              if (!next) return;
              pilot = { ...pilot, legacy: next };
              bayPayment = next.credits - before.credits;
              checkpoint();
              audio.play("success");
              refresh();
            }
          }}
          transfer={transferCargo}
          payment={bayPayment}
          balance={bank().credits}
          showReturn={() => {
            bayPayment = undefined;
            refresh();
          }}
          shortcut={key("berth")}
          journal={key("journal")}
          advance={berth}
          service={bayService}
          close={berthTime === berthSeconds ? berth : back}
        />
      )}
      {mode === "flight" &&
        (departure ? (
          <Launch
            departure={departure}
            shortcut={key("berth")}
            skip={skipLaunch}
            guide={
              ship.dockable
                ? undefined
                : () => {
                    skipLaunch();
                    toggleCruise();
                  }
            }
          />
        ) : (
          <HUD />
        ))}
      {overlay &&
        (range instanceof PursuitSession ? (
          <PursuitPanel
            session={range}
            leave={leaveRange}
            menu={rangeOrigin === "menu"}
            resume={back}
            assist={key("assist")}
            toggle={!!pilot.settings.toggleGuide}
            retry={(pass: Pass) => {
              if (!(range instanceof PursuitSession)) return;
              sound();
              range.restart(pass);
              startTrial(range);
            }}
          />
        ) : range instanceof EvasionSession ? (
          <EvasionPanel
            session={range}
            retry={train}
            resume={back}
            leave={leaveRange}
            menu={rangeOrigin === "menu"}
            ability={key("ability")}
            strafe={key("left") + " / " + key("right")}
          />
        ) : range ? (
          <RangePanel
            session={range}
            retry={train}
            resume={back}
            leave={leaveRange}
            menu={rangeOrigin === "menu"}
            assist={key("assist")}
            weapon={key("weapon")}
          />
        ) : (
          <Overlay />
        ))}
      {noStorage && (
        <div className="warning">{t("Sauvegarde locale indisponible")}</div>
      )}
      {pilot.settings.fps && ready && (
        <div className="fps">
          {world.eng.isWebGPU ? "WebGPU" : "WebGL 2"} · {fps} FPS{" "}
          {pilot.settings.quality === "Auto"
            ? " · " + Math.round(world.scale * 100) + " %"
            : ""}
        </div>
      )}
    </LanguageContext.Provider>
  );
}
createRoot(document.querySelector("#root")!).render(<App />);
async function init() {
  try {
    pilot = await restore();
    const keys = pilot.settings.keys;
    // Keep existing custom bindings when upgrading the 0.1 pilot.
    for (const action of actions)
      if (
        !keys[action] ||
        (action === "travel" &&
          actions.some(
            (other) => other !== action && keys[other] === keys.travel,
          ))
      ) {
        keys[action] = [
          bindings[action],
          "KeyT",
          "KeyY",
          "KeyU",
          ...Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (k) => "Key" + k),
        ].find((k) => !Object.values(keys).includes(k))!;
      }
    pilot.settings.handling ??= "Souple";
  } catch {
    noStorage = true;
  }
  world = await makeWorld(canvas);
  let lastBerth: number | undefined;
  let last = performance.now(),
    acc = 0,
    display = 0,
    lastDraw = 0;
  world.eng.runRenderLoop(() => {
    const now = performance.now(),
      dt = Math.max(0, Math.min(1, (now - last) / 1000));
    last = now;
    if (
      mode === "berth" &&
      berthTime !== undefined &&
      berthTime < berthSeconds &&
      !document.hidden
    ) {
      const before = berthTime;
      berthTime = Math.min(berthSeconds, berthTime + Math.min(0.12, dt));
      if (before < 1 && berthTime >= 1) audio.play("resonance");
      if (berthTime === berthSeconds) {
        lockBerth(ship);
        checkpoint();
        audio.play("lock");
      }
      refresh();
    }
    if (departure) {
      const before = departure.time;
      if (!document.hidden) departure.time += Math.min(0.18, dt);
      if (before < 1.34 && departure.time >= 1.34) audio.play("boost");
      if (departure.time >= launchSeconds) skipLaunch();
      acc = 0;
    } else if (mode === "flight") {
      ship.stable = !!pilot.settings.stable;
      input.toggleGuide = pilot.settings.toggleGuide;
      input.direct = pilot.settings.handling === "Direct";
      acc += dt;
      while (acc >= step && mode === "flight") {
        Object.assign(
          input,
          pointerAim(
            input.pointerX,
            input.pointerY,
            innerWidth,
            innerHeight,
            ship.fov,
          ),
        );
        prev.copyFrom(ship.pos);
        orientation.copyFrom(ship.q);
        const heard = ship.freight?.discovered,
          scans = ship.freight?.scans,
          inLane = ship.freight?.lane;
        const raid = ship.courier?.escort,
          warning = raid && ambushWarning(ship.courier!),
          rescuePhase = raid?.rescue?.phase,
          lastShot = raid?.flash,
          raidHot = raid?.hot,
          lastHit = raid?.hit,
          kills = raid?.kills,
          wave = raid?.wave;
        const encounter = ship.fight;
        const arrival = encounter?.arrival,
          volley = encounter?.volley,
          beamBefore = encounter?.beam,
          challengeKills = encounter?.kills;
        const nearby = approaching(ship);
        const trace = ship.haul?.kind === "sealed" && ship.haul.trace;
        const clockBefore = Math.floor(ship.time);
        const stage = ship.stage,
          hit = ship.hit,
          stop = ship.guidanceStop,
          scanning = ship.fight?.scan?.remaining,
          wasHot = ship.fight?.hot,
          wasReady = ship.drive.ready,
          result = range ? "flight" : ship.tick(input, pilot.legacy?.network);
        if (range) {
          range.tick(input);
          if (range.finished) {
            change("pause");
            audio.play(range.interrupted ? "lost" : "ready");
            break;
          }
        }
        if (ship.freight && result === "flight") {
          const rescue =
            ship.nav?.system === "voile" && tickNoria(ship, bank());
          if (rescue) {
            pilot = { ...pilot, legacy: rescue.bank };
            if (rescue.event === "saved") {
              clear();
              ship.throttle = 0;
              receipt = {
                text: "Noria secouru · +" + rescueFee + " CR",
                until: ship.time + 5,
              };
              audio.play("loot");
            } else if (rescue.event === "broken") {
              receipt = {
                text: "Liaison perdue · Rapproche-toi et freine",
                until: ship.time + 3,
              };
              audio.play("warning");
            } else {
              audio.play(rescue.event === "greeting" ? "select" : "resonance");
            }
            checkpoint();
          }
          if (arriveExpress(ship)) {
            audio.play("lock");
            checkpoint();
          }
          if (!nearby && approaching(ship)) audio.play("warning");
          if (ship.guidanceStop !== undefined && ship.guidanceStop !== stop)
            audio.play("warning");
          if (
            trace !== false &&
            trace < 1 &&
            ship.haul?.kind === "sealed" &&
            ship.haul.trace >= 1
          ) {
            audio.play("warning");
            checkpoint();
          }
          const previous = pilot.legacy;
          const discovery = previous && discoverPassage(ship, previous);
          if (discovery && discovery !== previous) {
            pilot = { ...pilot, legacy: discovery };
            receipt = {
              text: "Trou de ver cartographié · Carte mise à jour",
              until: ship.time + 6,
            };
            audio.play("resonance");
            checkpoint();
          }
          if (crossing(ship, prev, pilot.legacy?.network?.seed)) {
            if (!bank().network)
              pilot = {
                ...pilot,
                legacy: { ...bank(), network: network(bank()) },
              };
            travel();
          }
          if (bank().network && Math.floor(ship.time) > clockBefore) {
            const job = bank().network?.convoy,
              next = simulate(bank(), ship);
            pilot = { ...pilot, legacy: next };
            if (job && job.cover !== 8 && next.network?.convoy?.cover === 8) {
              receipt = {
                text: "Tessa protégée · 90 CR à l’arrivée",
                until: ship.time + 4,
              };
              audio.play("ready");
              checkpoint();
            }
            if (job && !next.network?.convoy) {
              receipt = {
                text: job.intercepted
                  ? "Tessa · Fret intercepté"
                  : "Tessa · +" + job.fee + " CR",
                until: ship.time + 5,
              };
              audio.play(job.intercepted ? "warning" : "loot");
              checkpoint();
            }
          }
        }
        if (ship.fight) {
          for (const cue of ship.fight.events.splice(0)) {
            audio.play(
              cue,
              cue === "hit" || cue === "explosion" ? ship.fight.lastPan : 0,
            );
          }
          if (
            ((scanning && ship.fight.scan?.remaining === 0) ||
              (ship.fight.sector?.blockade !== undefined &&
                challengeKills !== ship.fight.kills) ||
              ((ship.fight.sector?.manta || ship.fight.sector?.nadir) &&
                (arrival !== ship.fight.arrival ||
                  volley !== ship.fight.volley ||
                  beamBefore !== ship.fight.beam ||
                  challengeKills !== ship.fight.kills))) &&
            result === "flight"
          )
            checkpoint();
          if (wasHot !== ship.fight.hot)
            audio.play(ship.fight.hot ? "hot" : "ready");
        }
        if (!wasReady && ship.drive.exhausted && ship.drive.ready)
          audio.play("ready");
        if (ship.drive.cooling === ship.drive.spec.cooldownSeconds)
          audio.play("empty");
        if (ship.courier && ship.freight) {
          if (raid) {
            if (raid.flash > (lastShot ?? 0))
              audio.play(raid.gun === "laser" ? "shoot" : "cannon");
            if (raid.hit > (lastHit ?? 0)) audio.play("convoy");
            if (raid.hot !== raidHot) audio.play(raid.hot ? "hot" : "ready");
            if (raid.kills !== kills) audio.play("explosion");
            if (
              raid.plan === undefined
                ? raid.wave !== wave
                : !warning && ambushWarning(ship.courier)
            )
              audio.play("warning");
            if (raid.rescue && raid.rescue.phase !== rescuePhase) {
              if (raid.rescue.phase === "appel") audio.play("select");
              if (raid.rescue.phase === "à bord") audio.play("loot");
              checkpoint();
            }
          }
          if (ship.courier.mandate) {
            const updated = arriveEscort(ship, bank());
            if (updated !== bank()) {
              pilot = { ...pilot, legacy: updated };
              const ok = !!updated.pacts?.active;
              receipt = {
                text: ok
                  ? "Mira sauvée · Décision à quai"
                  : "Échec · " + updated.pacts!.history[0].delta,
                until: ship.time + 6,
              };
              input.fire = input.tap = false;
              audio.play(ok ? "success" : "lost");
              checkpoint();
            }
          }
          const settled = collect(ship, bank());
          if (settled) {
            const rescued = !bank().pilotRescued && settled.pilotRescued;
            const fee = settled.credits - bank().credits;
            pilot = { ...pilot, legacy: settled };
            receipt = {
              text: raid
                ? fee
                  ? "Escorte réussie · +" +
                    fee +
                    " CR" +
                    (rescued ? " dont " + rescuePay + " de Sol" : "")
                  : "Escorte perdue · Mira a évacué"
                : "Mira · Livraison +" + fee + " CR",
              until: ship.time + 5,
            };
            audio.play(fee ? "success" : "lost");
            input.fire = input.tap = false;
            checkpoint();
          }
        }
        if (inLane && (scans !== ship.freight?.scans || !ship.freight?.lane)) {
          audio.play(scans !== ship.freight?.scans ? "loot" : "select");
          checkpoint();
        }
        if (!heard && ship.freight?.discovered) {
          audio.play("select");
          checkpoint();
        }
        if (stage !== ship.stage) audio.play("loot");
        const incoming = ship.fight?.impact;
        if (incoming && incoming.at === ship.fight?.time)
          audio.play(incoming.hull ? "damage" : "shield", incoming.pan);
        else if (hit < ship.hit) audio.play("damage");
        if (result !== "flight") {
          if (ship.fight?.sector && pilot.run) {
            const lost = result === "lost";
            const next = finishSector(pilot.run, ship, lost);
            if (
              lost ||
              next.path.at(-1)?.sentinel ||
              next.path.at(-1)?.mandate ||
              next.path.at(-1)?.blockade !== undefined ||
              next.path.length === flightLength(next)
            )
              conclude(next, lost, lost ? "destruction" : undefined);
            else storeRun(next);
          } else change(result);
          audio.play(result === "success" ? "success" : "lost");
        }
        acc -= step;
      }
      if (
        mode === "flight" &&
        (ship.freight || ship.fight?.sector) &&
        ship.time - lastCheckpoint >= 5
      )
        checkpoint();
      if (mode !== "flight") acc = 0;
      if (mode === "flight" && ship.freight) travelFeedback();
      audio.update(
        pilot.settings,
        mode === "flight" ? ship : undefined,
        input.travel,
      );
    } else acc = 0;
    if (
      (panel ||
        (mode === "expedition" && !world.inspectionChanged) ||
        (mode === "berth" &&
          berthTime === berthSeconds &&
          lastBerth === berthSeconds) ||
        mode === "pause" ||
        mode === "priorities" ||
        mode === "tessa" ||
        mode === "journal" ||
        mode === "atlas" ||
        mode === "market" ||
        mode === "success" ||
        mode === "lost") &&
      now - lastDraw < 500
    )
      return;
    lastDraw = now;
    lastBerth = berthTime;
    pose = {
      pos: V.Lerp(prev, ship.pos, acc / step),
      q: Q.Slerp(orientation, ship.q, acc / step),
    };
    world.render(
      ship,
      mode === "menu" || mode === "expedition",
      !departure && (mode === "flight" || mode === "menu") ? dt : 0,
      pilot.settings,
      pose.pos,
      pose.q,
      pilot.legacy?.craft ?? "vanguard",
      pilot.legacy?.network,
      pilot.legacy?.scans,
      visiblePods(ship, pilot.legacy),
      berthTime,
      departure,
    );
    if (!ready && world.eng.frameId > 1) {
      ready = true;
      refresh();
    }
    if (pilot.settings.fps && now - display > 450) {
      fps = Math.round(world.eng.getFps());
      display = now;
      if (mode !== "flight") refresh();
    }
    // Commit projected brackets in the same animation frame as their meshes.
    if (mode === "flight") flushSync(refresh);
  });
}
init().catch((e) => {
  console.error(e);
  error = true;
  refresh();
});
