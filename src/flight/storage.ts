import { allCraft } from "./fleet";
import { standard, slotIds } from "./equipment";
import { freshLegacy } from "./expedition";
import { defaults, type SaveGame } from "./model";
export const initial: SaveGame = {
  version: 1,
  settings: defaults,
  best: 0,
  completed: 0,
};
// Keep the handle open so writes start in the input event itself. Reopening
// asynchronously for each save can drop the most recent action on reload.
let connection: IDBDatabase | undefined;
function open() {
  if (connection) return Promise.resolve(connection);
  return new Promise<IDBDatabase>((resolve, reject) => {
    const db = indexedDB.open("lancer-astra", 1);
    db.onupgradeneeded = () => db.result.createObjectStore("pilot");
    db.onsuccess = () => {
      const current = db.result;
      connection = current;
      current.onversionchange = current.onclose = () => {
        if (connection === current) connection = undefined;
        current.close();
      };
      resolve(current);
    };
    db.onerror = () => reject(db.error);
  });
}
// 0.5 had no ownership record. Keep flown, reserved and customised hulls.
export function migrate(p: SaveGame): SaveGame {
  if (p.legacy?.ships || (!p.legacy && !p.run && !p.sector)) return p;
  const b = p.legacy ?? freshLegacy();
  const ships = allCraft.filter(
    (id) =>
      id !== "vanguard" &&
      ([b.craft, p.run?.craft, p.sector?.craft].includes(id) ||
        b.presets?.[id] ||
        (b.workshop?.kits[id] &&
          slotIds.some((k) => b.workshop!.kits[id][k] !== standard(id)[k]))),
  );
  return { ...p, legacy: { ...b, ships } };
}
export async function restore() {
  const db = await open();
  return new Promise<SaveGame>((resolve, reject) => {
    const read = db.transaction("pilot").objectStore("pilot").get(1);
    read.onsuccess = () =>
      resolve(read.result?.version === 1 ? migrate(read.result) : initial);
    read.onerror = () => reject(read.error);
  });
}
export async function save(data: SaveGame) {
  const db = connection ?? (await open());
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("pilot", "readwrite");
    tx.objectStore("pilot").put(data, 1);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.commit?.();
  });
}
