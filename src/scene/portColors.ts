import type { System } from "../flight/atlas";

// The close-up deck and its orbital silhouette share the same livery.
export const portLights: Record<System, string> = {
  khepri: "#24cfff",
  oris: "#ff620d",
  umbra: "#ff2445",
  lyr: "#21ef96",
  solis: "#ff9b08",
  voile: "#b849ff",
};
export function portSkin(system: System) {
  switch (system) {
    case "umbra":
      return "#653343";
    case "oris":
      return "#b64b27";
    case "solis":
      return "#db9740";
    default:
      return "#c5d6df";
  }
}
