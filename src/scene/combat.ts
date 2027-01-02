import {
  passClock,
  peelWeight,
  fighterPhase,
  fliesPasses,
  aimSeconds,
  type Enemy,
} from "../flight/combat";
import { wake } from "./wake";
import { rangeTarget } from "./range";
import { nadirCrown } from "./nadir";
import { arrivalGate, mantaScene } from "./manta";
import { iris } from "./janus";
import { customsField } from "./customs";
import { supportScene } from "./support";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { heading } from "./heading";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { ringMesh } from "./ring";
import type { Scene } from "@babylonjs/core/scene";
import type { ShipState } from "../flight/model";
import { workshop, paint, flare, vec } from "./parts";

export function interceptor(s: Scene, boss: boolean) {
  const { root, finish, box, tube, hull } = workshop(s, "Corsaire");
  const steel = paint(s, "#48516b"),
    black = paint(s, "#131929"),
    red = paint(s, "#c82b22", 0.16),
    bright = paint(s, "#ff432c", 1.9);
  hull(steel, [-9, 0, 4, 0, 2], [-1, 0, 5, 0, 3], [7, 0, 2, 0, 1.3]);
  hull(black, [-4, 0, 3, 1, 1.5], [1, 0, 3, 1.55, 2], [8, 0, 1.4, 0.4, 0.7]);
  box(bright, 0, 0.4, 8, 2.4, 0.72, 0.44);
  for (const k of [-1, 1]) {
    hull(
      red,
      [-7, k * 4, 2, 0, 1.7],
      [-2, k * 7, 4, 0.5, 1.8],
      [5, k * 11, 2, 1.9, 1.3],
      [11, k * 12, 0.3, 2, 0.4],
    );
    hull(
      black,
      [-6, k * 8, 1.4, 0, 1.8],
      [2, k * 10, 1.9, 0.8, 2],
      [8, k * 12, 0.5, 1, 0.6],
    );
    tube(steel, k * 9.5, 0, 3, 2, 11, 1.4);
    tube(bright, k * 9.5, 0, 8.7, 1.2, 0.7);
    tube(bright, k * 2, 0, -9, 2, 1);
    if (boss) {
      hull(
        steel,
        [-10, k * 5, 1.6, 0, 2],
        [-3, k * 8, 2, 0, 6],
        [5, k * 8, 1.1, 0, 4],
      );
      for (const h of [-1, 1]) {
        hull(
          red,
          [-9, k * 10, 2, h * 6, 1],
          [-4, k * 8, 2, h * 5, 2],
          [4, k * 7, 1, h * 4, 1],
        );
        tube(black, k * 7, h * 4, 4, 2, 9);
        tube(bright, k * 7, h * 4, 8.6, 1.5, 0.4);
      }
    }
  }
  finish();
  if (boss) root.scaling.setAll(2.6);
  const shield = CreateSphere("Impact", { diameter: 28, segments: 10 }, s);
  shield.scaling.y = 0.62;
  shield.parent = root;
  const field = paint(s, "#ff8948", 1);
  field.alpha = 0.4;
  shield.material = field;
  const flash = flare(s, "#ff2517", 39, root);
  flash.position.z = 10;
  return { root, shield, flash };
}
export function combatScene(s: Scene) {
  const support = supportScene(s);
  let trainingWake: ReturnType<typeof wake> | undefined;
  // Only the selected fighter gets a ribbon. Reset its history on handoff.
  let hostileWake: ReturnType<typeof wake> | undefined,
    trailTarget: Enemy | undefined;
  const nozzles = [-2, 2];
  const opponents = [false, false, false, true].map((boss) =>
    interceptor(s, boss),
  );
  const beamCore = CreateBox("Rayon du Lynx", {}, s),
    beamGlow = CreateBox("Couronne laser", {}, s);
  const energy = paint(s, "#ff4bbd", 2.4),
    core = paint(s, "#fff2e3", 2.2),
    glow = paint(s, "#ed208c", 1.9);
  glow.alpha = 0.31;
  beamGlow.material = glow;
  const crest = workshop(s, "Lynx");
  for (const k of [-1, 1]) {
    crest.hull(
      energy,
      [-11, k * 7, 0.38, 1.2, 1.1],
      [-5, k * 8, 0.6, 2.4, 1.9],
      [5, k * 11, 0.38, 3, 0.94],
      [12, k * 13, 0.16, 2, 0.56],
    );
    crest.tube(energy, k * 2, 0, 9, 1.5, 5);
  }
  crest.finish();
  crest.root.parent = opponents[0].root;
  const colors = {
    burst: "#ff7942",
    sustain: "#47ffd5",
    drone: "#43ffd4",
    manta: "#ffb637",
    laser: "#55e9ff",
    prism: "#ad80ff",
    ruby: "#ff4873",
    ion: "#4fffa8",
    siege: "#ff7933",
    shell: "#ffc443",
    missile: "#fff6d8",
    hostile: "#ff3423",
    plasma: "#ff3e86",
    repair: "#42ffba",
    archive: "#ca86ff",
    blast: "#ff7738",
    hit: "#ffde83",
  };
  const mats = Object.fromEntries(
    Object.entries(colors).map(([k, c]) => [k, paint(s, c, 1.8)]),
  );
  function projectile() {
    const p = CreateBox("Projectile", {}, s);
    return p;
  }
  function burst() {
    const root = new TransformNode("Déflagration", s);
    const glow = flare(s, "#ffb056", 2.4, root);
    const shell = ringMesh(
      "Onde",
      { diameter: 1.5, thickness: 0.025, tessellation: 30 },
      s,
    );
    shell.parent = root;
    const shards = Array.from({ length: 10 }, (_, i) => {
      const p = CreateBox(
        "Éclat",
        { width: 0.035, height: 0.035, depth: 0.19 },
        s,
      );
      const dir = vec(
        Math.cos(i * 2.4),
        Math.sin(i * 2.4),
        Math.sin(i * 4.1),
      ).normalize();
      p.position = dir.scale(0.5 + i * 0.044);
      p.rotationQuaternion = heading(dir);
      return p;
    });
    // Shards expand together. Bake their local poses once for one draw per burst.
    const sparks = Mesh.MergeMeshes(shards, true)!;
    sparks.parent = root;
    sparks.isPickable = false;
    return { root, glow, shell, sparks };
  }
  function cell() {
    const base = CreateBox("Récupération", { size: 4 }, s);
    const halo = flare(s, "#53ffcd", 26, base);
    const ring = ringMesh(
      "Archive",
      { diameter: 9, thickness: 0.35, tessellation: 30 },
      s,
    );
    ring.material = mats.archive;
    ring.parent = base;
    return { base, halo, ring };
  }
  const shots: ReturnType<typeof projectile>[] = [];
  const wakes: ReturnType<typeof projectile>[] = [];
  const bolts: TransformNode[] = [];
  function mantaBolt() {
    const root = new TransformNode("Plasma de Manta", s);
    const shot = CreateSphere(
      "Cœur de plasma",
      { diameter: 1.95, segments: 6 },
      s,
    );
    shot.parent = root;
    shot.material = mats.manta;
    shot.scaling.z = 3.5;
    flare(s, "#ff8814", 13, root);
    return root;
  }
  const plasma = paint(s, "#ffa229", 2.4);
  plasma.alpha = 0.55;
  plasma.disableDepthWrite = true;
  let nadir: ReturnType<typeof nadirCrown> | undefined,
    gate: ReturnType<typeof arrivalGate> | undefined;
  let manta: ReturnType<typeof mantaScene> | undefined;
  let armor: ReturnType<typeof iris> | undefined;
  let crown: TransformNode | undefined;
  let scythes: TransformNode | undefined;
  function spectre() {
    const a = workshop(s, "Spectre");
    const armor = paint(s, "#322249"),
      edge = paint(s, "#be71ff", 1.8);
    for (const side of [-1, 1]) {
      a.hull(
        armor,
        [-11, side * 5, 2, 0, 1.5],
        [-6, side * 10, 3, 0, 2.5],
        [3, side * 16, 2.4, 0, 2],
        [16, side * 13, 0.3, 0, 0.5],
      );
      a.hull(
        edge,
        [-6, side * 12, 0.6, 0, 1.2],
        [3, side * 18, 0.75, 0, 1.3],
        [16, side * 13, 0.3, 0, 0.6],
      );
      a.tube(edge, 0, side * 4, 1, 1.2, 13);
    }
    const root = a.finish();
    root.parent = opponents[0].root;
    return root;
  }
  let debris: TransformNode | undefined;
  function wreck() {
    const a = workshop(s, "Épave de la Fracture");
    const metal = paint(s, "#565970"),
      dark = paint(s, "#191c2e");
    a.hull(metal, [-10, 0, 4, 0, 2], [0, 0, 5, 0, 3], [12, 0, 1, 0, 1]);
    a.hull(dark, [0, 0, 3, 2, 1], [4, 0, 2, 2, 2], [10, 0, 1, 1, 0.7]);
    a.hull(metal, [-12, -14, 2, 1, 1.3], [-6, -9, 6, 0, 1], [4, -4, 2, 0, 1]);
    a.box(metal, 11, 2, 0, 10, 1.4, 6).rotation.z = 0.66;
    for (let j = 0; j < 9; j++) {
      const t = j * 2.4;
      a.box(
        j % 3 ? dark : mats.shell,
        7 + 5 * Math.cos(t),
        Math.sin(t) * 5,
        j - 8,
        1,
        1.8,
        1,
      ).rotation.x = t;
    }
    a.box(mats.shell, 0, 0, -10, 6, 1, 0.4);
    const root = a.finish();
    flare(s, "#ffa440", 28, root).position.z = -10;
    return root;
  }
  const bursts: ReturnType<typeof burst>[] = [];
  const cells: ReturnType<typeof cell>[] = [];
  let target: ReturnType<typeof rangeTarget> | undefined;
  let field: ReturnType<typeof customsField> | undefined;
  return (ship: ShipState, menu: boolean, eco: boolean) => {
    support(ship, menu);
    const f = menu ? undefined : ship.fight;
    if (f?.scan && f.scan.cleared === undefined) {
      field ??= customsField(s);
      field.root.setEnabled(true);
      field.update(f.scan, ship.pos.z, ship.pos.y);
    } else field?.root.setEnabled(false);
    const janus = !!(f?.sector?.janus && f.enemies.some((e) => e.boss));
    if (janus) armor ??= iris(s, opponents[3].root);
    armor?.(
      janus,
      f?.splitAt === undefined ? 0 : f.time - f.splitAt,
      ship.time,
    );
    const zenith = f?.sector?.sentinel && f.enemies.find((e) => e.boss);
    if (zenith) {
      if (!crown) {
        const a = workshop(s, "Couronne solaire"),
          light = paint(s, "#ffab38", 2.3),
          dark = paint(s, "#362956");
        for (let i = 0; i < 12; i++) {
          const t = (i * Math.PI) / 6,
            x = Math.cos(t),
            y = Math.sin(t);
          a.box(dark, x * 11, y * 11, 0, 6, 1.3, 1.5).rotation.z = t;
          a.box(light, x * 13.7, y * 13.7, 0, 2.4, 0.74, 2).rotation.z = t;
        }
        a.part(
          ringMesh(
            "Corona",
            { diameter: 21, thickness: 0.5, tessellation: 64 },
            s,
          ),
          light,
        ).rotation.x = Math.PI / 2;
        crown = a.finish();
        crown.parent = opponents[3].root;
      }
      crown.rotation.z = f.time * (f.eclipse ? 1.65 : 0.56);
    }
    crown?.setEnabled(!!zenith);
    const beam = f?.beamLine();
    beamCore.setEnabled(!!beam);
    beamGlow.setEnabled(!!beam);
    if (beam) {
      const delta = beam.end.subtract(beam.start);
      const q = heading(delta);
      beamCore.material = beam.charging ? energy : core;
      const r = (beam.charging ? 0.34 : 1.65) * (f?.evasion ? 0.55 : 1);
      for (const mesh of [beamCore, beamGlow]) {
        mesh.position.copyFrom(V.Center(beam.start, beam.end));
        mesh.rotationQuaternion = q;
        const w = r * (mesh === beamCore ? 1 : 3.5);
        mesh.scaling.set(w, w, delta.length());
      }
    }
    if (f?.arrival) gate ??= arrivalGate(s);
    gate?.(f, ship.pos);
    if (f?.nadir) nadir ??= nadirCrown(s, opponents[3].root);
    nadir?.(f);
    if (f?.sector?.manta || f?.evasion?.jamming) manta ??= mantaScene(s);
    manta?.(f, ship.pos);
    const elite = f?.enemies.some((e) => e.id === 0 && e.elite);
    const shadow = !!(elite && f?.sector?.shadow);
    crest.root.setEnabled(!!elite && !shadow);
    if (shadow) {
      scythes ??= spectre();
      scythes.rotation.z = f!.time * (beam ? 0.25 : 0.08);
    }
    scythes?.setEnabled(shadow);
    const dummy = f?.drill || (f?.evasion && !f.evasion.jamming);
    if (dummy) target ??= rangeTarget(s);
    target?.(dummy ? f.focus : undefined, ship.pos, ship.time);
    if (f?.pursuit) trainingWake ??= wake(s);
    const focus = f?.focus;
    const trail =
      !eco &&
      !ship.stable &&
      f &&
      focus &&
      fliesPasses(f, focus) &&
      V.DistanceSquared(ship.pos, focus.pos) < 320 ** 2 &&
      focus.vel.lengthSquared() > 25 ** 2
        ? focus
        : undefined;
    if (trailTarget !== trail) {
      hostileWake?.(ship, ship.pos, ship.q, 0, nozzles, false);
      trailTarget = trail;
    }
    opponents.forEach(({ root, shield, flash }, id) => {
      const e = f?.enemies.find((v) => v.id === id);
      root.setEnabled(!!e && !f?.drill && !f?.evasion);
      if (e) {
        root.position.copyFrom(e.pos);
        root.rotationQuaternion = heading(
          f?.pursuit
            ? e.vel
            : beam && f?.beam?.source === e.id
              ? beam.end.subtract(beam.start)
              : ship.pos.subtract(e.pos),
          e.bank,
        );
        const phase = f && fighterPhase(f, e, V.Distance(ship.pos, e.pos));
        if (phase === "break" && e.vel.lengthSquared() > 1) {
          const pose = root.rotationQuaternion;
          Q.SlerpToRef(
            pose,
            heading(e.vel, e.bank),
            peelWeight(passClock(f!.time, id)),
            pose,
          );
        }
        if (trail === e) {
          hostileWake ??= wake(s, true);
          hostileWake(ship, e.pos, root.rotationQuaternion, -9, nozzles, true);
        }
        if (f?.pursuit)
          trainingWake!(
            ship,
            e.pos,
            root.rotationQuaternion,
            -9,
            nozzles,
            !ship.stable,
          );
        shield.setEnabled(e.flash > 0);
        flash.scaling.setAll(
          (beam && f?.beam?.source === e.id ? 1.35 : 0.28) +
            (phase === "aim"
              ? 0.82 * (1 - Math.max(0, e.shot) / aimSeconds)
              : 0) +
            (e.boss && !f?.laserPhase && e.shot < 1.2
              ? (1.2 - e.shot) * 1.6
              : 0),
        );
      }
    });
    if (trainingWake && !f?.pursuit)
      trainingWake(ship, ship.pos, ship.q, 0, nozzles, false);
    // Allocate on peak demand only. Inactive meshes stay disabled for reuse.
    let missiles = 0,
      boltsUsed = 0,
      shotsUsed = 0;
    f?.shots.forEach((v) => {
      if (v.tint === "manta") {
        const bolt = (bolts[boltsUsed++] ??= mantaBolt());
        bolt.setEnabled(true);
        bolt.position.copyFrom(v.pos);
        bolt.rotationQuaternion = heading(v.vel);
        return;
      }
      const p = (shots[shotsUsed++] ??= projectile());
      p.setEnabled(true);
      p.material = mats[v.tint ?? v.kind];
      p.position.copyFrom(v.pos);
      const w = {
        laser: 0.52,
        shell: 1.8,
        hostile: 1.5,
        plasma: 2.9,
        missile: 1.2,
      }[v.kind];
      const width = v.tint === "siege" ? 2.9 : v.tint === "ion" ? 1.24 : w;
      p.scaling.set(
        width,
        width,
        v.tint === "drone"
          ? 10
          : v.kind === "laser"
            ? 21
            : v.kind === "missile"
              ? 12
              : 7,
      );
      p.rotationQuaternion = heading(v.vel);
      if (v.kind === "missile") {
        const trail = (wakes[missiles] ??= projectile());
        missiles++;
        trail.setEnabled(true);
        trail.material = plasma;
        const length = Math.min(33, Math.max(1, (5 - v.life) * 330));
        trail.scaling.set(0.62, 0.62, length);
        trail.position.copyFrom(
          v.pos.subtract(v.vel.normalizeToNew().scale(3 + length * 0.5)),
        );
        trail.rotationQuaternion = p.rotationQuaternion;
      }
    });
    for (let i = shotsUsed; i < shots.length; i++) shots[i].setEnabled(false);
    for (let i = boltsUsed; i < bolts.length; i++) bolts[i].setEnabled(false);
    for (let i = missiles; i < wakes.length; i++) wakes[i].setEnabled(false);
    for (let i = f?.bursts.length ?? 0; i < bursts.length; i++)
      bursts[i].root.setEnabled(false);
    f?.bursts.forEach((v, i) => {
      const { root, shell, glow, sparks } = (bursts[i] ??= burst());
      const t = v.age / (v.color === "hit" ? 0.19 : 0.85);
      root.position.copyFrom(v.pos);
      root.setEnabled(true);
      root.scaling.setAll(v.size * (0.15 + Math.sqrt(t)));
      glow.visibility = 1 - t;
      glow.scaling.setAll(Math.max(0.001, 1 - t));
      shell.material = sparks.material = mats[v.color];
      shell.visibility = sparks.visibility = 1 - t;
      shell.rotation.x = 1.3 + t;
    });
    debris?.setEnabled(false);
    for (let i = f?.pickups.length ?? 0; i < cells.length; i++)
      cells[i].base.setEnabled(false);
    f?.pickups.forEach((v, i) => {
      const { base, ring, halo } = (cells[i] ??= cell());
      if (v.salvage) {
        base.setEnabled(false);
        debris ??= wreck();
        debris.setEnabled(true);
        debris.position.copyFrom(v.pos);
        debris.rotation.set(f.time * 0.07, 0.9, 0.3 + f.time * 0.12);
        return;
      }
      base.setEnabled(true);
      base.position.copyFrom(v.pos);
      const archive = v.archive || v.relay || (v.core && f.beacon);
      ring.setEnabled(!!archive);
      halo.setEnabled(!archive);
      base.scaling.setAll(archive ? 2 : v.core ? 2.3 : 1);
      base.rotation.set(f.time, 2 * f.time, 0.6);
      base.material = archive
        ? mats.archive
        : v.core
          ? mats.shell
          : mats.repair;
    });
  };
}
