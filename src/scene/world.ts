import { translator } from "../ui/language";
import { orbitalTraffic } from "./traffic";
import { outerPiers } from "./piers";
import { nacreDeck } from "./nacreDeck";
import {
  berthPose,
  berthSeconds,
  nacreDeckZ,
  launchPose,
  type LaunchSequence,
} from "../flight/berth";
import { khepriBay } from "./berth";
import { heading } from "./heading";
import { beltUpdate } from "./belt";
import { rings } from "./orbit";
import { transit } from "./transit";
import { wake } from "./wake";
import { wingModels } from "./formation";
import { cosmos } from "./cosmos";
import { rempart, alcyon } from "./capital";
import { orage } from "./orage";
import { AdaptiveResolution } from "./quality";
import { dockLights } from "./docks";
import { astre } from "./astre";
import { cormoran } from "./cormoran";
import { commerce } from "./commerce";
import { sillage } from "./sillage";
import type { Craft } from "../flight/fleet";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import { limb } from "./atmosphere";
import { basalt, terrain } from "./surfaces";
import { combatScene } from "./combat";
import { Engine } from "@babylonjs/core/Engines/engine";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Color3 as C, Color4 } from "@babylonjs/core/Maths/math.color";
import {
  Vector3 as V,
  Quaternion as Q,
} from "@babylonjs/core/Maths/math.vector";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { ringMesh } from "./ring";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { FresnelParameters } from "@babylonjs/core/Materials/fresnelParameters";
import { paint, vec, flare, vanguard, workshop } from "./parts";
import {
  rocks,
  station,
  route,
  type GameSettings,
  type ShipState,
} from "../flight/model";

async function engine(canvas: HTMLCanvasElement): Promise<AbstractEngine> {
  if (
    !import.meta.env.VITE_PORTABLE &&
    "gpu" in navigator &&
    !new URLSearchParams(location.search).has("webgl")
  ) {
    try {
      const { WebGPUEngine } =
        await import("@babylonjs/core/Engines/webgpuEngine");
      if (await WebGPUEngine.IsSupportedAsync) {
        const gpu = new WebGPUEngine(canvas, {
          antialias: true,
          enableAllFeatures: false,
          setMaximumLimits: false,
        });
        gpu.onContextLostObservable.addOnce(() => {
          gpu.stopRenderLoop();
          const url = new URL(location.href);
          url.searchParams.set("webgl", "1");
          location.replace(url);
        });
        try {
          await gpu.initAsync();
          return gpu;
        } catch (error) {
          gpu.dispose();
          throw error;
        }
      }
    } catch (error) {
      console.warn("WebGPU indisponible, passage à WebGL 2", error);
      // A canvas already bound to WebGPU cannot request a WebGL context.
      const fresh = canvas.cloneNode(false) as HTMLCanvasElement;
      canvas.replaceWith(fresh);
      canvas = fresh;
    }
  }
  const gl = new Engine(canvas, navigator.hardwareConcurrency > 4, {
    stencil: true,
  });
  if (gl.webGLVersion < 2) throw new Error("WebGL 2 indisponible");
  return gl;
}

