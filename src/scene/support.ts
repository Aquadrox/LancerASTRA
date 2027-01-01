import { FresnelParameters } from "@babylonjs/core/Materials/fresnelParameters";
import { ringMesh } from "./ring";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Quaternion } from "@babylonjs/core/Maths/math.vector";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { ShipState } from "../flight/model";
import { dronePosition } from "../flight/combat";
import { flare, paint, workshop } from "./parts";
import { heading } from "./heading";

const tilt = Quaternion.RotationYawPitchRoll(0, Math.PI / 2, 0);
function drone(s: Scene) {
  const { root, box, hull, finish } = workshop(s, "Drone");
  const shell = paint(s, "#cfdbfc"),
    claw = paint(s, "#7751bb"),
    ion = paint(s, "#50ffcd", 2);
  hull(
    shell,
    [-0.84, 0, 0.32, 0, 0.26],
    [-0.34, 0, 0.52, 0, 0.46],
    [0.55, 0, 0.33, 0, 0.23],
    [1.24, 0, 0.12, 0, 0.11],
  );
  for (const k of [-1, 1]) {
    hull(
      claw,
      [-0.98, k * 0.87, 0.18, 0.23, 0.26],
      [-0.1, k * 0.59, 0.37, 0.11, 0.21],
      [0.84, k * 0.36, 0.12, -0.06, 0.08],
    );
    box(ion, k * 0.86, 0.23, -1, 0.3, 0.28, 0.08);
  }
  finish();
  const lamp = flare(s, "#50ffda", 2.5, root);
  lamp.position.z = -0.94;
  return root;
}
function barrier(s: Scene, phase = false) {
  const mesh = CreateSphere(
    phase ? "Déphasage" : "Bouclier frontal",
    { diameter: 19, segments: phase ? 28 : 16, slice: phase ? 1 : 1 / 3 },
    s,
  );
  const surface = paint(s, "#5ccaff", 1.3);
  surface.disableLighting = true;
  surface.backFaceCulling = phase;
  if (phase) {
    // Keep the sight line clear and concentrate light at grazing angles.
    surface.diffuseColor.set(0, 0, 0);
    surface.emissiveFresnelParameters = new FresnelParameters({
      leftColor: new Color3(2, 2, 2),
      rightColor: new Color3(0.045, 0.045, 0.045),
      power: 0.36,
    });
  }
  surface.disableDepthWrite = true;
  surface.alphaMode = 1;
  mesh.material = surface;
  mesh.isPickable = false;
  return { mesh, surface };
}
// Instantiate these effects only when a pilot takes the relevant hull to combat.
export function supportScene(s: Scene) {
  let wave: ReturnType<typeof ringMesh> | undefined;
  let waveColor = "";
  let repairRing: ReturnType<typeof ringMesh> | undefined;
  let veil: ReturnType<typeof barrier> | undefined;
  let color = "";
  let wing: ReturnType<typeof drone>[] | undefined;
  let arc: ReturnType<typeof barrier> | undefined;
  return (ship: ShipState, menu: boolean) => {
    const f = menu ? undefined : ship.fight;
    const flying = f && ship.craft === "alcyon" && !!f.focus;
    if (flying) wing ??= [drone(s), drone(s)];
    wing?.forEach((root, index) => {
      root.setEnabled(!!flying);
      if (!flying) return;
      const side = index ? 1 : -1;
      root.position.copyFrom(dronePosition(ship, f.time, side));
      root.rotationQuaternion = heading(
        f.focus!.pos.subtract(root.position),
        side * 0.24,
      );
    });
    // A single translucent scan follows the hull on each actual repair pulse.
    const flash = f?.repairFlash ?? 0;
    if (flash) {
      if (!repairRing) {
        repairRing = ringMesh(
          "Nanoréparation",
          { diameter: 18, thickness: 0.18, tessellation: 56 },
          s,
        );
        const mat = paint(s, "#5bffb2", 1.6);
        mat.disableLighting = true;
        mat.alphaMode = 1;
        mat.disableDepthWrite = true;
        repairRing.material = mat;
        repairRing.isPickable = false;
      }
      repairRing.setEnabled(true);
      repairRing.rotationQuaternion = ship.q.multiply(tilt);
      const progress = 1 - flash / 0.6;
      repairRing.position
        .copyFrom(ship.pos)
        .addInPlace(ship.forward.scale(7 - 14 * progress));
      repairRing.scaling.set(1, 1, 0.4);
      repairRing.material!.alpha = Math.sin(progress * Math.PI) * 0.72;
    } else repairRing?.setEnabled(false);
    // One expanding radio wave, reused on each pulse and across retries.
    const jam = f?.activeJam;
    if (jam) {
      if (!wave) {
        wave = ringMesh(
          "Brouillage",
          { diameter: 20, thickness: 0.19, tessellation: 72 },
          s,
        );
        const mat = paint(s, jam.color, 1.5);
        mat.disableLighting = true;
        mat.disableDepthWrite = true;
        mat.alphaMode = 1;
        wave.material = mat;
        wave.isPickable = false;
      }
      const elapsed = jam.seconds - f.skillTime,
        u = elapsed % 1;
      if (waveColor !== jam.color) {
        waveColor = jam.color;
        (wave.material as ReturnType<typeof paint>).emissiveColor
          .copyFrom(Color3.FromHexString(jam.color))
          .scaleInPlace(1.5);
      }
      wave.setEnabled(true);
      wave.position
        .copyFrom(ship.pos)
        .addInPlace(ship.forward.scale(6 + u * 42));
      wave.rotationQuaternion = ship.q.multiply(tilt);
      wave.scaling.set(0.7 + 2 * u, 1, 0.32 + 0.9 * u);
      wave.material!.alpha = 0.74 * Math.sin(u * Math.PI);
    } else wave?.setEnabled(false);
    const phase = f?.activePhase;
    if (phase) {
      veil ??= barrier(s, true);
      const { mesh, surface } = veil;
      if (color !== phase.color) {
        color = phase.color;
        surface.emissiveColor.copyFrom(Color3.FromHexString(color));
      }
      mesh.setEnabled(true);
      mesh.position.copyFrom(ship.pos);
      mesh.rotationQuaternion = ship.q;
      const wave = Math.sin(f.skillTime * 7);
      mesh.scaling.set(1.18 + wave * 0.04, 0.59 + wave * 0.03, 1.13);
      surface.alpha = (0.42 + 0.11 * wave) * Math.min(1, f.skillTime * 4);
    } else veil?.mesh.setEnabled(false);
    const impact = f?.barrierFlash ?? 0;
    if (!impact) {
      arc?.mesh.setEnabled(false);
      return;
    }
    arc ??= barrier(s);
    arc.mesh.setEnabled(true);
    arc.mesh.position.copyFrom(ship.pos);
    arc.mesh.rotationQuaternion = ship.q.multiply(tilt);
    arc.surface.alpha = (0.24 * impact) / 0.32;
  };
}
