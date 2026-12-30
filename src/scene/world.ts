import { combatScene } from "./combat";
import { Engine } from "@babylonjs/core/Engines/engine";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Color3 as C, Color4 } from "@babylonjs/core/Maths/math.color";
import {
  Vector3 as V,
  Quaternion as Q,
  Matrix,
} from "@babylonjs/core/Maths/math.vector";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { FresnelParameters } from "@babylonjs/core/Materials/fresnelParameters";
import { paint, vec, flare, vanguard, workshop } from "./parts";
import {
  random,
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

function space(scene: Scene) {
  const sky = new TransformNode("Orbite", scene);
  const stars = CreateSphere(
    "Voie lactée",
    { diameter: 72000, segments: 48, sideOrientation: Mesh.BACKSIDE },
    scene,
  );
  stars.parent = sky;
  stars.rotation.z = -0.42;
  const outer = paint(scene, "#ffffff", 0, 0);
  outer.disableLighting = true;
  outer.emissiveTexture = new Texture("./stars.webp", scene);
  stars.material = outer;
  function planet(name: string, p: V, r: number, earth = false) {
    const sphere = CreateSphere(name, { diameter: 2 * r, segments: 72 }, scene);
    sphere.parent = sky;
    sphere.position = p;
    const m = paint(scene, earth ? "#daeaff" : "#b8bfca", 0, 0.015);
    m.diffuseTexture = new Texture(
      earth ? "./khepri.webp" : "./rock.webp",
      scene,
    );
    if (earth) {
      m.emissiveFresnelParameters = new FresnelParameters({
        leftColor: new C(0.45, 0.98, 1.35),
        rightColor: C.Black(),
        power: 0.23,
      });
      m.emissiveColor = C.White();
      m.useEmissiveAsIllumination = true;
    }
    sphere.material = m;
    return sphere;
  }
  const world = planet("Khepri", vec(5850, -11600, 13500), 11000, true);
  world.rotation.x = 0.25;
  const moon = planet("Ioé", vec(1500, 2550, 11800), 450);
  const star = vec(10200, 5250, 19800);
  const sun = CreateSphere("Soleil", { diameter: 540, segments: 16 }, scene);
  sun.position = star;
  sun.parent = sky;
  sun.material = paint(scene, "#fff9db", 2);
  for (const [size, color, aspect] of [
    [15500, "#ff9348", 1],
    [5100, "#ffcd90", 1],
    [21000, "#ff914b", 70],
    [2500, "#fff1c8", 1],
  ] as const) {
    flare(scene, color, size, sky, aspect).position.copyFrom(star);
  }
  return { sky, moon, world };
}
function belt(scene: Scene) {
  const rand = random(678);
  const stone = paint(scene, "#aa9c96", 0, 0.06);
  stone.diffuseTexture = new Texture("./rock.webp", scene);
  const field = new TransformNode("Ceinture", scene);
  const batches: Mesh[] = [];
  const bodies = rocks.map(({ pos, radius }) => ({
    pos,
    radius,
    matrix: Matrix.Compose(
      vec(radius, radius, radius),
      Q.RotationYawPitchRoll(rand() * 6, rand() * 6, rand() * 6),
      pos,
    ),
  }));
  for (let k = 0; k < 6; k++) {
    const mesh = CreateIcoSphere(
      "Astéroïde",
      { subdivisions: k < 2 ? 2 : k < 4 ? 3 : 5, flat: true },
      scene,
    );
    mesh.material = stone;
    mesh.parent = field;
    const p = mesh.getVerticesData("position")!;
    for (let i = 0; i < p.length; i += 3) {
      const f =
        0.94 +
        Math.sin(4 * p[i] + k) *
          Math.cos(6 * p[i + 1] - k) *
          Math.sin(5 * p[i + 2] + 2 * k) *
          0.21;
      p[i] *= f;
      p[i + 1] *= f * 0.92;
      p[i + 2] *= f * 1.04;
    }
    mesh.setVerticesData("position", p);
    batches.push(mesh);
  }
  let previous = vec(1e6),
    lastQuality = "";
  function update(pos: V, quality: string) {
    if (V.DistanceSquared(previous, pos) < 75 ** 2 && lastQuality === quality)
      return;
    previous = pos.clone();
    lastQuality = quality;
    const buffers = batches.map(() => [] as number[]);
    bodies.forEach(({ pos: center, radius, matrix }, i) => {
      const distance = V.Distance(pos, center);
      const size =
        (radius / Math.max(1, distance)) *
        (quality === "Éco" ? 0.55 : quality === "Ultra" ? 1.5 : 1);
      const idx = (size < 0.045 ? 0 : size < 0.11 ? 2 : 4) + (i % 2);
      buffers[idx].push(...matrix.m);
    });
    batches.forEach((mesh, i) => {
      mesh.setEnabled(buffers[i].length > 0);
      if (buffers[i].length)
        mesh.thinInstanceSetBuffer("matrix", Float32Array.from(buffers[i]));
    });
  }
  return { field, update };
}
function base(scene: Scene) {
  const { root, part, tube, box, finish } = workshop(scene, "Station Khepri");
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
      CreateTorus(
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
  root.position.copyFrom(station);
  return finish();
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
  const key = new DirectionalLight("Étoile", vec(-0.55, -0.8, -0.4), s);
  key.diffuse = new C(1, 0.9, 0.77);
  key.intensity = 1.15;
  const fill = new HemisphericLight("Atmosphère", vec(-0.4, 0.7, -0.6), s);
  fill.intensity = 0.6;
  fill.diffuse = new C(0.7, 0.82, 1);
  fill.groundColor = new C(0.15, 0.24, 0.42);
  const edge = new DirectionalLight("Reflet", vec(0.8, 0.3, 0.3), s);
  edge.diffuse = new C(0.45, 0.7, 1);
  edge.intensity = 0.32;
  const { sky, moon, world } = space(s),
    fighter = vanguard(s);
  const combat = combatScene(s);
  const active = new TransformNode("Mission", s);
  const { field, update } = belt(s),
    stationMesh = base(s);
  field.parent = stationMesh.parent = active;
  const gates = route.slice(0, -1).map(({ pos, radius }, i) => {
    const mesh = CreateTorus(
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
    return mesh;
  });
  let quality = "",
    timer = 0;
  function resize() {
    eng.setHardwareScalingLevel(
      1 /
        Math.min(
          quality === "Éco" ? 0.6 : quality === "Ultra" ? 2 : 1,
          devicePixelRatio,
        ),
    );
    eng.resize();
  }
  window.addEventListener("resize", resize);
  const craft = fighter.root;
  function render(
    ship: ShipState,
    menu: boolean,
    dt: number,
    settings: GameSettings,
    pos: V,
    q: Q,
  ) {
    if (quality !== settings.quality) {
      quality = settings.quality;
      resize();
    }
    timer += dt;
    combat(ship, menu);
    active.setEnabled(!menu);
    stationMesh.rotation.z = timer * 0.052;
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
      moon.position.x = narrow ? -1400 : 1120;
    } else {
      update(pos, quality);
      gates.forEach((g, i) => g.setEnabled(!ship.fight && i >= ship.stage));
      craft.position.copyFrom(pos);
      craft.rotationQuaternion = q.multiply(
        Q.RotationAxis(V.Forward(), ship.bank),
      );
      const view = ship.view(q);
      camera.fov = ship.fov;
      camera.rotationQuaternion!.copyFrom(view);
      camera.position.copyFrom(
        pos.add(ship.chase.applyRotationQuaternion(view)),
      );
    }
    for (const p of fighter.plumes)
      p.scaling.setAll(
        (menu ? 1 : ship.boosting ? 2 : 1.04 + ship.speed * 0.005) *
          (1 + 0.03 * Math.sin(timer * 42)),
      );
    sky.position.copyFrom(camera.position);
    s.render();
  }
  return {
    eng,
    render,
    dispose() {
      window.removeEventListener("resize", resize);
      s.dispose();
      eng.dispose();
    },
  };
}
