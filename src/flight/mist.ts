import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";

// World-space ellipsoids shared by flight, the local chart and the renderer.
// Keep the direct Prism–Echo freight lane open between the banks.
function bank(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
) {
  return { center: new V(x, y, z), rx, ry, rz };
}
export const banks = [
  bank(0, 0, 860, 1620, 1230, 990),
  bank(6200, 1400, 3900, 3000, 1900, 2600),
  bank(900, 700, 10600, 3800, 2400, 3300),
  bank(-4200, -640, 1900, 3300, 1920, 2580),
  bank(-8100, -900, 8200, 3200, 1600, 2500),
  bank(-1650, 1280, -5430, 3440, 2130, 3010),
];

// Fade to zero at the rim. Take the strongest reading, never stack penalties.
export function mist(pos: V) {
  let density = 0;
  for (const { center, rx, ry, rz } of banks) {
    const x = (pos.x - center.x) / rx;
    if (Math.abs(x) >= 1) continue;
    const z = (pos.z - center.z) / rz;
    if (Math.abs(z) >= 1) continue;
    const y = (pos.y - center.y) / ry;
    const d = x * x + y * y + z * z;
    if (d < 1) density = Math.max(density, (1 - d) * (1 - d));
  }
  return density;
}
export const rechargeLoss = (pos: V) => 0.8 * mist(pos);
