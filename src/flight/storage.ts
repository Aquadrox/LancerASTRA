import { defaults, type SaveGame } from "./model";
export const initial: SaveGame = {
  version: 1,
  settings: defaults,
  best: 0,
  completed: 0,
};
function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const db = indexedDB.open("lancer-astra", 1);
    db.onupgradeneeded = () => db.result.createObjectStore("pilot");
    db.onsuccess = () => resolve(db.result);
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
    db.close();
  });
}
export async function save(data: SaveGame) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("pilot", "readwrite");
    tx.objectStore("pilot").put(data, 1);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    db.close();
  });
}
