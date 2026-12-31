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
export async function restore() {
  const db = await open();
  return new Promise<SaveGame>((resolve, reject) => {
    const read = db.transaction("pilot").objectStore("pilot").get(1);
    read.onsuccess = () =>
      resolve(read.result?.version === 1 ? read.result : initial);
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