function space(scene: Scene, rock: Texture) {
  const sky = new TransformNode("Orbite", scene);
  const local = new TransformNode("Khepri", scene);
  local.parent = sky;
  const stars = CreateSphere(
    "Voie lactée",
    { diameter: 72000, segments: 28, sideOrientation: Mesh.BACKSIDE },
    scene,
  );
  stars.parent = sky;
  stars.rotation.z = -0.42;
  const outer = paint(scene, "#ffffff", 0, 0);
  outer.disableLighting = true;
  outer.emissiveTexture = new Texture("./stars.webp", scene);
  stars.material = outer;
  function planet(name: string, p: V, r: number, earth = false) {
    const sphere = CreateSphere(
      name,
      { diameter: 2 * r, segments: earth ? 54 : 20 },
      scene,
    );
    sphere.parent = local;
    sphere.position = p;
    const m = paint(scene, earth ? "#daeaff" : "#b8bfca", 0, 0.015);
    m.diffuseTexture = new Texture(
      earth ? "./khepri.webp" : "./rock.webp",
      scene,
    );
    if (!earth) m.bumpTexture = rock;
    if (earth) {
      m.emissiveFresnelParameters = new FresnelParameters({
        leftColor: new C(0.37, 0.88, 1.52),
        rightColor: C.Black(),
        power: 0.19,
      });
      m.emissiveColor = C.White();
      m.useEmissiveAsIllumination = true;
    }
    sphere.material = m;
    return sphere;
  }
  const world = planet("Khepri", vec(6400, -14000, 13500), 12700, true);
  world.rotation.x = 0.43;
  limb(local, world.position, 12700);
  rings(world, 12700);
  const moon = planet("Ioé", vec(1500, 2550, 11800), 450);
  const star = vec(10200, 5250, 19800);
  const sun = CreateSphere("Soleil", { diameter: 540, segments: 16 }, scene);
  sun.position = star;
  sun.parent = local;
  sun.material = paint(scene, "#fff9db", 2);
  for (const [size, color, aspect] of [
    [15500, "#ff9348", 1],
    [5100, "#ffcd90", 1],
    [21000, "#ff914b", 70],
    [2500, "#fff1c8", 1],
  ] as const) {
    flare(scene, color, size, local, aspect).position.copyFrom(star);
  }
  return { sky, moon, world, local, stars };
}
function belt(scene: Scene, rock: Texture) {
  const stone = paint(scene, "#b0a198", 0, 0.045);
  stone.bumpTexture = rock;
  stone.diffuseTexture = new Texture("./rock.webp", scene);
  const field = new TransformNode("Ceinture", scene);
  const batches: Mesh[] = [];
  for (let k = 0; k < 8; k++) {
    const mesh = CreateIcoSphere(
      "Astéroïde",
      { subdivisions: [1, 2, 5, 10][k >> 1], flat: false },
      scene,
    );
    mesh.material = stone;
    mesh.parent = field;
    terrain(mesh, k % 2);
    // Visibility is already filtered per rock below. Avoid a second bounds rebuild for the batch.
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.doNotSyncBoundingInfo = true;
    batches.push(mesh);
  }
  const update = beltUpdate(batches, (eco) => {
    // The finer relief is sub-pixel on small rocks at low resolution.
    const texture = eco ? null : rock;
    if (stone.bumpTexture !== texture) stone.bumpTexture = texture;
  });
  return { field, update, stone };
}
function base(scene: Scene) {
  const { root, part, box, finish } = workshop(scene, "Station Khepri");
  const { tube, finish: seal } = workshop(scene, "Capot du sas");
  const steel = paint(scene, "#637080"),
    dark = paint(scene, "#253242"),
    white = paint(scene, "#e6e3db"),
    light = paint(scene, "#54e6ff", 1.25),
    gold = paint(scene, "#ff731b", 0.5);
  for (const [radius, thickness, m] of [
    [87, 11, steel],
    [65, 3, white],
    [93, 1, light],
    [32, 3, dark],
    [31, 2, light],
  ] as const) {
    part(
      ringMesh(
        "Anneau",
        { diameter: radius * 2, thickness, tessellation: 80 },
        scene,
      ),
      m,
    ).rotation.x = Math.PI / 2;
  }
  tube(dark, 0, 0, 0, 59, 115);
  tube(white, 0, 0, 47, 63, 12);
  tube(light, 0, 0, 54, 55, 2);
  tube(dark, 0, 0, 56, 48, 3);
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    function panel(
      mat: typeof steel,
      r: number,
      w: number,
      h: number,
      d: number,
      z: number,
    ) {
      box(mat, Math.cos(a) * r, Math.sin(a) * r, z, w, h, d).rotation.z = a;
    }
    if (!(i % 6)) panel(steel, 58, 66, 8, 7, 0);
    panel(i % 3 ? white : gold, 86, 13, 12, 16, 2);
    panel(dark, 86, 10, 10, 3, 11);
    panel(light, 86, 2, 8, 1, 13);
    panel(i % 2 ? steel : white, 32, 8, 4, 36, 32);
  }
  dockLights(root, box, false);
  root.position.copyFrom(station);
  const cap = seal();
  cap.parent = root;
  return { stationMesh: finish(), cap };
}
export async function makeWorld(canvas: HTMLCanvasElement) {
  TransformNode.BillboardUseParentOrientation = true;
  const eng = await engine(canvas),
    s = new Scene(eng);
  s.clearColor = new Color4(0.015, 0.028, 0.058, 1);
  s.skipPointerMovePicking = true;
  const camera = new FreeCamera("Caméra", V.Zero(), s);
  camera.minZ = 0.5;
  camera.maxZ = 50000;
  camera.rotationQuaternion = Q.Identity();
  s.activeCamera = camera;
  const key = new DirectionalLight("Étoile", vec(-0.62, -0.54, -0.58), s);
  key.diffuse = new C(1, 0.82, 0.6);
  key.intensity = 1.53;
  const fill = new HemisphericLight("Atmosphère", vec(-0.4, 0.7, -0.6), s);
  fill.intensity = 0.47;
  fill.diffuse = new C(0.7, 0.82, 1);
  fill.groundColor = new C(0.15, 0.24, 0.42);
  const edge = new DirectionalLight("Reflet", vec(0.8, 0.3, 0.3), s);
  edge.diffuse = new C(0.45, 0.7, 1);
  edge.intensity = 0.26;
  const rock = basalt(s);
  const { sky, moon, world, local, stars } = space(s, rock);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const crossingLight = transit(s);
  const universe = cosmos(s),
    wings = wingModels(s);
  const factories = {
    astre,
    spectre: (s: Scene) => sillage(s, true),
    vanguard,
    sillage,
    cormoran,
    orage,
    rempart,
    alcyon,
  };
  const hangar = new Map<Craft, ReturnType<typeof vanguard>>();
  let visible: ReturnType<typeof vanguard> | undefined;
  let combat: ReturnType<typeof combatScene> | undefined;
  let ribbon: ReturnType<typeof wake> | undefined;
  const active = new TransformNode("Mission", s);
  const { field, update, stone } = belt(s, rock),
    { stationMesh, cap } = base(s);
  let bay: ReturnType<typeof khepriBay> | undefined;
  let nacre: ReturnType<typeof nacreDeck> | undefined;
  let piers: ReturnType<typeof outerPiers> | undefined;
  field.parent = stationMesh.parent = active;
  let civilians: ReturnType<typeof orbitalTraffic> | undefined;
  let trade: ReturnType<typeof commerce> | undefined;
  const gateSteel = paint(s, "#536479", 0, 0.42),
    gateLight = paint(s, "#ff9944", 1.8);
  const gates = route.slice(0, -1).map(({ pos, radius }, i) => {
    const mesh = ringMesh(
      "Balise",
      { diameter: radius * 2, thickness: 2.6, tessellation: 72 },
      s,
    );
    mesh.parent = active;
    mesh.position.copyFrom(pos);
    mesh.rotationQuaternion = Q.FromLookDirectionLH(
      pos.subtract(route[i - 1]?.pos ?? V.Zero()).normalize(),
      V.Up(),
    ).multiply(Q.RotationAxis(V.Right(), Math.PI / 2));
    mesh.material = paint(s, "#ff731a", 1);
    // Eight docking lights and a segmented outer rim track the live gate.
    const supports: Mesh[] = [],
      lights: Mesh[] = [];
    for (let n = 0; n < 32; n++) {
      const a = (n * Math.PI) / 16;
      const isBeacon = n % 4 === 0;
      const outer = CreateBox(
        "Arceau",
        {
          width: isBeacon ? 10 : 4,
          height: isBeacon ? 9 : 4,
          depth: isBeacon ? 9 : radius * 0.175,
        },
        s,
      );
      outer.position.set(
        Math.cos(a) * (radius + 4),
        0,
        Math.sin(a) * (radius + 4),
      );
      outer.rotation.y = -a;
      supports.push(outer);
      if (isBeacon) {
        const lamp = CreateBox("Feu", { width: 6, height: 10, depth: 3 }, s);
        lamp.position.copyFrom(outer.position);
        lamp.rotation.y = -a;
        lights.push(lamp);
      }
    }
    const rim = Mesh.MergeMeshes(supports, true)!,
      beacons = Mesh.MergeMeshes(lights, true)!;
    rim.material = gateSteel;
    beacons.material = gateLight;
    rim.parent = beacons.parent = mesh;
    return mesh;
  });
  let adaptive = new AdaptiveResolution();
  let quality = "",
    timer = 0;
  function resize() {
    eng.setHardwareScalingLevel(
      1 /
        Math.min(
          quality === "Auto"
            ? adaptive.scale
            : quality === "Éco"
              ? 0.6
              : quality === "Ultra"
                ? 2
                : 1,
          devicePixelRatio,
        ),
    );
    eng.resize();
  }
  window.addEventListener("resize", resize);
  let inspection: Craft | undefined;
  let inspectionChanged = false;
  let yaw = 0,
    pitch = 0;
  key.shadowFrustumSize = 14;
  key.shadowMinZ = 2;
  key.shadowMaxZ = 32;
  const shadow = new ShadowGenerator(1024, key);
  shadow.usePercentageCloserFiltering = true;
  shadow.filteringQuality = ShadowGenerator.QUALITY_LOW;
  shadow.bias = 0.00045;
  shadow.normalBias = 0.018;
  function fighterFor(id: Craft) {
    const cached = hangar.get(id);
    if (cached) return cached;
    const fighter = factories[id](s);
    const { root } = fighter;
    for (const piece of root.getChildMeshes()) {
      if (
        piece.billboardMode ||
        piece.material?.alphaMode === 1 ||
        piece.name === "Immatriculation"
      )
        continue;
      piece.receiveShadows = true;
      shadow.addShadowCaster(piece);
    }
    hangar.set(id, fighter);
    return fighter;
  }
  function economy(quality: GameSettings["quality"]) {
    return quality === "Éco" || (quality === "Auto" && adaptive.scale <= 0.7);
  }
  function render(
    ship: ShipState,
    menu: boolean,
    dt: number,
    settings: GameSettings,
    pos: V,
    q: Q,
    selected: Craft,
    network?: import("../flight/atlas").Network,
    scans?: import("../flight/atlas").System[],
    rescued?: number,
    berthTime?: number,
    departure?: LaunchSequence,
  ) {
    inspectionChanged = false;
    const id = menu ? (inspection ?? selected) : ship.craft;
    const fighter = fighterFor(id),
      craft = fighter.root;
    if (visible !== fighter) {
      visible?.root.setEnabled(false);
      craft.setEnabled(true);
      visible = fighter;
    }
    if (quality !== settings.quality) {
      quality = settings.quality;
      adaptive = new AdaptiveResolution();
      s.shadowsEnabled = quality !== "Éco";
      resize();
    }
    if (!menu && quality === "Auto" && adaptive.sample(dt)) {
      s.shadowsEnabled = adaptive.scale > 0.7;
      resize();
    }
    timer += dt;
    if (!menu && ship.fight) combat ??= combatScene(s);
    const eco = economy(settings.quality);
    const reduced = !!settings.stable || reducedMotion.matches;
    combat?.(ship, menu, eco);
    active.setEnabled(!menu);
    const region = menu
      ? undefined
      : ship.fight?.sector?.sentinel
        ? "solis"
        : (ship.fight?.sector?.region ?? ship.nav?.system);
    const far = !menu && ship.abroad;
    local.setEnabled(
      menu ||
        (!far && !ship.fight?.sector?.sentinel && !ship.fight?.sector?.region),
    );
    stationMesh.setEnabled(!far);
    const launching = departure && launchPose(departure);
    const approach =
      launching ??
      (berthTime === undefined ? undefined : berthPose(ship, berthTime));
    const docking = !!approach;
    let deck: typeof nacre | typeof piers;
    if (approach?.nacre) {
      const port = approach.port;
      if (port && port !== "forge" && port !== "outpost") {
        piers ??= outerPiers(s, active);
        piers.identify(port, translator(settings.language));
        deck = piers;
      } else deck = nacre ??= nacreDeck(s, active);
      if (approach.origin) deck.root.position.copyFrom(approach.origin);
      else deck.root.position.set(0, 0, nacreDeckZ);
      deck.root.rotationQuaternion = approach.axis
        ? heading(approach.axis)
        : Q.RotationYawPitchRoll(Math.PI, 0, 0);
    } else if (approach) bay ??= khepriBay(s, stationMesh);
    cap.setEnabled(!approach || approach.nacre);
    bay?.root.setEnabled(!!approach && !approach.nacre);
    nacre?.root.setEnabled(deck === nacre);
    piers?.root.setEnabled(deck === piers);
    stars.rotation.x =
      region === "oris"
        ? 1.5
        : region === "voile"
          ? 2.9
          : region === "umbra"
            ? 4
            : 0;
    if (region === "lyr") {
      stone.diffuseColor.set(0.93, 1.42, 1.8);
      stone.emissiveColor.set(0.04, 0.16, 0.21);
      stone.specularColor.set(0.52, 0.88, 0.94);
    } else {
      stone.diffuseColor.set(0.69, 0.63, 0.596);
      stone.emissiveColor.setAll(0);
      stone.specularColor.setAll(0.045);
    }
    if (region === "lyr") {
      stars.rotation.x = 1.97;
      key.diffuse.set(0.56, 1, 0.91);
      fill.diffuse.set(0.33, 0.75, 1);
    } else if (region === "solis") {
      stars.rotation.x = 5.1;
      key.diffuse.set(1, 0.68, 0.26);
      fill.diffuse.set(0.42, 0.55, 1);
    } else if (region === "oris") {
      key.diffuse.set(1, 0.59, 0.31);
      fill.diffuse.set(0.86, 0.61, 0.54);
    } else if (region === "voile") {
      key.diffuse.set(0.46, 0.79, 1);
      fill.diffuse.set(0.95, 0.39, 1);
    } else if (region === "umbra") {
      key.diffuse.set(1, 0.47, 0.32);
      fill.diffuse.set(0.66, 0.61, 1);
    } else {
      key.diffuse.set(1, 0.82, 0.6);
      fill.diffuse.set(0.7, 0.82, 1);
    }
    stationMesh.rotation.z = 0.19 * Math.sin(timer * 0.13);
    world.rotation.y = timer * 0.004;
    moon.rotation.y = -timer * 0.01;
    const aspect = eng.getAspectRatio(camera);
    if (menu) {
      camera.position.setAll(0);
      camera.rotationQuaternion!.copyFrom(Q.Identity());
      camera.fov = 0.82;
      const narrow = aspect < 1.12;
      const z = narrow
        ? 18 / Math.max(0.45, aspect)
        : Math.max(14.85, 30.4 / aspect);
      craft.position.set(
        narrow ? 0 : 0.154 * z * aspect,
        (narrow ? 0.163 : 0.011) * z + Math.sin(timer * 0.68) * 0.125,
        z,
      );
      craft.rotationQuaternion = Q.RotationYawPitchRoll(
        -2.2 + 0.07 * Math.sin(timer * 0.24),
        0.32,
        0.37 + 0.04 * Math.sin(timer * 0.48),
      );
      if (inspection) {
        const portrait = window.innerWidth <= 720;
        const depth = portrait
          ? Math.max(26, 17 / aspect)
          : Math.max(20.3, 32 / aspect);
        craft.position.set(
          portrait ? 0 : 0.157 * aspect * depth,
          portrait ? 0.185 * depth : 0.035 * depth,
          depth,
        );
        craft.rotationQuaternion = Q.RotationYawPitchRoll(
          -2.2 + yaw,
          0.42 + pitch,
          0.28,
        );
      }
      moon.position.x = narrow ? -1400 : 1120;
    } else {
      if (ship.freight) civilians ??= orbitalTraffic(s, active);
      civilians?.(ship);
      if (ship.freight && !trade) {
        trade = commerce(s);
        trade.root.parent = active;
      }
      trade?.root.setEnabled(!!ship.freight && !far);
      if (ship.freight && !far) trade?.update(ship);
      const view = ship.view(q);
      const cone = Math.atan(Math.tan(ship.fov / 2) * Math.hypot(aspect, 1));
      update(
        pos,
        eco ? "Éco" : quality,
        !!ship.freight,
        V.Forward().applyRotationQuaternion(view),
        cone,
        far ? ship.debris : rocks,
      );
      gates.forEach((g, i) =>
        g.setEnabled(!ship.freight && !ship.fight && i >= ship.stage),
      );
      craft.position.copyFrom(pos);
      craft.rotationQuaternion = q.multiply(
        Q.RotationAxis(V.Forward(), ship.bank),
      );
      camera.fov = ship.fov;
      camera.rotationQuaternion!.copyFrom(view);
      camera.position.copyFrom(
        pos.add(ship.chase.applyRotationQuaternion(view)),
      );
    }
    let thrust = 1;
    if (approach) {
      const p = approach;
      (p.nacre ? deck : bay)?.update(p);
      // Nacre faces back down the lane, Khepri rolls with the station.
      const frame = p.nacre
        ? deck!.root.rotationQuaternion!
        : Q.RotationAxis(V.Forward(), stationMesh.rotation.z);
      if (p.origin)
        craft.position.copyFrom(
          p.origin.add(vec(p.x, p.y, p.z).applyRotationQuaternion(frame)),
        );
      else if (p.nacre) craft.position.set(p.x, p.y, nacreDeckZ - p.z);
      else {
        craft.position.set(p.x, p.y, p.z);
        if (p.settle > 0)
          craft.position.applyRotationQuaternionToRef(frame, craft.position);
        craft.position.addInPlace(station);
      }
      const yaw = Q.RotationYawPitchRoll(Math.PI, 0, 0);
      craft.rotationQuaternion = Q.Slerp(
        ship.q,
        frame.multiply(yaw),
        Math.min(1, (berthTime ?? 1.45) / 1.45),
      );
      const orbit = settings.stable
        ? 0
        : Math.max(0, Math.min(1, ((berthTime ?? berthSeconds) - 3.85) / 1.75));
      const sweep = orbit * orbit * (3 - 2 * orbit);
      const arc = sweep * 2.28;
      const radius = 20 - 5 * Math.sin(arc);
      const boom = vec(
        -12.4 * Math.sin((sweep * Math.PI) / 2),
        4.6 + 2.15 * orbit,
        Math.cos(arc) * radius,
      );
      camera.position.copyFrom(
        craft.position.add(boom.applyRotationQuaternion(frame)),
      );
      camera.rotationQuaternion!.copyFrom(
        frame.multiply(heading(boom.negate())),
      );
      camera.fov = Math.max(0.94, Math.min(1.47, 1.1 / aspect));
      thrust = 1 - 0.94 * p.settle;
      if (launching) {
        const { turn, chase, run } = launching;
        // Keep the pilot on the same side of the rotating hull, then
        // match the real chase camera exactly as control returns.
        const level = Q.Slerp(frame, ship.q, run);
        craft.rotationQuaternion = level.multiply(
          Q.RotationYawPitchRoll(Math.PI * (1 - turn), 0, 0),
        );
        const offset = vec(
          boom.x * (1 - chase),
          boom.y + (ship.chase.y - boom.y) * chase,
          boom.z + (ship.chase.z - boom.z) * chase,
        );
        camera.position.copyFrom(
          craft.position.add(offset.applyRotationQuaternion(level)),
        );
        camera.rotationQuaternion!.copyFrom(
          level.multiply(Q.Slerp(heading(offset.negate()), Q.Identity(), run)),
        );
        camera.fov += (ship.fov - camera.fov) * run;
        thrust += launching.thrust * 3.4;
      }
    }
    const streak =
      !docking &&
      !menu &&
      (ship.boosting || ship.speed > 500) &&
      !settings.stable;
    if (streak) ribbon ??= wake(s);
    ribbon?.(
      ship,
      pos,
      craft.rotationQuaternion!,
      fighter.jets.position.z,
      fighter.jets.offsets,
      streak,
    );
    fighter.jets.scaling.z =
      thrust *
      (menu
        ? inspection
          ? 1.65
          : 5.7
        : ship.boosting
          ? 10
          : 1.15 + Math.min(400, ship.speed) * 0.038) *
      (1 + 0.045 * Math.sin(timer * 26));
    for (const p of fighter.plumes)
      p.scaling.setAll(
        thrust *
          (menu
            ? 1
            : ship.boosting
              ? 2
              : 1.04 + Math.min(400, ship.speed) * 0.005) *
          (1 + 0.03 * Math.sin(timer * 42)),
      );
    key.position.copyFrom(craft.position.subtract(key.direction.scale(16)));
    const sector = menu ? undefined : ship.fight?.sector;
    sky.rotation.y = sector?.angle ?? 0;
    sky.rotation.z = sector ? (sector.anomaly - 1.5) * 0.43 : 0;
    sky.position.copyFrom(camera.position);
    wings(ship, !menu && !!ship.freight, dt);
    universe(
      ship,
      camera.position,
      !menu &&
        (!!ship.freight ||
          !!ship.fight?.sector?.sentinel ||
          !!ship.fight?.sector?.region),
      eco,
      reduced,
      network,
      scans,
      rescued,
    );
    crossingLight.update(ship, !menu && !docking && !reduced);
    s.render();
  }
  return {
    crossed(ship: ShipState, settings: GameSettings, worm: boolean) {
      crossingLight.start(
        ship,
        economy(settings.quality),
        !!settings.stable || reducedMotion.matches,
        worm,
      );
    },
    get scale() {
      return adaptive.scale;
    },
    eng,
    render,
    inspect(id?: Craft, dx = 0, dy = 0) {
      inspectionChanged = true;
      if (id !== inspection) yaw = pitch = 0;
      inspection = id;
      yaw += dx * 0.009;
      pitch = Math.max(-1.6, Math.min(0.95, pitch + dy * 0.008));
    },
    get inspectionChanged() {
      return inspectionChanged;
    },
    dispose() {
      window.removeEventListener("resize", resize);
      s.dispose();
      eng.dispose();
    },
  };
}
