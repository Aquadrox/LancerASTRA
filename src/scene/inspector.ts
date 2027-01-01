import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import { scanRadius, type inspection } from "../flight/inspection";
import { workshop, paint, flare } from "./parts";
import { heading } from "./heading";
import { ringMesh } from "./ring";

export function inspector(scene: Scene, parent: TransformNode) {
  const root = new TransformNode("Douane de la Ligue", scene);
  root.parent = parent;
  const craft = workshop(scene, "Vigie");
  const pearl = paint(scene, "#d9e9fe"),
    steel = paint(scene, "#263551"),
    gold = paint(scene, "#ff9a36", 1.35);
  craft.hull(
    pearl,
    [-12, 0, 5, 0, 3],
    [-2, 0, 7, 0, 3.6],
    [13, 0, 2.6, 0, 1.5],
  );
  craft.hull(steel, [-7, 0, 4, 2, 2], [1, 0, 4, 2.6, 2], [10, 0, 1, 1, 1]);
  for (const side of [-1, 1]) {
    craft.hull(
      steel,
      [-9, side * 9, 7, 0, 1],
      [0, side * 8, 7, 0, 1.8],
      [3, side * 7, 4, 0, 1],
    );
    craft.tube(pearl, side * 13, 0, -3, 5, 17, 3);
    craft.tube(gold, side * 13, 0, -12, 4, 1);
    craft.box(gold, side * 13, 0, 4, 3.6, 2, 2);
  }
  const body = craft.finish();
  body.parent = root;
  const light = flare(scene, "#ffb55a", 50, body);
  light.position.y = 5;
  const shell = CreateSphere(
    "Périmètre douanier",
    { diameter: scanRadius * 2, segments: 12 },
    scene,
  );
  shell.parent = root;
  shell.material = paint(scene, "#ffae4a", 0.7);
  shell.material.alpha = 0.057;
  shell.material.backFaceCulling = false;
  shell.material.disableDepthWrite = true;
  const rim = ringMesh(
    "Limite de relevé",
    { diameter: scanRadius * 2, thickness: 1.2, tessellation: 72 },
    scene,
  );
  rim.material = gold;
  rim.parent = root;
  const beam = CreateBox("Scan de soute", {}, scene);
  beam.parent = root;
  beam.material = gold;
  return {
    root,
    update(
      p: NonNullable<ReturnType<typeof inspection>>,
      pos: V,
      time: number,
      fast: boolean,
      identified: boolean,
    ) {
      root.position.copyFrom(p.pos);
      body.rotationQuaternion = heading(p.vel, 0.26 * Math.sin(time));
      light.scaling.setAll(0.52 + 0.43 * Math.cos(time * 7));
      shell.setEnabled(!identified);
      rim.setEnabled(!identified);
      beam.setEnabled(!identified && p.inside && fast);
      if (identified) return;
      const delta = pos.subtract(p.pos);
      rim.rotationQuaternion = heading(delta);
      rim.rotate(V.Right(), Math.PI / 2);
      shell.material!.alpha = p.inside ? 0.025 : 0.057;

      if (beam.isEnabled()) {
        beam.position.copyFrom(delta).scaleInPlace(0.5);
        beam.rotationQuaternion = heading(delta);
        beam.scaling.set(0.46, 0.46, p.distance);
      }
    },
  };
}
