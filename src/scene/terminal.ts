import type { Scene } from "@babylonjs/core/scene";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { stars } from "../flight/atlas";
import { docks, portName, type Port } from "../flight/missions";
import { paint } from "./parts";

// The two signs share a single texture, redrawn only on a change of dock.
export function terminalSigns(scene: Scene, parent: TransformNode) {
  const panel = new DynamicTexture(
    "Quai",
    { width: 1024, height: 256 },
    scene,
    true,
  );
  const ink = paint(scene, "#ffffff", 0, 0);
  ink.disableLighting = true;
  ink.emissiveTexture = panel;
  const signs = [-1, 1].map((side) => {
    const screen = CreatePlane("Terminal", { width: 15, height: 3.75 }, scene);
    screen.parent = parent;
    screen.position.set(14 * side, 4.6, 19);
    screen.rotation.y = (side * Math.PI) / 2;
    screen.material = ink;
    return screen;
  });
  let current: string | undefined;
  return (port: Port, t: (label: string) => string) => {
    const name = t(portName(port));
    if (name === current) return;
    current = name;
    const visible = port !== "forge";
    for (const sign of signs) sign.setEnabled(visible);
    if (!visible) return;
    const [system, index] = docks[port],
      color = stars[system].color;
    const c = panel.getContext() as CanvasRenderingContext2D;
    c.fillStyle = "#071329";
    c.fillRect(0, 0, 1024, 256);
    c.fillStyle = color;
    c.fillRect(0, 0, 12, 256);
    c.fillRect(0, 246, 1024, 10);
    c.font = "bold 46px monospace";
    c.fillText(
      t(stars[system].name).toUpperCase() + "   /   0" + (index + 1),
      45,
      72,
    );
    for (let i = 0; i < 6; i++) c.fillRect(803 + i * 32, 29, 18, 43);
    c.fillStyle = "#f0f8ff";
    c.font = "bold 96px sans-serif";
    c.fillText(name.toUpperCase(), 40, 193, 940);
    panel.update();
  };
}
